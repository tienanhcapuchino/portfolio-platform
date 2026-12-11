namespace Portfolio.Application.Contact;

/// <summary>The answer of <see cref="ContactRateLimiter.TryAcquire"/>.</summary>
/// <param name="Permitted">True when the request was counted and may go on.</param>
/// <param name="Generation">Names the window the request was counted in; <see cref="ContactRateLimiter.Refund"/> needs it.</param>
/// <param name="RetryAfterSeconds">When not permitted: the seconds left in the window, rounded up, at least 1.</param>
public readonly record struct RateLimitDecision(bool Permitted, long Generation, int RetryAfterSeconds);

/// <summary>
/// The counter of the contact form (BR2.2, NFR5.3, NFR5.7). It is not the ASP.NET Core rate limiter: that
/// middleware runs before the endpoint, so the 404 of a disabled form, the 413 and the 400 could not come before
/// the count (BR2.4). Each key (an address, IPv6 grouped by /64) has one fixed window that starts at its first
/// request; checking and counting are one step under one lock, so requests that arrive together never pass the
/// limit. Windows are held in memory only and are lost at a restart (one API instance, Q2).
/// </summary>
/// <remarks>
/// A queue in order of window start lets old windows go in O(1) amortised time. A window that was dropped and
/// made again for the same key has a new generation; the old queue entry no longer matches and is skipped. When
/// the table is full after expired windows left, the oldest window goes: a new address is never refused (NFR5.7).
/// </remarks>
public sealed class ContactRateLimiter
{
    private readonly int _permitLimit;
    private readonly TimeSpan _window;
    private readonly int _maxTrackedClients;
    private readonly TimeProvider _clock;
    private readonly Lock _gate = new();
    private readonly Dictionary<string, Entry> _entries = new(StringComparer.Ordinal);
    private readonly Queue<QueueItem> _order = new();
    private long _lastGeneration;
    private long _evictedEarly;

    public ContactRateLimiter(int permitLimit, TimeSpan window, int maxTrackedClients, TimeProvider clock)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(permitLimit, 1);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(window, TimeSpan.Zero);
        ArgumentOutOfRangeException.ThrowIfLessThan(maxTrackedClients, 1);
        ArgumentNullException.ThrowIfNull(clock);

        _permitLimit = permitLimit;
        _window = window;
        _maxTrackedClients = maxTrackedClients;
        _clock = clock;
    }

    /// <summary>The number of keys held now (NFR1.7); the keys themselves are never exposed.</summary>
    public int TrackedKeys
    {
        get
        {
            lock (_gate)
            {
                return _entries.Count;
            }
        }
    }

    /// <summary>How many windows were dropped before their hour was over because the table was full (NFR1.7).</summary>
    public long EvictedEarly
    {
        get
        {
            lock (_gate)
            {
                return _evictedEarly;
            }
        }
    }

    /// <summary>Counts one request of the key, or says how long to wait.</summary>
    public RateLimitDecision TryAcquire(string key)
    {
        ArgumentNullException.ThrowIfNull(key);

        lock (_gate)
        {
            var now = _clock.GetUtcNow();
            Expire(now);

            if (_entries.TryGetValue(key, out var entry))
            {
                if (entry.Count >= _permitLimit)
                {
                    return new RateLimitDecision(false, entry.Generation, RetryAfter(entry, now));
                }

                entry.Count++;
                return new RateLimitDecision(true, entry.Generation, 0);
            }

            if (_entries.Count >= _maxTrackedClients)
            {
                EvictOldest();
            }

            var created = new Entry(++_lastGeneration, now) { Count = 1 };
            _entries[key] = created;
            _order.Enqueue(new QueueItem(key, created.Generation, now));
            return new RateLimitDecision(true, created.Generation, 0);
        }
    }

    /// <summary>
    /// Gives back one counted request, because the server and not the sender failed (BR2.2). It does something
    /// only when the key still has the window of <paramref name="generation"/> and its count is above zero: a
    /// window that ended, was dropped or was made again is left alone.
    /// </summary>
    public void Refund(string key, long generation)
    {
        ArgumentNullException.ThrowIfNull(key);

        lock (_gate)
        {
            Expire(_clock.GetUtcNow());
            if (_entries.TryGetValue(key, out var entry) && entry.Generation == generation && entry.Count > 0)
            {
                entry.Count--;
            }
        }
    }

    private int RetryAfter(Entry entry, DateTimeOffset now)
    {
        var remaining = entry.Started + _window - now;
        return Math.Max(1, (int)Math.Ceiling(remaining.TotalSeconds));
    }

    /// <summary>Removes the windows at the head of the queue whose time is over (amortised O(1)).</summary>
    private void Expire(DateTimeOffset now)
    {
        while (_order.TryPeek(out var head) && now - head.Started >= _window)
        {
            _order.Dequeue();
            if (_entries.TryGetValue(head.Key, out var entry) && entry.Generation == head.Generation)
            {
                _entries.Remove(head.Key);
            }
        }
    }

    private void EvictOldest()
    {
        while (_order.TryDequeue(out var head))
        {
            if (_entries.TryGetValue(head.Key, out var entry) && entry.Generation == head.Generation)
            {
                _entries.Remove(head.Key);
                _evictedEarly++;
                return;
            }
        }
    }

    private sealed class Entry(long generation, DateTimeOffset started)
    {
        public long Generation { get; } = generation;

        public DateTimeOffset Started { get; } = started;

        public int Count { get; set; }
    }

    private readonly record struct QueueItem(string Key, long Generation, DateTimeOffset Started);
}
