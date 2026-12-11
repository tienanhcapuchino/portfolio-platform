using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Contact;

namespace Portfolio.Infrastructure.Contact;

/// <summary>
/// Deletes the contact messages that are more than 6 calendar months old, once a day at 18:00 UTC (01:00 in
/// UTC+7), never at start-up (BR9.1). The work is done in batches of at most 1000 so that no write is long
/// (NFR8.3). A failed run is retried every hour, at most 6 times that day, and then left to the next day (BR9.2,
/// NFR10.4). Time comes from <see cref="TimeProvider"/>, so tests move it. The log has the number of messages
/// deleted, or the type of a failure, and nothing from a message (BR7.1).
/// </summary>
public sealed partial class ContactPurgeService(IServiceScopeFactory scopes, TimeProvider clock, ILogger<ContactPurgeService> logger)
    : BackgroundService
{
    public const int BatchSize = 1000;
    public const int MaxRetries = 6;
    public const int RunHourUtc = 18;
    public const int RetentionMonths = 6;

    public static readonly TimeSpan RetryDelay = TimeSpan.FromHours(1);
    public static readonly TimeSpan StopTimeout = TimeSpan.FromSeconds(10);

    /// <summary>The first 18:00 UTC strictly after <paramref name="now"/>.</summary>
    public static DateTimeOffset NextRun(DateTimeOffset now)
    {
        var utc = now.ToUniversalTime();
        var today = new DateTimeOffset(utc.Year, utc.Month, utc.Day, RunHourUtc, 0, 0, TimeSpan.Zero);
        return today > utc ? today : today.AddDays(1);
    }

    /// <summary>The oldest moment that is kept: the time of the run minus 6 calendar months, clamped to the last day of a shorter month.</summary>
    public static DateTimeOffset CutoffFor(DateTimeOffset now) => now.ToUniversalTime().AddMonths(-RetentionMonths);

    /// <summary>Stops the loop and waits for it for at most 10 seconds, so a stuck delete cannot hold the shutdown.</summary>
    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        using var limit = new CancellationTokenSource(StopTimeout, clock);
        using var either = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, limit.Token);
        await base.StopAsync(either.Token);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                var now = clock.GetUtcNow();
                await Task.Delay(NextRun(now) - now, clock, stoppingToken);
                await RunDayAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The API is stopping: the batch in progress was one statement and is rolled back by the database.
        }
    }

    /// <summary>One day's run: the first try, then one retry an hour later for each failure, at most 6 retries.</summary>
    private async Task RunDayAsync(CancellationToken cancellationToken)
    {
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                var deleted = await PurgeAsync(cancellationToken);
                LogPurged(deleted);
                return;
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                LogFailed(exception.GetType().Name, attempt + 1);
                if (attempt >= MaxRetries)
                {
                    return;
                }
            }

            await Task.Delay(RetryDelay, clock, cancellationToken);
        }
    }

    private async Task<int> PurgeAsync(CancellationToken cancellationToken)
    {
        var cutoff = CutoffFor(clock.GetUtcNow());
        var total = 0;
        int batch;
        do
        {
            // A scope for each batch: a short unit of work, and no long-held connection.
            await using var scope = scopes.CreateAsyncScope();
            var store = scope.ServiceProvider.GetRequiredService<IContactMessageStore>();
            batch = await store.DeleteReceivedBeforeAsync(cutoff, BatchSize, cancellationToken);
            total += batch;
        }
        while (batch >= BatchSize);

        return total;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Contact purge deleted {DeletedCount} messages")]
    private partial void LogPurged(int deletedCount);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Contact purge failed: {ErrorType} (attempt {Attempt})")]
    private partial void LogFailed(string errorType, int attempt);
}
