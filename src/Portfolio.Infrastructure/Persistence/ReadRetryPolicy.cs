using Npgsql;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>
/// Retry for read only queries on a transient connection failure: at most two more attempts,
/// about 100 ms and 300 ms apart with jitter, and none started later than 3 seconds after the
/// first. Timeouts waiting for a pooled connection or opening one are never retried. Writes,
/// migrations and readiness do not use this class.
/// </summary>
public sealed class ReadRetryPolicy
{
    public static readonly TimeSpan Window = TimeSpan.FromSeconds(3);

    private static readonly TimeSpan[] Delays = [TimeSpan.FromMilliseconds(100), TimeSpan.FromMilliseconds(300)];

    private readonly TimeProvider _timeProvider;
    private readonly Func<TimeSpan, CancellationToken, Task> _delay;

    public ReadRetryPolicy(TimeProvider timeProvider, Func<TimeSpan, CancellationToken, Task>? delay = null)
    {
        _timeProvider = timeProvider;
        _delay = delay ?? ((duration, token) => Task.Delay(duration, timeProvider, token));
    }

    public async Task<T> ExecuteReadAsync<T>(
        Func<CancellationToken, Task<T>> read,
        CancellationToken cancellationToken = default)
    {
        var started = _timeProvider.GetTimestamp();
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                return await read(cancellationToken);
            }
            catch (Exception exception) when (attempt < Delays.Length && IsRetriable(exception))
            {
                var delay = Delays[attempt] * (0.8 + (Random.Shared.NextDouble() * 0.4));
                if (_timeProvider.GetElapsedTime(started) + delay >= Window)
                {
                    throw;
                }

                await _delay(delay, cancellationToken);
            }
        }
    }

    public static bool IsRetriable(Exception exception)
    {
        var transient = false;
        for (Exception? current = exception; current is not null; current = current.InnerException)
        {
            // Npgsql reports an exhausted pool and an open (or command) timeout with this inner type.
            if (current is TimeoutException or OperationCanceledException)
            {
                return false;
            }

            transient |= current is NpgsqlException { IsTransient: true };
        }

        return transient;
    }
}
