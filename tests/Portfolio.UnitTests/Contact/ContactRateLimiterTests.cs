using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Contact;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class ContactRateLimiterTests
{
    private static readonly DateTimeOffset Start = new(2026, 12, 11, 9, 0, 0, TimeSpan.Zero);
    private static readonly TimeSpan Hour = TimeSpan.FromHours(1);

    private readonly FakeTimeProvider _clock = new(Start);

    private ContactRateLimiter Create(int limit = 3, int maxTracked = 100_000) => new(limit, Hour, maxTracked, _clock);

    [Fact]
    public void Three_requests_pass_and_the_fourth_is_refused_with_the_time_left()
    {
        var limiter = Create();

        Assert.True(limiter.TryAcquire("a").Permitted);
        Assert.True(limiter.TryAcquire("a").Permitted);
        Assert.True(limiter.TryAcquire("a").Permitted);
        _clock.Advance(TimeSpan.FromMinutes(10));
        var fourth = limiter.TryAcquire("a");

        Assert.False(fourth.Permitted);
        Assert.Equal(50 * 60, fourth.RetryAfterSeconds);
    }

    [Fact]
    public void The_wait_is_rounded_up_and_never_below_one_second()
    {
        var limiter = Create(limit: 1);
        limiter.TryAcquire("a");

        _clock.Advance(Hour - TimeSpan.FromMilliseconds(1500));
        Assert.Equal(2, limiter.TryAcquire("a").RetryAfterSeconds);
        _clock.Advance(TimeSpan.FromMilliseconds(1400));
        Assert.Equal(1, limiter.TryAcquire("a").RetryAfterSeconds);
    }

    [Fact]
    public void The_window_starts_at_the_first_request_and_ends_after_an_hour()
    {
        var limiter = Create(limit: 1);
        limiter.TryAcquire("a");
        _clock.Advance(TimeSpan.FromMinutes(59));
        Assert.False(limiter.TryAcquire("a").Permitted);

        // A refused request does not move the start: the hour is over one minute later.
        _clock.Advance(TimeSpan.FromMinutes(1));

        Assert.True(limiter.TryAcquire("a").Permitted);
        Assert.False(limiter.TryAcquire("a").Permitted);
    }

    [Fact]
    public void Each_key_has_its_own_counter()
    {
        var limiter = Create(limit: 1);

        Assert.True(limiter.TryAcquire("a").Permitted);
        Assert.False(limiter.TryAcquire("a").Permitted);
        Assert.True(limiter.TryAcquire("b").Permitted);
    }

    [Fact]
    public void Expired_windows_leave_the_table()
    {
        var limiter = Create();
        for (var index = 0; index < 50; index++)
        {
            limiter.TryAcquire($"key-{index}");
        }

        Assert.Equal(50, limiter.TrackedKeys);
        _clock.Advance(Hour);
        limiter.TryAcquire("late");

        Assert.Equal(1, limiter.TrackedKeys);
    }

    [Fact]
    public void A_full_table_drops_the_oldest_window_and_never_refuses_a_new_address()
    {
        var limiter = Create(limit: 1, maxTracked: 100_000);

        for (var index = 0; index < 150_000; index++)
        {
            Assert.True(limiter.TryAcquire($"ip-{index}").Permitted);
            if (index % 1000 == 0)
            {
                _clock.Advance(TimeSpan.FromMilliseconds(1));
            }
        }

        Assert.Equal(100_000, limiter.TrackedKeys);
        Assert.Equal(50_000, limiter.EvictedEarly);
        // The oldest windows are gone, so their addresses start again; the newest are still counted.
        Assert.True(limiter.TryAcquire("ip-0").Permitted);
        Assert.False(limiter.TryAcquire("ip-149999").Permitted);
    }

    [Fact]
    public void A_refund_gives_back_one_request_of_the_same_window()
    {
        var limiter = Create(limit: 1);
        var counted = limiter.TryAcquire("a");
        Assert.False(limiter.TryAcquire("a").Permitted);

        limiter.Refund("a", counted.Generation);

        Assert.True(limiter.TryAcquire("a").Permitted);
    }

    [Fact]
    public void A_refund_does_nothing_for_another_generation_an_ended_window_or_a_zero_count()
    {
        var limiter = Create(limit: 2);
        var first = limiter.TryAcquire("a");
        _clock.Advance(Hour);
        // The window of "first" ended; this request makes a new window with a new generation.
        var second = limiter.TryAcquire("a");
        Assert.NotEqual(first.Generation, second.Generation);

        limiter.Refund("a", first.Generation);
        Assert.True(limiter.TryAcquire("a").Permitted);
        Assert.False(limiter.TryAcquire("a").Permitted);

        // A window that ended before the refund is left alone and no count goes below zero.
        _clock.Advance(Hour);
        limiter.Refund("a", second.Generation);
        limiter.Refund("never-seen", 1);
        var fresh = limiter.TryAcquire("a");
        limiter.Refund("a", fresh.Generation);
        limiter.Refund("a", fresh.Generation);
        Assert.True(limiter.TryAcquire("a").Permitted);
        Assert.True(limiter.TryAcquire("a").Permitted);
        Assert.False(limiter.TryAcquire("a").Permitted);
    }

    [Fact]
    public async Task Concurrent_requests_never_pass_the_limit()
    {
        var limiter = Create(limit: 3);

        var results = await Task.WhenAll(Enumerable.Range(0, 200).Select(_ => Task.Run(() => limiter.TryAcquire("a").Permitted)));

        Assert.Equal(3, results.Count(permitted => permitted));
    }

    [Fact]
    public async Task Concurrent_counts_and_refunds_keep_the_count_exact()
    {
        var limiter = Create(limit: 1000);
        var generation = limiter.TryAcquire("a").Generation;

        await Task.WhenAll(Enumerable.Range(0, 400).Select(index => Task.Run(() =>
        {
            limiter.TryAcquire("a");
            if (index % 2 == 0)
            {
                limiter.Refund("a", generation);
            }
        })));

        // 1 + 400 counted, 200 given back: 201 used, so 799 remain.
        var permitted = 0;
        while (limiter.TryAcquire("a").Permitted)
        {
            permitted++;
        }

        Assert.Equal(799, permitted);
    }

    [Fact]
    public void Wrong_settings_are_refused()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new ContactRateLimiter(0, Hour, 10, _clock));
        Assert.Throws<ArgumentOutOfRangeException>(() => new ContactRateLimiter(3, TimeSpan.Zero, 10, _clock));
        Assert.Throws<ArgumentOutOfRangeException>(() => new ContactRateLimiter(3, Hour, 0, _clock));
    }
}
