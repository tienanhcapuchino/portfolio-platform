using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Media;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// Makes the bucket in the background, trying again every 10 seconds until it works, so the api starts even when the store is
/// not up yet (NFR13.6). The first upload tries again if the bucket is still missing.
/// </summary>
public sealed partial class MediaBucketInitializer(IMediaStore store, TimeProvider clock, ILogger<MediaBucketInitializer> logger)
    : BackgroundService
{
    public static readonly TimeSpan RetryInterval = TimeSpan.FromSeconds(10);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await store.EnsureBucketAsync(stoppingToken);
                    LogReady();
                    return;
                }
                catch (MediaStoreException)
                {
                    // The store has logged the failure; wait and try again.
                    await Task.Delay(RetryInterval, clock, stoppingToken);
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The API is stopping.
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "The media bucket is ready")]
    private partial void LogReady();
}

/// <summary>
/// Once a night, removes the files of the store that have no record and are more than 24 hours old (BR3.5, NFR13.13). A run that
/// fails is skipped and tried again the next night; <see cref="MediaSettings.OrphanCleanupEnabled"/> switches it off.
/// </summary>
public sealed partial class OrphanCleaner(
    IServiceScopeFactory scopes,
    TimeProvider clock,
    ILogger<OrphanCleaner> logger) : BackgroundService
{
    /// <summary>The hour of the night (UTC) of the sweep.</summary>
    public const int HourUtc = 3;

    public static TimeSpan UntilNextRun(DateTimeOffset now)
    {
        var next = new DateTimeOffset(now.Year, now.Month, now.Day, HourUtc, 0, 0, TimeSpan.Zero);
        if (next <= now)
        {
            next = next.AddDays(1);
        }

        return next - now;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                await Task.Delay(UntilNextRun(clock.GetUtcNow()), clock, stoppingToken);
                await RunOnceAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The API is stopping.
        }
    }

    /// <summary>One sweep; a failure is logged and swallowed so the next night runs.</summary>
    public async Task RunOnceAsync(CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<OrphanSweeper>().SweepAsync(cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            LogFailed(exception.GetType().Name);
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The media orphan sweep failed and will run again tomorrow: {ErrorType}")]
    private partial void LogFailed(string errorType);
}

/// <summary>
/// Every 15 minutes writes the number of images, their total size against the 2 GB ceiling and the recent failures of the store
/// as one structured event for Seq (NFR13.4, NFR13.11, NFR13.12). At 80% of the ceiling the event is a warning.
/// </summary>
public sealed partial class MediaMetricsReporter(
    IServiceScopeFactory scopes,
    MediaSettings settings,
    MediaStoreHealth health,
    TimeProvider clock,
    ILogger<MediaMetricsReporter> logger) : BackgroundService
{
    public static readonly TimeSpan Interval = TimeSpan.FromMinutes(15);

    /// <summary>The first report waits a minute, so it never competes with the start of the api for the database.</summary>
    public static readonly TimeSpan StartDelay = TimeSpan.FromMinutes(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval, clock);
        try
        {
            await Task.Delay(StartDelay, clock, stoppingToken);
            do
            {
                await ReportOnceAsync(stoppingToken);
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The API is stopping.
        }
    }

    public async Task ReportOnceAsync(CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var stats = await scope.ServiceProvider.GetRequiredService<IMediaRepository>().StatsAsync(cancellationToken);
            var percent = settings.QuotaBytes > 0 ? stats.TotalBytes * 100.0 / settings.QuotaBytes : 0;
            if (percent >= 80)
            {
                LogNearQuota(stats.Count, stats.TotalBytes, Math.Round(percent, 1), health.RecentFailures);
            }
            else
            {
                LogMetrics(stats.Count, stats.TotalBytes, Math.Round(percent, 1), health.RecentFailures);
            }
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            LogFailed(exception.GetType().Name);
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Media library: {ImageCount} images, {TotalBytes} bytes, {QuotaPercent}% of the quota, {StoreFailures} store failures in 10 minutes")]
    private partial void LogMetrics(int imageCount, long totalBytes, double quotaPercent, int storeFailures);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Media library is near its quota: {ImageCount} images, {TotalBytes} bytes, {QuotaPercent}% of the quota, {StoreFailures} store failures in 10 minutes")]
    private partial void LogNearQuota(int imageCount, long totalBytes, double quotaPercent, int storeFailures);

    [LoggerMessage(Level = LogLevel.Warning, Message = "The media metrics could not be read: {ErrorType}")]
    private partial void LogFailed(string errorType);
}
