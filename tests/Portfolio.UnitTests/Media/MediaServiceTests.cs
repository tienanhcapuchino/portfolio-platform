using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>The upload, list, delete and alt text use cases with a store and a repository in memory (BR1, BR3, BR7.1).</summary>
[Trait("Unit", "u5-media")]
public sealed class MediaServiceTests
{
    private readonly FakeMediaStore _store = new();
    private readonly FakeMediaRepository _repository = new();
    private readonly FakeImageProcessor _processor = new();
    private readonly FakeTimeProvider _clock = new(new DateTimeOffset(2026, 12, 12, 8, 0, 0, TimeSpan.Zero));
    private readonly ConcurrencyGate _gate;
    private readonly MediaSettings _settings;

    public MediaServiceTests()
    {
        _gate = new ConcurrencyGate(1, _clock);
        _settings = new MediaSettings(true, "http://x", "bucket", "a", "b", 1, 1_000_000, MediaSettings.DefaultMaxPixels, true);
    }

    private MediaService Service() =>
        new(_repository, _store, _processor, _gate, _settings, _clock, NullLogger<MediaService>.Instance);

    [Fact]
    public async Task A_valid_upload_stores_the_file_then_the_record_and_returns_an_unused_image()
    {
        var result = await Service().UploadAsync(new byte[2000], "C:\\temp\\Holiday photo.jpg", CancellationToken.None);

        Assert.True(result.Succeeded);
        var item = result.Item!;
        Assert.Equal("Holiday photo.jpg", item.FileName);
        Assert.Equal(0, item.UsageCount);
        Assert.Equal($"/api/public/media/{item.Id}.webp", item.PublicPath);
        Assert.Equal("image/webp", item.ContentType);
        Assert.Equal(1000, item.SizeBytes);
        Assert.Contains($"media/{item.Id}.webp", _store.Files.Keys);
        Assert.Equal(2000, result.Metrics.InputBytes);
        Assert.Equal(1000, result.Metrics.OutputBytes);
        Assert.Equal(_clock.GetUtcNow(), item.UploadedAt);
    }

    [Fact]
    public async Task A_file_of_exactly_5_MB_is_accepted_and_one_byte_more_is_refused_before_processing()
    {
        var exact = await Service().UploadAsync(new byte[5 * 1024 * 1024], "a.png", CancellationToken.None);
        var over = await Service().UploadAsync(new byte[(5 * 1024 * 1024) + 1], "a.png", CancellationToken.None);

        Assert.True(exact.Succeeded);
        Assert.Equal(UploadFailure.FileTooLarge, over.Failure);
        Assert.Equal(1, _processor.Calls);
        Assert.Single(_repository.Assets);
    }

    [Theory]
    [InlineData(ImageRejection.NotAnImage, UploadFailure.NotAnImage)]
    [InlineData(ImageRejection.UnsupportedType, UploadFailure.UnsupportedType)]
    [InlineData(ImageRejection.TooLargeToProcess, UploadFailure.TooLargeToProcess)]
    public async Task A_refused_image_stores_nothing(ImageRejection rejection, UploadFailure expected)
    {
        _processor.Reject = rejection;

        var result = await Service().UploadAsync(new byte[10], "x.bin", CancellationToken.None);

        Assert.Equal(expected, result.Failure);
        Assert.Empty(_store.Files);
        Assert.Empty(_repository.Assets);
    }

    [Fact]
    public async Task When_the_store_fails_no_record_is_made()
    {
        _store.FailPut = true;

        var result = await Service().UploadAsync(new byte[10], "x.png", CancellationToken.None);

        Assert.Equal(UploadFailure.StoreUnavailable, result.Failure);
        Assert.Empty(_repository.Assets);
    }

    [Fact]
    public async Task When_the_record_fails_the_file_is_taken_away_again_and_the_error_is_not_hidden()
    {
        _repository.AddFailure = new InvalidOperationException("db down");

        await Assert.ThrowsAsync<InvalidOperationException>(() => Service().UploadAsync(new byte[10], "x.png", CancellationToken.None));

        Assert.Empty(_store.Files);
        Assert.Equal(1, _store.DeleteCalls);
    }

    [Fact]
    public async Task When_the_record_fails_and_the_file_cannot_be_deleted_the_original_error_still_surfaces()
    {
        _repository.AddFailure = new InvalidOperationException("db down");
        _store.FailDelete = true;

        await Assert.ThrowsAsync<InvalidOperationException>(() => Service().UploadAsync(new byte[10], "x.png", CancellationToken.None));
    }

    [Fact]
    public async Task An_upload_that_would_pass_the_quota_is_refused()
    {
        _repository.Assets.Add(MediaAsset.Create(Guid.CreateVersion7(), "old", 999_500, 10, 10, _clock.GetUtcNow()));

        var result = await Service().UploadAsync(new byte[10], "x.png", CancellationToken.None);

        Assert.Equal(UploadFailure.QuotaExceeded, result.Failure);
        Assert.Empty(_store.Files);
    }

