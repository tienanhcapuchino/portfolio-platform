using System.Net.Sockets;
using Microsoft.Extensions.Time.Testing;
using Npgsql;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.UnitTests.Persistence;

[Trait("Unit", "u1-skeleton")]
public sealed class ReadRetryPolicyTests
{
    private readonly FakeTimeProvider _clock = new();
    private readonly List<TimeSpan> _delays = [];

    private ReadRetryPolicy Policy => new(_clock, (delay, _) =>
    {
        _delays.Add(delay);
        _clock.Advance(delay);
        return Task.CompletedTask;
    });

    [Fact]
    public async Task A_transient_connection_failure_is_retried_until_it_succeeds()
    {
        var attempts = 0;

        var result = await Policy.ExecuteReadAsync(_ =>
            ++attempts < 3 ? throw Transient() : Task.FromResult("ok"));

        Assert.Equal("ok", result);
        Assert.Equal(3, attempts);
        Assert.InRange(_delays[0], TimeSpan.FromMilliseconds(80), TimeSpan.FromMilliseconds(120));
        Assert.InRange(_delays[1], TimeSpan.FromMilliseconds(240), TimeSpan.FromMilliseconds(360));
    }

    [Fact]
    public async Task It_gives_up_after_two_retries()
    {
        var attempts = 0;

        await Assert.ThrowsAsync<NpgsqlException>(() => Policy.ExecuteReadAsync<string>(_ =>
        {
            attempts++;
            throw Transient();
        }));

        Assert.Equal(3, attempts);
    }

    [Fact]
    public async Task A_pool_or_open_timeout_is_not_retried()
    {
        var attempts = 0;

        await Assert.ThrowsAsync<NpgsqlException>(() => Policy.ExecuteReadAsync<string>(_ =>
        {
            attempts++;
            throw new NpgsqlException("The connection pool has been exhausted", new TimeoutException());
        }));

        Assert.Equal(1, attempts);
    }

    [Fact]
    public async Task No_attempt_starts_after_the_three_second_window()
    {
        var attempts = 0;

        await Assert.ThrowsAsync<NpgsqlException>(() => Policy.ExecuteReadAsync<string>(_ =>
        {
            attempts++;
            _clock.Advance(TimeSpan.FromSeconds(3));
            throw Transient();
        }));

        Assert.Equal(1, attempts);
    }

    [Fact]
    public void Wrapped_transient_errors_are_retriable_and_other_errors_are_not()
    {
        Assert.True(ReadRetryPolicy.IsRetriable(new InvalidOperationException("wrapper", Transient())));
        Assert.False(ReadRetryPolicy.IsRetriable(new InvalidOperationException("bug")));
        Assert.False(ReadRetryPolicy.IsRetriable(new OperationCanceledException()));
    }

    private static NpgsqlException Transient() => new("connection reset", new SocketException());
}
