using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>The gate that limits how many images are processed at once (NFR13.2, NFR13.15).</summary>
[Trait("Unit", "u5-media")]
public sealed class ConcurrencyGateTests
{
    [Fact]
    public async Task A_free_slot_is_taken_and_given_back()
    {
        using var gate = new ConcurrencyGate(1, new FakeTimeProvider());

        var lease = await gate.EnterAsync(ConcurrencyGate.WaitLimit, CancellationToken.None);

        Assert.NotNull(lease);
        Assert.Equal(0, gate.Available);
        lease.Dispose();
        lease.Dispose();
        Assert.Equal(1, gate.Available);
    }

    [Fact]
    public async Task With_no_slot_free_for_30_seconds_the_caller_gets_null()
    {
        var clock = new FakeTimeProvider();
        using var gate = new ConcurrencyGate(1, clock);
        using var held = await gate.EnterAsync(ConcurrencyGate.WaitLimit, CancellationToken.None);

        var waiting = gate.EnterAsync(ConcurrencyGate.WaitLimit, CancellationToken.None);
        clock.Advance(TimeSpan.FromSeconds(29));
        Assert.False(waiting.IsCompleted);
        clock.Advance(TimeSpan.FromSeconds(2));

        Assert.Null(await waiting);
        Assert.Equal(0, gate.Available);
    }

    [Fact]
    public async Task A_waiting_caller_gets_the_slot_when_it_is_released_in_time()
    {
        var clock = new FakeTimeProvider();
        using var gate = new ConcurrencyGate(1, clock);
        var held = await gate.EnterAsync(ConcurrencyGate.WaitLimit, CancellationToken.None);

        var waiting = gate.EnterAsync(ConcurrencyGate.WaitLimit, CancellationToken.None);
        clock.Advance(TimeSpan.FromSeconds(10));
        held!.Dispose();

        var second = await waiting;
        Assert.NotNull(second);
        second.Dispose();
    }

    [Fact]
    public async Task Two_slots_let_two_callers_in_and_the_third_waits()
    {
        var clock = new FakeTimeProvider();
        using var gate = new ConcurrencyGate(2, clock);
        using var one = await gate.EnterAsync(TimeSpan.FromSeconds(1), CancellationToken.None);
        using var two = await gate.EnterAsync(TimeSpan.FromSeconds(1), CancellationToken.None);

        var third = gate.EnterAsync(TimeSpan.FromSeconds(1), CancellationToken.None);
        clock.Advance(TimeSpan.FromSeconds(2));

        Assert.NotNull(one);
        Assert.NotNull(two);
        Assert.Null(await third);
    }

    [Fact]
    public async Task A_caller_that_goes_away_while_waiting_gets_a_cancellation_not_null()
    {
        using var gate = new ConcurrencyGate(1, new FakeTimeProvider());
        using var held = await gate.EnterAsync(ConcurrencyGate.WaitLimit, CancellationToken.None);
        using var cancel = new CancellationTokenSource();

        var waiting = gate.EnterAsync(ConcurrencyGate.WaitLimit, cancel.Token);
        await cancel.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => waiting);
    }
}
