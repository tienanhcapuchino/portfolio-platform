using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Contact;
using Portfolio.Infrastructure.Contact;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class ContactPurgeServiceTests : IAsyncDisposable
{
    private static readonly TimeSpan Step = TimeSpan.FromMinutes(10);

    private readonly FakeContactStore _store = new();
    private readonly CapturedLog<ContactPurgeService> _log = new();
    private readonly ServiceProvider _provider;
    private readonly List<(DateTimeOffset Cutoff, int Batch)> _calls = [];
    private readonly Lock _lock = new();
    private ContactPurgeService? _service;

    public ContactPurgeServiceTests() =>
        _provider = new ServiceCollection().AddScoped<IContactMessageStore>(_ => _store).BuildServiceProvider();

    private int CallCount
    {
        get
        {
            lock (_lock)
            {
                return _calls.Count;
            }
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_service is not null)
        {
            await _service.StopAsync(CancellationToken.None);
            _service.Dispose();
        }

        await _provider.DisposeAsync();
    }

    /// <summary>A fake clock that says when the service makes its first timer, so a test never guesses how long that takes.</summary>
    private sealed class SignallingClock(DateTimeOffset now) : FakeTimeProvider(now)
    {
        public TaskCompletionSource FirstTimer { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period)
        {
            var timer = base.CreateTimer(callback, state, dueTime, period);
            FirstTimer.TrySetResult();
            return timer;
        }
    }

    private async Task<FakeTimeProvider> StartAtAsync(DateTimeOffset now, Func<int, int>? deleted = null, Func<int, Exception?>? failure = null)
    {
        var clock = new SignallingClock(now);
        _store.Delete = (cutoff, batch, _) =>
        {
            int number;
            lock (_lock)
            {
                _calls.Add((cutoff, batch));
                number = _calls.Count;
            }

            if (failure?.Invoke(number) is { } error)
            {
                throw error;
            }

            return Task.FromResult(deleted?.Invoke(number) ?? 0);
        };
        _service = new ContactPurgeService(_provider.GetRequiredService<IServiceScopeFactory>(), clock, _log);
        await _service.StartAsync(CancellationToken.None);

        // The loop makes its first timer on the thread pool; the clock must not move before it exists.
        await clock.FirstTimer.Task.WaitAsync(TimeSpan.FromSeconds(10));
        return clock;
    }

    /// <summary>Moves the clock in steps until the condition holds, so a timer made late is still reached.</summary>
    private static async Task AdvanceUntilAsync(FakeTimeProvider clock, Func<bool> done, TimeSpan max)
    {
        var moved = TimeSpan.Zero;
        while (!done() && moved < max)
        {
            clock.Advance(Step);
            moved += Step;
            await Task.Delay(3);
        }

        Assert.True(done(), "The condition did not hold in time.");
    }

    private static async Task WaitUntilAsync(Func<bool> done)
    {
        var deadline = DateTime.UtcNow.AddSeconds(10);
        while (!done())
        {
            Assert.True(DateTime.UtcNow < deadline, "The condition did not hold in time.");
            await Task.Delay(5);
        }
    }

    [Fact]
    public void The_next_run_is_the_first_18_00_utc_strictly_after_now()
    {
        Assert.Equal(new DateTimeOffset(2026, 12, 11, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.NextRun(new DateTimeOffset(2026, 12, 11, 9, 0, 0, TimeSpan.Zero)));
        Assert.Equal(new DateTimeOffset(2026, 12, 12, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.NextRun(new DateTimeOffset(2026, 12, 11, 18, 0, 0, TimeSpan.Zero)));
        Assert.Equal(new DateTimeOffset(2026, 12, 12, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.NextRun(new DateTimeOffset(2026, 12, 11, 23, 59, 0, TimeSpan.Zero)));
        // 02:00 on the 12th in UTC+7 is 19:00 on the 11th in UTC: the next run is the next 18:00 UTC, on the 12th.
        Assert.Equal(new DateTimeOffset(2026, 12, 12, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.NextRun(new DateTimeOffset(2026, 12, 12, 2, 0, 0, TimeSpan.FromHours(7))));
        Assert.Equal(new DateTimeOffset(2027, 1, 1, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.NextRun(new DateTimeOffset(2026, 12, 31, 20, 0, 0, TimeSpan.Zero)));
    }

    [Fact]
    public void The_cutoff_is_six_calendar_months_back_and_clamped_to_the_last_day_of_a_shorter_month()
    {
        Assert.Equal(new DateTimeOffset(2026, 6, 11, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.CutoffFor(new DateTimeOffset(2026, 12, 11, 18, 0, 0, TimeSpan.Zero)));
        Assert.Equal(new DateTimeOffset(2027, 2, 28, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.CutoffFor(new DateTimeOffset(2027, 8, 31, 18, 0, 0, TimeSpan.Zero)));
        Assert.Equal(new DateTimeOffset(2028, 2, 29, 18, 0, 0, TimeSpan.Zero), ContactPurgeService.CutoffFor(new DateTimeOffset(2028, 8, 31, 18, 0, 0, TimeSpan.Zero)));
    }

    [Fact]
    public async Task It_does_not_run_at_start_up_even_when_the_start_is_after_18_00_utc()
    {
        var clock = await StartAtAsync(new DateTimeOffset(2026, 12, 11, 18, 0, 1, TimeSpan.Zero));

        await Task.Delay(100);
        clock.Advance(TimeSpan.FromHours(23) + TimeSpan.FromMinutes(59));
        await Task.Delay(100);

        Assert.Equal(0, CallCount);
        Assert.Empty(_log.Entries);
    }

    [Fact]
    public async Task It_runs_at_18_00_utc_with_the_cutoff_of_that_moment_and_logs_only_the_count()
    {
        var clock = await StartAtAsync(new DateTimeOffset(2026, 12, 11, 9, 0, 0, TimeSpan.Zero), deleted: _ => 7);

        clock.Advance(TimeSpan.FromHours(8) + TimeSpan.FromMinutes(59));
        await Task.Delay(100);
        Assert.Equal(0, CallCount);

        clock.Advance(TimeSpan.FromMinutes(1));
        await WaitUntilAsync(() => _log.Entries.Count == 1);

        var call = Assert.Single(_calls);
        Assert.Equal(new DateTimeOffset(2026, 6, 11, 18, 0, 0, TimeSpan.Zero), call.Cutoff);
        Assert.Equal(1000, call.Batch);
        var entry = Assert.Single(_log.Entries);
        Assert.Equal(LogLevel.Information, entry.Level);
        Assert.Equal("Contact purge deleted 7 messages", entry.Text);
    }

    [Fact]
    public async Task A_full_batch_is_followed_by_the_next_until_one_is_not_full()
    {
        var clock = await StartAtAsync(
            new DateTimeOffset(2026, 12, 11, 17, 59, 59, TimeSpan.Zero),
            deleted: number => number switch { 1 => 1000, 2 => 1000, 3 => 250, _ => 0 });

        clock.Advance(TimeSpan.FromSeconds(1));
        await WaitUntilAsync(() => _log.Entries.Count == 1);

        Assert.Equal(3, CallCount);
        Assert.Equal("Contact purge deleted 2250 messages", _log.Entries[0].Text);
    }

    [Fact]
    public async Task A_run_is_repeated_every_day()
    {
        var clock = await StartAtAsync(new DateTimeOffset(2026, 12, 11, 17, 59, 59, TimeSpan.Zero));

        clock.Advance(TimeSpan.FromSeconds(1));
        await WaitUntilAsync(() => CallCount == 1);
        await AdvanceUntilAsync(clock, () => CallCount == 2, TimeSpan.FromHours(25));

        Assert.Equal(2, _log.Entries.Count);
    }

    [Fact]
    public async Task A_failed_run_is_logged_by_the_type_of_the_error_only_and_retried_an_hour_later()
    {
        var clock = await StartAtAsync(
            new DateTimeOffset(2026, 12, 11, 17, 59, 59, TimeSpan.Zero),
            failure: number => number == 1 ? new InvalidOperationException("detail-marker-5531 for visitor@example.test") : null);

        clock.Advance(TimeSpan.FromSeconds(1));
        await WaitUntilAsync(() => CallCount == 1);
        await WaitUntilAsync(() => _log.Entries.Count == 1);
        Assert.Equal(LogLevel.Warning, _log.Entries[0].Level);
        Assert.Contains("InvalidOperationException", _log.Entries[0].Text, StringComparison.Ordinal);
        Assert.DoesNotContain("detail-marker-5531", _log.Entries[0].Text, StringComparison.Ordinal);
        Assert.DoesNotContain("visitor@example.test", _log.Entries[0].Text, StringComparison.Ordinal);

        await AdvanceUntilAsync(clock, () => CallCount == 2, TimeSpan.FromHours(4));
        await WaitUntilAsync(() => _log.Entries.Count == 2);
        Assert.Equal("Contact purge deleted 0 messages", _log.Entries[1].Text);
    }

    [Fact]
    public async Task A_run_that_keeps_failing_is_tried_seven_times_that_day_and_again_the_next_day()
    {
        var clock = await StartAtAsync(
            new DateTimeOffset(2026, 12, 11, 17, 59, 59, TimeSpan.Zero),
            failure: _ => new InvalidOperationException("down"));

        clock.Advance(TimeSpan.FromSeconds(1));
        // The retries come an hour apart (6 hours in all). A timer the loop makes late on a busy runner wastes the steps taken
        // before it existed, so the budget is wider than the 6 hours; the loop still ends as soon as the seventh call is made.
        await AdvanceUntilAsync(clock, () => CallCount == 7, TimeSpan.FromHours(16));

        // Nothing more for the rest of the day: the first try and six retries are all.
        clock.Advance(TimeSpan.FromHours(10));
        // "Nothing happens" cannot be waited for, only given time to not happen; a late loop makes this pass, never fail.
        await Task.Delay(150);
        Assert.Equal(7, CallCount);

        await AdvanceUntilAsync(clock, () => CallCount >= 8, TimeSpan.FromHours(24));
    }

    [Fact]
    public async Task Stopping_while_it_waits_ends_at_once()
    {
        await StartAtAsync(new DateTimeOffset(2026, 12, 11, 9, 0, 0, TimeSpan.Zero));

        var stopped = _service!.StopAsync(CancellationToken.None);

        await stopped.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.Empty(_log.Entries);
    }

    [Fact]
    public async Task Stopping_during_a_delete_that_honours_cancellation_ends_without_an_error_line()
    {
        var clock = await StartAtAsync(new DateTimeOffset(2026, 12, 11, 17, 59, 59, TimeSpan.Zero));
        var started = new TaskCompletionSource();
        _store.Delete = async (_, _, cancellation) =>
        {
            started.TrySetResult();
            await Task.Delay(Timeout.Infinite, cancellation);
            return 0;
        };

        clock.Advance(TimeSpan.FromSeconds(1));
        await started.Task.WaitAsync(TimeSpan.FromSeconds(5));
        await _service!.StopAsync(CancellationToken.None).WaitAsync(TimeSpan.FromSeconds(5));

        Assert.Empty(_log.Entries);
    }

    [Fact]
    public async Task Stopping_gives_up_waiting_for_a_stuck_delete_after_ten_seconds()
    {
        var clock = await StartAtAsync(new DateTimeOffset(2026, 12, 11, 17, 59, 59, TimeSpan.Zero));
        var started = new TaskCompletionSource();
        var never = new TaskCompletionSource<int>();
        _store.Delete = (_, _, _) =>
        {
            started.TrySetResult();
            return never.Task;
        };
        clock.Advance(TimeSpan.FromSeconds(1));
        await started.Task.WaitAsync(TimeSpan.FromSeconds(5));

        var stopping = _service!.StopAsync(CancellationToken.None);
        await Task.Delay(100);
        Assert.False(stopping.IsCompleted);
        clock.Advance(ContactPurgeService.StopTimeout);

        await stopping.WaitAsync(TimeSpan.FromSeconds(5));
        never.SetResult(0);
    }
}
