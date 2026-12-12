using Microsoft.Extensions.Logging;

namespace Portfolio.Application.Media;

/// <summary>
/// Removes files of the store that no record points to (BR3.5, NFR13.13): the leftovers of a failed delete or of a stop between
/// the write of a file and the write of its record. A file is touched only when it is older than 24 hours, so an upload that is
/// still being saved is safe, and the records are read after the listing, so a file that got its record meanwhile is kept.
/// </summary>
public sealed partial class OrphanSweeper(
    IMediaRepository repository,
    IMediaStore store,
    TimeProvider clock,
    ILogger<OrphanSweeper> logger)
{
    public static readonly TimeSpan MinimumAge = TimeSpan.FromHours(24);

    private const int BatchSize = 200;

    /// <summary>The number of files removed.</summary>
    public async Task<int> SweepAsync(CancellationToken cancellationToken)
    {
        var limit = clock.GetUtcNow() - MinimumAge;
        var removed = 0;
        var batch = new List<string>(BatchSize);

        await foreach (var item in store.ListAsync(cancellationToken))
        {
            if (item.LastModified <= limit)
            {
                batch.Add(item.Key);
            }

            if (batch.Count >= BatchSize)
            {
                removed += await RemoveUnknownAsync(batch, cancellationToken);
                batch.Clear();
            }
        }

        removed += await RemoveUnknownAsync(batch, cancellationToken);
        LogSweep(removed);
        return removed;
    }

    private async Task<int> RemoveUnknownAsync(List<string> keys, CancellationToken cancellationToken)
    {
        if (keys.Count == 0)
        {
            return 0;
        }

        var known = await repository.KnownKeysAsync(keys, cancellationToken);
        var removed = 0;
        foreach (var key in keys.Where(key => !known.Contains(key)))
        {
            await store.DeleteAsync(key, cancellationToken);
            LogRemoved(key);
            removed++;
        }

        return removed;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Media orphan sweep removed {Count} files")]
    private partial void LogSweep(int count);

    [LoggerMessage(Level = LogLevel.Information, Message = "Media orphan removed: {Key}")]
    private partial void LogRemoved(string key);
}
