namespace Portfolio.Application.Media;

/// <summary>An object of the store: its key and when it was last changed (for the sweep of orphans, BR3.5).</summary>
public sealed record StoredObject(string Key, DateTimeOffset LastModified);

/// <summary>A file read from the store. The caller disposes it.</summary>
public sealed class StoredFile(Stream content, long length, IDisposable? owner = null) : IAsyncDisposable
{
    public Stream Content { get; } = content;

    public long Length { get; } = length;

    public async ValueTask DisposeAsync()
    {
        await Content.DisposeAsync();
        owner?.Dispose();
    }
}

/// <summary>
/// Counts the failed calls to the store in the last ten minutes, for the metrics line and the alert (NFR13.11,
/// NFR13.12). One per process.
/// </summary>
public sealed class MediaStoreHealth(TimeProvider clock)
{
    public static readonly TimeSpan Window = TimeSpan.FromMinutes(10);

    private readonly Lock _lock = new();
    private readonly Queue<DateTimeOffset> _failures = new();

    public void RecordFailure()
    {
        lock (_lock)
        {
            _failures.Enqueue(clock.GetUtcNow());
            Trim();
        }
    }

    public int RecentFailures
    {
        get
        {
            lock (_lock)
            {
                Trim();
                return _failures.Count;
            }
        }
    }

    private void Trim()
    {
        var limit = clock.GetUtcNow() - Window;
        while (_failures.Count > 0 && _failures.Peek() < limit)
        {
            _failures.Dequeue();
        }
    }
}

/// <summary>The store did not answer or refused (timeout, connection, 5xx). Never carries a key or a secret.</summary>
public sealed class MediaStoreException : Exception
{
    public MediaStoreException()
        : base("The media store is not available.")
    {
    }

    public MediaStoreException(Exception inner)
        : base("The media store is not available.", inner)
    {
    }
}

/// <summary>
/// The object store behind the library (an S3 compatible service, RustFS). Only the processed WebP file is stored
/// (BR1.5). Every method either works or throws <see cref="MediaStoreException"/>.
/// </summary>
public interface IMediaStore
{
    Task PutAsync(string key, ReadOnlyMemory<byte> content, CancellationToken cancellationToken);

    /// <summary>Null when the key does not exist.</summary>
    Task<StoredFile?> GetAsync(string key, CancellationToken cancellationToken);

    /// <summary>Deleting a key that does not exist is not an error.</summary>
    Task DeleteAsync(string key, CancellationToken cancellationToken);

    /// <summary>Every object, page by page inside the implementation (NFR13.13).</summary>
    IAsyncEnumerable<StoredObject> ListAsync(CancellationToken cancellationToken);

    /// <summary>Makes the bucket if it is missing; safe to call again (NFR13.6).</summary>
    Task EnsureBucketAsync(CancellationToken cancellationToken);
}
