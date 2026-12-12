using System.Diagnostics;
using Microsoft.Extensions.Logging;
using Portfolio.Domain.Media;

namespace Portfolio.Application.Media;

/// <summary>Why an upload was refused; the API turns each into one status and code (contract C6).</summary>
public enum UploadFailure
{
    /// <summary>More than 5 MB: 413 file_too_large (BR1.2).</summary>
    FileTooLarge,

    /// <summary>Not an image: 400 validation_failed (BR1.1).</summary>
    NotAnImage,

    /// <summary>A type that is not accepted, SVG included: 415 unsupported_media_type (BR1.1).</summary>
    UnsupportedType,

    /// <summary>Too many pixels or too much memory: 422 image_too_large_to_process (BR1.3).</summary>
    TooLargeToProcess,

    /// <summary>The 2 GB ceiling would be passed: 422 storage_quota_exceeded (NFR13.4).</summary>
    QuotaExceeded,

    /// <summary>No processing slot in 30 seconds: 429 rate_limited (NFR13.15).</summary>
    Busy,

    /// <summary>The store did not answer: 503 storage_unavailable (NFR13.6).</summary>
    StoreUnavailable,
}

/// <summary>What the log line of one upload needs (NFR13.10); no name, cookie, key or content.</summary>
public sealed record UploadMetrics(long InputBytes, long OutputBytes, long Pixels, long ProcessMilliseconds, long WaitMilliseconds);

/// <summary>The result of one upload: the new image or the reason it was refused.</summary>
public sealed record UploadResult(MediaItem? Item, UploadFailure? Failure, UploadMetrics Metrics)
{
    public bool Succeeded => Item is not null;
}

public enum AltStatus
{
    Saved,
    NotFound,
    Invalid,
}

/// <summary>The result of changing the alt text (BR7.1).</summary>
public sealed record AltResult(AltStatus Status, MediaItem? Item, IReadOnlyList<string> InvalidFields);

/// <summary>The result of deleting an image (BR3).</summary>
public sealed record DeleteOutcome(MediaDeleteStatus Status, IReadOnlyList<MediaUsageItem> Usages);

/// <summary>The result of opening a public file (contract C16).</summary>
public sealed class PublicFileResult(StoredFile? file) : IAsyncDisposable
{
    public StoredFile? File { get; } = file;

    public ValueTask DisposeAsync() => File?.DisposeAsync() ?? ValueTask.CompletedTask;
}

