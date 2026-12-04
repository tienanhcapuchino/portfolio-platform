using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Health;

namespace Portfolio.UnitTests.Health;

[Trait("Unit", "u1-skeleton")]
public sealed class ReadinessServiceTests
{
    private readonly FakeTimeProvider _clock = new();
    private readonly ScriptedProbe _probe = new();

    private ReadinessService Create() => new(_probe, _clock, NullLogger<ReadinessService>.Instance);

    [Fact]
    public async Task A_result_is_reused_for_three_and_a_half_seconds_from_the_start_of_the_check()
    {
        var service = Create();
        _probe.Behaviour = _ =>
        {
            _clock.Advance(TimeSpan.FromSeconds(1));
            return Task.FromResult(ScriptedProbe.Healthy);
        };

        await service.GetAsync(CancellationToken.None);
        _clock.Advance(TimeSpan.FromSeconds(2.4));
        await service.GetAsync(CancellationToken.None);
        Assert.Equal(1, _probe.Calls);

        _clock.Advance(TimeSpan.FromSeconds(0.1));
        await service.GetAsync(CancellationToken.None);
        Assert.Equal(2, _probe.Calls);
    }

    [Fact]
    public async Task Concurrent_callers_share_one_check()
    {
        var service = Create();
        var release = new TaskCompletionSource<IReadOnlyList<HealthCheckEntry>>();
        _probe.Behaviour = _ => release.Task;

        var callers = Enumerable.Range(0, 20).Select(_ => service.GetAsync(CancellationToken.None)).ToList();
        await _probe.Called.Task;
        release.SetResult(ScriptedProbe.Healthy);
        var reports = await Task.WhenAll(callers);

        Assert.Equal(1, _probe.Calls);
        Assert.All(reports, report => Assert.True(report.IsHealthy));
    }

    [Fact]
    public async Task A_check_running_longer_than_the_timeout_means_not_ready()
    {
        var service = Create();
        _probe.Behaviour = _ => new TaskCompletionSource<IReadOnlyList<HealthCheckEntry>>().Task;

        var pending = service.GetAsync(CancellationToken.None);
        await _probe.Called.Task;
        _clock.Advance(ReadinessService.CheckTimeout);
        var report = await pending;

        Assert.False(report.IsHealthy);
        Assert.Equal(ReadinessCheckNames.All, report.Checks.Select(check => check.Name));
    }

    [Fact]
    public async Task A_throwing_probe_means_not_ready_and_the_next_window_recovers()
    {
        var service = Create();
        _probe.Behaviour = _ => throw new InvalidOperationException("down");
        Assert.False((await service.GetAsync(CancellationToken.None)).IsHealthy);

        _probe.Behaviour = _ => Task.FromResult(ScriptedProbe.Healthy);
        _clock.Advance(ReadinessService.CacheDuration);

        Assert.True((await service.GetAsync(CancellationToken.None)).IsHealthy);
    }

    [Fact]
    public async Task A_caller_giving_up_does_not_cancel_the_shared_check()
    {
        var service = Create();
        var release = new TaskCompletionSource<IReadOnlyList<HealthCheckEntry>>();
        _probe.Behaviour = _ => release.Task;
        using var impatient = new CancellationTokenSource();

        var first = service.GetAsync(impatient.Token);
        var second = service.GetAsync(CancellationToken.None);
        await _probe.Called.Task;
        await impatient.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => first);
        release.SetResult(ScriptedProbe.Healthy);
        Assert.True((await second).IsHealthy);
    }

    [Fact]
    public void A_report_without_checks_is_not_healthy()
    {
        Assert.False(new ReadinessReport([]).IsHealthy);
    }

    private sealed class ScriptedProbe : IReadinessProbe
    {
        public static readonly IReadOnlyList<HealthCheckEntry> Healthy = [new(ReadinessCheckNames.Database, true)];

        public Func<CancellationToken, Task<IReadOnlyList<HealthCheckEntry>>> Behaviour { get; set; } = _ => Task.FromResult(Healthy);

        public TaskCompletionSource Called { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public int Calls { get; private set; }

        public Task<IReadOnlyList<HealthCheckEntry>> ProbeAsync(CancellationToken cancellationToken)
        {
            Calls++;
            Called.TrySetResult();
            return Behaviour(cancellationToken);
        }
    }
}