    [Fact]
    public async Task An_upload_that_just_fits_the_quota_is_accepted()
    {
        _repository.Assets.Add(MediaAsset.Create(Guid.CreateVersion7(), "old", 999_000, 10, 10, _clock.GetUtcNow()));

        var result = await Service().UploadAsync(new byte[10], "x.png", CancellationToken.None);

        Assert.True(result.Succeeded);
    }

    [Fact]
    public async Task With_no_processing_slot_for_30_seconds_the_upload_is_busy_and_nothing_is_decoded()
    {
        using var held = await _gate.EnterAsync(ConcurrencyGate.WaitLimit, CancellationToken.None);

        var waiting = Service().UploadAsync(new byte[10], "x.png", CancellationToken.None);
        _clock.Advance(TimeSpan.FromSeconds(31));
        var result = await waiting;

        Assert.Equal(UploadFailure.Busy, result.Failure);
        Assert.Equal(0, _processor.Calls);
    }

    [Fact]
    public async Task The_slot_is_given_back_after_the_processing_so_the_next_upload_runs()
    {
        await Service().UploadAsync(new byte[10], "a.png", CancellationToken.None);
        _processor.Reject = ImageRejection.NotAnImage;
        await Service().UploadAsync(new byte[10], "b.png", CancellationToken.None);

        Assert.Equal(1, _gate.Available);
    }

    [Fact]
    public async Task Deleting_an_unused_image_removes_the_record_and_the_file()
    {
        var uploaded = (await Service().UploadAsync(new byte[10], "a.png", CancellationToken.None)).Item!;

        var outcome = await Service().DeleteAsync(uploaded.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.Deleted, outcome.Status);
        Assert.Empty(_store.Files);
        Assert.Empty(_repository.Assets);
    }

    [Fact]
    public async Task Deleting_a_used_image_changes_nothing_and_lists_where_it_is_used()
    {
        var uploaded = (await Service().UploadAsync(new byte[10], "a.png", CancellationToken.None)).Item!;
        _repository.Usages.Add((uploaded.Id, Guid.CreateVersion7()));

        var outcome = await Service().DeleteAsync(uploaded.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.InUse, outcome.Status);
        Assert.Single(outcome.Usages);
        Assert.Single(_store.Files);
        Assert.Single(_repository.Assets);
    }

    [Fact]
    public async Task A_file_that_cannot_be_deleted_after_the_record_is_gone_still_counts_as_deleted()
    {
        var uploaded = (await Service().UploadAsync(new byte[10], "a.png", CancellationToken.None)).Item!;
        _store.FailDelete = true;

        var outcome = await Service().DeleteAsync(uploaded.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.Deleted, outcome.Status);
        Assert.Empty(_repository.Assets);
        Assert.Single(_store.Files);
    }

    [Fact]
    public async Task Deleting_an_unknown_image_is_not_found_and_touches_no_file()
    {
        var outcome = await Service().DeleteAsync(Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.NotFound, outcome.Status);
        Assert.Equal(0, _store.DeleteCalls);
    }

    [Fact]
    public async Task The_alt_text_is_saved_and_a_text_over_300_characters_is_refused_by_field()
    {
        var uploaded = (await Service().UploadAsync(new byte[10], "a.png", CancellationToken.None)).Item!;

        var saved = await Service().UpdateAltAsync(uploaded.Id, "Mô tả", "Description", CancellationToken.None);
        var invalid = await Service().UpdateAltAsync(uploaded.Id, new string('a', 301), new string('b', 301), CancellationToken.None);
        var missing = await Service().UpdateAltAsync(Guid.CreateVersion7(), "a", "b", CancellationToken.None);

        Assert.Equal(AltStatus.Saved, saved.Status);
        Assert.Equal("Description", saved.Item!.AltEn);
        Assert.Equal(AltStatus.Invalid, invalid.Status);
        Assert.Equal(["altVi", "altEn"], invalid.InvalidFields);
        Assert.Equal(AltStatus.NotFound, missing.Status);
    }

    [Fact]
    public async Task A_public_file_is_opened_only_for_an_image_that_has_a_record()
    {
        var uploaded = (await Service().UploadAsync(new byte[10], "a.png", CancellationToken.None)).Item!;
        var orphan = Guid.CreateVersion7();
        _store.Files[MediaAsset.StorageKeyOf(orphan)] = ([1, 2, 3], _clock.GetUtcNow());

        await using var known = await Service().OpenPublicAsync(uploaded.Id, CancellationToken.None);
        await using var leftover = await Service().OpenPublicAsync(orphan, CancellationToken.None);

        Assert.NotNull(known.File);
        Assert.Null(leftover.File);
    }

    [Fact]
    public async Task The_list_passes_the_page_to_the_repository()
    {
        for (var index = 0; index < 3; index++)
        {
            await Service().UploadAsync(new byte[10], $"{index}.png", CancellationToken.None);
        }

        var page = await Service().ListAsync(2, 2, CancellationToken.None);

        Assert.Equal(3, page.Total);
        Assert.Single(page.Items);
    }
}
