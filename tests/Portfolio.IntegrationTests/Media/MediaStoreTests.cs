using System.Net;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Media;
using Portfolio.Infrastructure.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Media;

/// <summary>The store adapter against a real RustFS 1.0.7 (NFR6.3, NFR6.4, NFR13.6).</summary>
[Trait("Unit", "u5-media")]
[Collection(MediaCollection.Name)]
public sealed class MediaStoreTests(MediaFixture fixture)
{
    private static readonly byte[] Content = [.. Enumerable.Range(0, 5000).Select(index => (byte)(index % 251))];

    private MediaStore NewStore(MediaSettings? settings = null) =>
        new(settings ?? fixture.RustFs.NewSettings(), TimeProvider.System, new MediaStoreHealth(TimeProvider.System), NullLogger<MediaStore>.Instance);

    [Fact]
    public async Task A_file_is_written_read_back_and_deleted()
    {
        using var store = NewStore();

        await store.PutAsync("media/one.webp", Content, CancellationToken.None);
        await using (var file = await store.GetAsync("media/one.webp", CancellationToken.None))
        {
            Assert.NotNull(file);
            using var copy = new MemoryStream();
            await file.Content.CopyToAsync(copy);
            Assert.Equal(Content, copy.ToArray());
            Assert.Equal(Content.Length, file.Length);
        }

        await store.DeleteAsync("media/one.webp", CancellationToken.None);

        Assert.Null(await store.GetAsync("media/one.webp", CancellationToken.None));
    }

    [Fact]
    public async Task The_bucket_is_made_on_the_first_write_and_making_it_again_is_safe()
    {
        var settings = fixture.RustFs.NewSettings();
        using var store = NewStore(settings);

        await store.EnsureBucketAsync(CancellationToken.None);
        await store.EnsureBucketAsync(CancellationToken.None);
        using var second = NewStore(settings);
        await second.EnsureBucketAsync(CancellationToken.None);
        await second.PutAsync("media/a.webp", Content, CancellationToken.None);

        Assert.NotNull(await store.GetAsync("media/a.webp", CancellationToken.None));
    }

    [Fact]
    public async Task Reading_or_deleting_a_key_that_does_not_exist_is_not_a_failure()
    {
        using var store = NewStore();
        await store.EnsureBucketAsync(CancellationToken.None);

        Assert.Null(await store.GetAsync("media/missing.webp", CancellationToken.None));
        await store.DeleteAsync("media/missing.webp", CancellationToken.None);
    }

    [Fact]
    public async Task The_list_returns_every_object_with_its_time_across_pages()
    {
        using var store = NewStore();
        for (var index = 0; index < 5; index++)
        {
            await store.PutAsync($"media/item-{index}.webp", Content, CancellationToken.None);
        }

        var listed = new List<StoredObject>();
        await foreach (var item in store.ListAsync(CancellationToken.None))
        {
            listed.Add(item);
        }

        Assert.Equal(5, listed.Count);
        Assert.All(listed, item => Assert.True(item.LastModified > DateTimeOffset.UtcNow.AddMinutes(-5)));
        Assert.Contains(listed, item => item.Key == "media/item-3.webp");
    }

    [Fact]
    public async Task When_the_store_is_down_every_call_fails_with_one_exception_that_names_no_key()
    {
        var health = new MediaStoreHealth(TimeProvider.System);
        using var store = new MediaStore(FakeSettings(), TimeProvider.System, health, NullLogger<MediaStore>.Instance);

        var put = await Assert.ThrowsAsync<MediaStoreException>(() => store.PutAsync("media/secret-name.webp", Content, CancellationToken.None));
        var get = await Assert.ThrowsAsync<MediaStoreException>(() => store.GetAsync("media/secret-name.webp", CancellationToken.None));

        Assert.DoesNotContain("secret-name", put.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("secret-name", get.Message, StringComparison.Ordinal);
        Assert.True(health.RecentFailures >= 2);
    }

    [Fact]
    public async Task A_cancelled_call_stops_without_counting_as_a_store_failure()
    {
        var health = new MediaStoreHealth(TimeProvider.System);
        using var store = new MediaStore(fixture.RustFs.NewSettings(), TimeProvider.System, health, NullLogger<MediaStore>.Instance);
        using var cancel = new CancellationTokenSource();
        await cancel.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => store.PutAsync("media/x.webp", Content, cancel.Token));

        Assert.Equal(0, health.RecentFailures);
    }

    [Fact]
    public async Task Nobody_without_the_keys_can_read_list_write_or_delete_from_outside()
    {
        var settings = fixture.RustFs.NewSettings();
        using var store = NewStore(settings);
        await store.PutAsync("media/private.webp", Content, CancellationToken.None);
        using var http = new HttpClient();
        var bucket = $"{settings.Endpoint}/{settings.Bucket}";

        Assert.Equal(HttpStatusCode.Forbidden, (await http.GetAsync(bucket + "/media/private.webp")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await http.GetAsync(bucket + "?list-type=2")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await http.PutAsync(bucket + "/media/evil.webp", new ByteArrayContent(Content))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await http.DeleteAsync(bucket + "/media/private.webp")).StatusCode);
        Assert.NotNull(await store.GetAsync("media/private.webp", CancellationToken.None));
    }

    [Fact]
    public async Task The_health_counter_forgets_a_failure_after_ten_minutes()
    {
        var clock = new FakeTimeProvider();
        var health = new MediaStoreHealth(clock);

        health.RecordFailure();
        clock.Advance(TimeSpan.FromMinutes(9));
        health.RecordFailure();
        Assert.Equal(2, health.RecentFailures);
        clock.Advance(TimeSpan.FromMinutes(2));

        Assert.Equal(1, health.RecentFailures);
        await Task.CompletedTask;
    }

    private static MediaSettings FakeSettings() => RustFsFixture.Unreachable();
}
