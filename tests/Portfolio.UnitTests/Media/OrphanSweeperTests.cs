using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>The sweep of files without a record (BR3.5, NFR13.13) and the schedule of the background services.</summary>
[Trait("Unit", "u5-media")]
public sealed class OrphanSweeperTests
{
    private readonly FakeMediaStore _store = new();
    private readonly FakeMediaRepository _repository = new();
    private readonly FakeTimeProvider _clock = new(new DateTimeOffset(2026, 12, 12, 8, 0, 0, TimeSpan.Zero));

    private OrphanSweeper Sweeper() => new(_repository, _store, _clock, NullLogger<OrphanSweeper>.Instance);

    [Fact]
    public async Task A_file_without_a_record_older_than_24_hours_is_removed()
    {
        _store.Files["media/old-orphan.webp"] = ([1], _clock.GetUtcNow().AddHours(-25));

        var removed = await Sweeper().SweepAsync(CancellationToken.None);

        Assert.Equal(1, removed);
        Assert.Empty(_store.Files);
    }

    [Fact]
    public async Task A_file_under_24_hours_old_is_kept_because_its_upload_may_still_be_saving()
    {
        _store.Files["media/fresh.webp"] = ([1], _clock.GetUtcNow().AddHours(-23));

        var removed = await Sweeper().SweepAsync(CancellationToken.None);

        Assert.Equal(0, removed);
        Assert.Single(_store.Files);
    }

    [Fact]
    public async Task A_file_that_has_a_record_is_kept_however_old_it_is()
    {
        var asset = MediaAsset.Create(Guid.CreateVersion7(), "a", 1, 1, 1, _clock.GetUtcNow());
        _repository.Assets.Add(asset);
        _store.Files[asset.StorageKey] = ([1], _clock.GetUtcNow().AddDays(-30));

        Assert.Equal(0, await Sweeper().SweepAsync(CancellationToken.None));
        Assert.Single(_store.Files);
    }

    [Fact]
    public async Task More_files_than_one_batch_are_all_checked()
    {
        for (var index = 0; index < 450; index++)
        {
            _store.Files[$"media/o{index}.webp"] = ([1], _clock.GetUtcNow().AddDays(-2));
        }

        Assert.Equal(450, await Sweeper().SweepAsync(CancellationToken.None));
    }

    [Fact]
    public async Task A_store_that_fails_fails_the_sweep_and_the_cleaner_swallows_it_for_tomorrow()
    {
        _store.Files["media/old.webp"] = ([1], _clock.GetUtcNow().AddDays(-2));
        _store.FailDelete = true;
        await Assert.ThrowsAsync<MediaStoreException>(() => Sweeper().SweepAsync(CancellationToken.None));

        var services = new ServiceCollection();
        services.AddScoped(_ => Sweeper());
        using var provider = services.BuildServiceProvider();
        var cleaner = new OrphanCleaner(provider.GetRequiredService<IServiceScopeFactory>(), _clock, NullLogger<OrphanCleaner>.Instance);

        await cleaner.RunOnceAsync(CancellationToken.None);
    }

    [Theory]
    [InlineData(1, 2)]
    [InlineData(3, 24)]
    [InlineData(23, 4)]
    public void The_cleaner_waits_until_the_next_03_00_UTC(int hour, int expectedHours)
    {
        var now = new DateTimeOffset(2026, 12, 12, hour, 0, 0, TimeSpan.Zero);

        Assert.Equal(TimeSpan.FromHours(expectedHours), OrphanCleaner.UntilNextRun(now));
    }

    [Fact]
    public async Task The_metrics_reporter_survives_a_database_failure()
    {
        var services = new ServiceCollection();
        services.AddScoped<IMediaRepository>(_ => throw new InvalidOperationException("db down"));
        using var provider = services.BuildServiceProvider();
        var reporter = new MediaMetricsReporter(
            provider.GetRequiredService<IServiceScopeFactory>(),
            MediaSettings.Disabled,
            new MediaStoreHealth(_clock),
            _clock,
            NullLogger<MediaMetricsReporter>.Instance);

        await reporter.ReportOnceAsync(CancellationToken.None);
    }

    [Fact]
    public async Task The_metrics_reporter_reads_the_totals_and_warns_at_80_percent()
    {
        _repository.Assets.Add(MediaAsset.Create(Guid.CreateVersion7(), "a", 900, 1, 1, _clock.GetUtcNow()));
        var services = new ServiceCollection();
        services.AddScoped<IMediaRepository>(_ => _repository);
        using var provider = services.BuildServiceProvider();
        var settings = new MediaSettings(true, "http://x", "bucket", "a", "b", 1, 1000, MediaSettings.DefaultMaxPixels, true);
        var logger = new ListLogger<MediaMetricsReporter>();
        var reporter = new MediaMetricsReporter(provider.GetRequiredService<IServiceScopeFactory>(), settings, new MediaStoreHealth(_clock), _clock, logger);

        await reporter.ReportOnceAsync(CancellationToken.None);

        var line = Assert.Single(logger.Entries);
        Assert.Equal(Microsoft.Extensions.Logging.LogLevel.Warning, line.Level);
        Assert.Contains("90", line.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_bucket_initializer_stops_when_the_store_answers()
    {
        var initializer = new MediaBucketInitializer(_store, _clock, NullLogger<MediaBucketInitializer>.Instance);

        await initializer.StartAsync(CancellationToken.None);
        await initializer.ExecuteTask!;
    }
}

internal sealed class ListLogger<T> : Microsoft.Extensions.Logging.ILogger<T>
{
    public List<(Microsoft.Extensions.Logging.LogLevel Level, string Message)> Entries { get; } = [];

    public IDisposable? BeginScope<TState>(TState state)
        where TState : notnull => null;

    public bool IsEnabled(Microsoft.Extensions.Logging.LogLevel logLevel) => true;

    public void Log<TState>(
        Microsoft.Extensions.Logging.LogLevel logLevel,
        Microsoft.Extensions.Logging.EventId eventId,
        TState state,
        Exception? exception,
        Func<TState, Exception?, string> formatter) =>
        Entries.Add((logLevel, formatter(state, exception)));
}
