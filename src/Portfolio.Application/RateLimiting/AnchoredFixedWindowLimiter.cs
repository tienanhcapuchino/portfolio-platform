using System.Threading.RateLimiting;

namespace Portfolio.Application.RateLimiting;

/// <summary>
/// Fixed window limiter for one partition. The window starts with the first request after the
/// previous one ended, so Retry-After is the real remaining time (the built in limiter of
/// .NET 10.0.0 reports the whole window length). Once its window is over the partition reports
/// itself idle and the partitioned limiter disposes it, which keeps memory bounded.
/// </summary>
public sealed class AnchoredFixedWindowLimiter : RateLimiter
{
    private readonly Lock _gate = new();
    private readonly int _permitLimit;
    private readonly TimeSpan _window;
    private readonly TimeProvider _timeProvider;
    private DateTimeOffset _windowEndsAt;
    private int _used;
    private long _successes;
    private long _failures;

    public AnchoredFixedWindowLimiter(int permitLimit, TimeSpan window, TimeProvider timeProvider)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(permitLimit, 1);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(window, TimeSpan.Zero);
        _permitLimit = permitLimit;
        _window = window;
        _timeProvider = timeProvider;
        _windowEndsAt = timeProvider.GetUtcNow();
    }

    public bool IsDisposed { get; private set; }

    /// <summary>Null while a window is running; afterwards the time since it ended.</summary>
    public override TimeSpan? IdleDuration
    {
        get
        {
            lock (_gate)
            {
                var since = _timeProvider.GetUtcNow() - _windowEndsAt;
                return since >= TimeSpan.Zero ? since : null;
            }
        }
    }

    public override RateLimiterStatistics GetStatistics()
    {
        lock (_gate)
        {
            var available = _timeProvider.GetUtcNow() >= _windowEndsAt ? _permitLimit : _permitLimit - _used;
            return new RateLimiterStatistics
            {
                CurrentAvailablePermits = available,
                CurrentQueuedCount = 0,
                TotalSuccessfulLeases = _successes,
                TotalFailedLeases = _failures,
            };
        }
    }

    protected override RateLimitLease AttemptAcquireCore(int permitCount)
    {
        lock (_gate)
        {
            var now = _timeProvider.GetUtcNow();
            if (now >= _windowEndsAt)
            {
                _used = 0;
                if (permitCount > 0)
                {
                    _windowEndsAt = now + _window;
                }
            }

            // A zero permit request only asks whether anything is left.
            var fits = permitCount == 0 ? _used < _permitLimit : _used + permitCount <= _permitLimit;
            if (fits)
            {
                _used += permitCount;
                _successes++;
                return Lease.Acquired;
            }

            _failures++;
            return Lease.Rejected(RemainingSeconds(now));
        }
    }

    protected override ValueTask<RateLimitLease> AcquireAsyncCore(int permitCount, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        // No queueing: a request over the limit is rejected immediately.
        return ValueTask.FromResult(AttemptAcquireCore(permitCount));
    }

    protected override void Dispose(bool disposing)
    {
        IsDisposed = true;
        base.Dispose(disposing);
    }

    private TimeSpan RemainingSeconds(DateTimeOffset now)
    {
        var remaining = _windowEndsAt > now ? _windowEndsAt - now : _window;
        return TimeSpan.FromSeconds(Math.Max(1, Math.Ceiling(remaining.TotalSeconds)));
    }

    private sealed class Lease(bool acquired, TimeSpan? retryAfter) : RateLimitLease
    {
        public static readonly Lease Acquired = new(true, null);

        public override bool IsAcquired => acquired;

        public override IEnumerable<string> MetadataNames =>
            retryAfter is null ? [] : [MetadataName.RetryAfter.Name];

        public static Lease Rejected(TimeSpan retryAfter) => new(false, retryAfter);

        public override bool TryGetMetadata(string metadataName, out object? metadata)
        {
            metadata = metadataName == MetadataName.RetryAfter.Name ? retryAfter : null;
            return metadata is not null;
        }
    }
}
