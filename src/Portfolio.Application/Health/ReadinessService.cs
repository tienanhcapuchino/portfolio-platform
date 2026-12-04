using Microsoft.Extensions.Logging;

namespace Portfolio.Application.Health;

public sealed record ReadinessReport(IReadOnlyList<HealthCheckEntry> Checks)
{
    public bool IsHealthy => Checks.Count > 0 && Checks.All(check => check.Healthy);
}

/// <summary>
/// Keeps the readiness result for 3.5 seconds counted from the start of a check and runs at most
/// one check at a time, so database checks do not grow with traffic. A check is bounded by 1.5
/// seconds; running over means not ready. A state change is therefore visible within 5 seconds.
/// </summary>
public sealed partial class ReadinessService(
    IReadinessProbe probe,
    TimeProvider timeProvider,
    ILogger<ReadinessService> logger)
{
    public static readonly TimeSpan CacheDuration = TimeSpan.FromSeconds(3.5);

    public static readonly TimeSpan CheckTimeout = TimeSpan.FromSeconds(1.5);

    private readonly Lock _gate = new();
    private Task<ReadinessReport>? _current;
    private long _startedAt;

    public Task<ReadinessReport> GetAsync(CancellationToken cancellationToken)
    {
        Task<ReadinessReport> check;
        lock (_gate)
        {
            if (_current is null
                || (_current.IsCompleted && timeProvider.GetElapsedTime(_startedAt) >= CacheDuration))
            {
                _startedAt = timeProvider.GetTimestamp();
                _current = RunCheckAsync(_startedAt);
            }

            check = _current;
        }

        // A caller giving up does not cancel the check other callers are waiting for.
        return check.WaitAsync(cancellationToken);
    }

    private async Task<ReadinessReport> RunCheckAsync(long startedAt)
    {
        // Leave the lock before touching any dependency.
        await Task.Yield();

        ReadinessReport report;
        using var timeout = new CancellationTokenSource(CheckTimeout, timeProvider);
        try
        {
            var checks = await probe.ProbeAsync(timeout.Token).WaitAsync(timeout.Token);
            report = new ReadinessReport(checks);
        }
        catch (Exception exception)
        {
            LogCheckAborted(exception.GetType().Name);
            report = new ReadinessReport(ReadinessCheckNames.All.Select(name => new HealthCheckEntry(name, false)).ToList());
        }

        LogCheckDuration(report.IsHealthy, timeProvider.GetElapsedTime(startedAt).TotalMilliseconds);
        return report;
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The readiness check did not complete: {ErrorType}")]
    private partial void LogCheckAborted(string errorType);

    [LoggerMessage(Level = LogLevel.Information, Message = "Readiness check finished: healthy {Healthy} in {ReadinessElapsedMs} ms")]
    private partial void LogCheckDuration(bool healthy, double readinessElapsedMs);
}
