using System.Threading.RateLimiting;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.RateLimiting;

namespace Portfolio.UnitTests.RateLimiting;

[Trait("Unit", "u1-skeleton")]
public sealed class AnchoredFixedWindowLimiterTests
{
    private readonly FakeTimeProvider _clock = new();

    [Fact]
    public void Requests_within_the_limit_pass_and_the_next_one_is_rejected()
    {
        using var limiter = Create(2);

        Assert.True(limiter.AttemptAcquire().IsAcquired);
        Assert.True(limiter.AttemptAcquire().IsAcquired);
        Assert.False(limiter.AttemptAcquire().IsAcquired);
    }

    [Theory]
    [InlineData(0, 60)]
    [InlineData(20, 40)]
    [InlineData(59.4, 1)]
    public void Retry_after_is_the_remaining_time_of_the_window_rounded_up(double elapsed, int expected)
    {
        using var limiter = Create(1);
        limiter.AttemptAcquire();
        _clock.Advance(TimeSpan.FromSeconds(elapsed));

        using var rejected = limiter.AttemptAcquire();

        Assert.True(rejected.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter));
        Assert.Equal(TimeSpan.FromSeconds(expected), retryAfter);
    }

    [Fact]
    public void A_new_window_starts_with_the_first_request_after_the_old_one()
    {
        using var limiter = Create(1);
        limiter.AttemptAcquire();
        _clock.Advance(TimeSpan.FromSeconds(90));

        Assert.True(limiter.AttemptAcquire().IsAcquired);
        _clock.Advance(TimeSpan.FromSeconds(59));
        Assert.False(limiter.AttemptAcquire().IsAcquired);
        _clock.Advance(TimeSpan.FromSeconds(1));
        Assert.True(limiter.AttemptAcquire().IsAcquired);
    }

    [Fact]
    public void It_is_not_idle_during_a_window_and_idle_afterwards()
    {
        using var limiter = Create(1);
        limiter.AttemptAcquire();

        Assert.Null(limiter.IdleDuration);
        _clock.Advance(TimeSpan.FromSeconds(75));
        Assert.Equal(TimeSpan.FromSeconds(15), limiter.IdleDuration);
    }

    [Fact]
    public async Task An_expired_partition_is_removed_by_the_partitioned_limiter()
    {
        var created = new List<AnchoredFixedWindowLimiter>();
        await using var partitioned = PartitionedRateLimiter.Create<string, string>(client =>
            RateLimitPartition.Get(client, _ =>
            {
                var limiter = Create(1);
                created.Add(limiter);
                return limiter;
            }));
        partitioned.AttemptAcquire("203.0.113.7").Dispose();

        _clock.Advance(TimeSpan.FromMinutes(5));

        var deadline = DateTime.UtcNow.AddSeconds(10);
        while (!created[0].IsDisposed && DateTime.UtcNow < deadline)
        {
            await Task.Delay(50);
        }

        Assert.True(created[0].IsDisposed);
        Assert.True(partitioned.AttemptAcquire("203.0.113.7").IsAcquired);
        Assert.Equal(2, created.Count);
    }

    [Theory]
    [InlineData(0, 60)]
    [InlineData(1, 0)]
    public void An_impossible_policy_is_refused(int permits, int seconds)
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => new AnchoredFixedWindowLimiter(permits, TimeSpan.FromSeconds(seconds), _clock));
    }

    private AnchoredFixedWindowLimiter Create(int permits) => new(permits, TimeSpan.FromSeconds(60), _clock);
}