/// <summary>
/// The use cases of the library: upload (functional spec flow 1), list, delete (flow 2), alt text (flow 6) and the public file.
/// The file is written to the store first and the record second; a record that fails to save takes its file away again, and a
/// file that is left over (a stop between the two) is an orphan the nightly sweep removes (BR3.5).
/// </summary>
public sealed partial class MediaService(
    IMediaRepository repository,
    IMediaStore store,
    IImageProcessor processor,
    ConcurrencyGate gate,
    MediaSettings settings,
    TimeProvider clock,
    ILogger<MediaService> logger)
{
    /// <summary>The ceiling of one file, 5 MB; a file of exactly this size is accepted (BR1.2).</summary>
    public const long MaxFileBytes = 5L * 1024 * 1024;

    public const int DefaultPageSize = 24;
    public const int MaxPageSize = 100;

    public Task<MediaPage> ListAsync(int page, int pageSize, CancellationToken cancellationToken) =>
        repository.ListAsync(page, pageSize, cancellationToken);

    public async Task<UploadResult> UploadAsync(ReadOnlyMemory<byte> content, string? fileName, CancellationToken cancellationToken)
    {
        var inputBytes = content.Length;
        if (inputBytes > MaxFileBytes)
        {
            return Refused(UploadFailure.FileTooLarge, inputBytes);
        }

        var waitTimer = Stopwatch.StartNew();
        using var lease = await gate.EnterAsync(ConcurrencyGate.WaitLimit, cancellationToken);
        var waited = waitTimer.ElapsedMilliseconds;
        if (lease is null)
        {
            return Refused(UploadFailure.Busy, inputBytes, waited: waited);
        }

        ProcessedImage processed;
        var processTimer = Stopwatch.StartNew();
        try
        {
            // The slot is held only while the image is decoded and encoded, not while the file is written (performance design).
            processed = await Task.Run(() => processor.Process(content), cancellationToken);
        }
        catch (ImageRejectedException rejected)
        {
            var failure = rejected.Reason switch
            {
                ImageRejection.UnsupportedType => UploadFailure.UnsupportedType,
                ImageRejection.TooLargeToProcess => UploadFailure.TooLargeToProcess,
                _ => UploadFailure.NotAnImage,
            };
            return Refused(failure, inputBytes, waited: waited, processed: processTimer.ElapsedMilliseconds);
        }

        lease.Dispose();
        var metrics = new UploadMetrics(inputBytes, processed.Content.Length, processed.InputPixels, processTimer.ElapsedMilliseconds, waited);

        var stats = await repository.StatsAsync(cancellationToken);
        if (stats.TotalBytes + processed.Content.Length > settings.QuotaBytes)
        {
            return new UploadResult(null, UploadFailure.QuotaExceeded, metrics);
        }

        var id = Guid.CreateVersion7();
        var asset = MediaAsset.Create(id, fileName ?? string.Empty, processed.Content.Length, processed.Width, processed.Height, clock.GetUtcNow());
        try
        {
            await store.PutAsync(asset.StorageKey, processed.Content, cancellationToken);
        }
        catch (MediaStoreException)
        {
            return new UploadResult(null, UploadFailure.StoreUnavailable, metrics);
        }

        try
        {
            var item = await repository.AddAsync(asset, cancellationToken);
            return new UploadResult(item, null, metrics);
        }
        catch
        {
            await TryDeleteFileAsync(asset.StorageKey);
            throw;
        }
    }

    public async Task<DeleteOutcome> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var result = await repository.DeleteAsync(id, cancellationToken);
        if (result.Status == MediaDeleteStatus.Deleted && result.StorageKey is { } key)
        {
            // The record is gone for good: a file that cannot be deleted now is an orphan for the sweep, not an error (BR3.5).
            await TryDeleteFileAsync(key);
        }

        return new DeleteOutcome(result.Status, result.Usages);
    }

    public Task<IReadOnlyList<MediaUsageItem>?> ListUsagesAsync(Guid id, CancellationToken cancellationToken) =>
        repository.ListUsagesAsync(id, cancellationToken);

    public async Task<AltResult> UpdateAltAsync(Guid id, string? altVi, string? altEn, CancellationToken cancellationToken)
    {
        var invalid = new List<string>();
        if (MediaAsset.LengthOf((altVi ?? string.Empty).Trim()) > MediaAsset.AltMaxLength)
        {
            invalid.Add("altVi");
        }

        if (MediaAsset.LengthOf((altEn ?? string.Empty).Trim()) > MediaAsset.AltMaxLength)
        {
            invalid.Add("altEn");
        }

        if (invalid.Count > 0)
        {
            return new AltResult(AltStatus.Invalid, null, invalid);
        }

        var item = await repository.UpdateAltAsync(id, altVi, altEn, cancellationToken);
        return item is null ? new AltResult(AltStatus.NotFound, null, []) : new AltResult(AltStatus.Saved, item, []);
    }

    /// <summary>
    /// The WebP file of an image for the public site. Only an image that has a record is served: a leftover file without one
    /// never is (BR3.5). The path is the id, so no key or name of a client is used (contract C16).
    /// </summary>
    public async Task<PublicFileResult> OpenPublicAsync(Guid id, CancellationToken cancellationToken)
    {
        if (!await repository.ExistsAsync(id, cancellationToken))
        {
            return new PublicFileResult(null);
        }

        return new PublicFileResult(await store.GetAsync(MediaAsset.StorageKeyOf(id), cancellationToken));
    }

    private UploadResult Refused(UploadFailure failure, long inputBytes, long waited = 0, long processed = 0) =>
        new(null, failure, new UploadMetrics(inputBytes, 0, 0, processed, waited));

    private async Task TryDeleteFileAsync(string key)
    {
        try
        {
            await store.DeleteAsync(key, CancellationToken.None);
        }
        catch (MediaStoreException)
        {
            LogOrphan();
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "A media file could not be deleted from the store; the nightly sweep will remove it")]
    private partial void LogOrphan();
}
