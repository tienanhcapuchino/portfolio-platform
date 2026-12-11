using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Contact;

namespace Portfolio.Infrastructure.Contact;

/// <summary>
/// Writes one line an hour with the number of keys the contact counter holds and how many windows it had to
/// drop early (NFR1.7). The keys themselves, which are addresses, are never written.
/// </summary>
public sealed partial class ContactRateLimiterReporter(ContactRateLimiter limiter, TimeProvider clock, ILogger<ContactRateLimiterReporter> logger)
    : BackgroundService
{
    public static readonly TimeSpan Interval = TimeSpan.FromHours(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval, clock);
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                LogCounter(limiter.TrackedKeys, limiter.EvictedEarly);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The API is stopping.
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Contact counter holds {TrackedKeys} keys; {EvictedEarly} windows dropped early so far")]
    private partial void LogCounter(int trackedKeys, long evictedEarly);
}
