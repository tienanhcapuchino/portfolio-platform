using Portfolio.Application.Media;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Media;

/// <summary>The records of the library on a real PostgreSQL (BR2.2, BR3.2 to BR3.4, NFR13.5).</summary>
[Trait("Unit", "u5-media")]
[Collection(PostgresCollection.Name)]
public sealed class MediaRepositoryTests(PostgresFixture postgres)
{
    private static MediaRepository Repository(ContentDb db) => new(db.NewContext());

    [Fact]
    public async Task The_list_is_newest_first_with_the_usage_counts_and_pages()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var assets = new List<MediaAsset>();
        for (var minute = 0; minute < 30; minute++)
        {
            assets.Add(await db.SaveAsync(MediaData.Asset(ContentDb.Start.AddMinutes(minute), $"photo-{minute}.jpg")));
        }

        var project = await db.SaveAsync(MediaData.NewProject("p"));
        await db.SaveAsync(MediaUsage.Create(assets[29].Id, MediaUsageKinds.Project, project.Id));

        var first = await Repository(db).ListAsync(1, 24, CancellationToken.None);
        var second = await Repository(db).ListAsync(2, 24, CancellationToken.None);

        Assert.Equal(30, first.Total);
        Assert.Equal(24, first.Items.Count);
        Assert.Equal(6, second.Items.Count);
        Assert.Equal("photo-29.jpg", first.Items[0].FileName);
        Assert.Equal(1, first.Items[0].UsageCount);
        Assert.Equal(0, first.Items[1].UsageCount);
        Assert.Equal($"/api/public/media/{assets[29].Id}.webp", first.Items[0].PublicPath);
        Assert.Equal("photo-0.jpg", second.Items[^1].FileName);
    }

    [Fact]
    public async Task A_page_past_the_end_is_empty_and_the_page_size_can_be_100()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(MediaData.Asset());

        var past = await Repository(db).ListAsync(5, 100, CancellationToken.None);

        Assert.Empty(past.Items);
        Assert.Equal(1, past.Total);
        Assert.Equal(100, past.PageSize);
    }

    [Fact]
    public async Task The_list_uses_six_statements_however_many_images_there_are()
    {
        var db = await ContentDb.CreateAsync(postgres);
        for (var index = 0; index < 10; index++)
        {
            await db.SaveAsync(MediaData.Asset(ContentDb.Start.AddMinutes(index)));
        }

        var commands = new CommandLog();
        await using var context = db.NewContext(commands);
        var page = await new MediaRepository(context).ListAsync(1, 24, CancellationToken.None);

        Assert.Equal(10, page.Items.Count);
        // The count, the page, and the places of the page: one statement each for projects, policy pages, the profile and
        // the settings of the look of the site (u11-site-branding). The number does not grow with the number of images.
        Assert.Equal(6, commands.Count);
    }

    [Fact]
    public async Task The_list_names_every_place_of_every_image_so_the_library_can_link_to_them()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var shared = await db.SaveAsync(MediaData.Asset(ContentDb.Start.AddMinutes(2), "shared.jpg"));
        var single = await db.SaveAsync(MediaData.Asset(ContentDb.Start.AddMinutes(1), "single.jpg"));
        var unused = await db.SaveAsync(MediaData.Asset(ContentDb.Start, "unused.jpg"));
        var first = await db.SaveAsync(MediaData.NewProject("first"));
        var second = await db.SaveAsync(MediaData.NewProject("second"));
        var trashed = await db.SaveAsync(MediaData.NewProject("trashed"));
        await db.SaveAsync(MediaUsage.Create(shared.Id, MediaUsageKinds.Project, first.Id));
        await db.SaveAsync(MediaUsage.Create(shared.Id, MediaUsageKinds.Project, second.Id));
        await db.SaveAsync(MediaUsage.Create(single.Id, MediaUsageKinds.Project, trashed.Id));
        await db.TrashAsync<Portfolio.Domain.Content.Project>("trashed");

        var page = await Repository(db).ListAsync(1, 24, CancellationToken.None);

        var sharedItem = page.Items.Single(item => item.Id == shared.Id);
        Assert.Equal(2, sharedItem.UsageCount);
        Assert.Equal(
            new[] { first.Id, second.Id }.Order(),
            sharedItem.Usages.Select(usage => usage.Id).Order());
        Assert.All(sharedItem.Usages, usage => Assert.Equal((MediaUsageKinds.Project, false), (usage.Kind, usage.Deleted)));
        var singleUsage = Assert.Single(page.Items.Single(item => item.Id == single.Id).Usages);
        Assert.Equal((trashed.Id, true), (singleUsage.Id, singleUsage.Deleted));
        Assert.Empty(page.Items.Single(item => item.Id == unused.Id).Usages);
    }

    [Fact]
    public async Task One_image_read_by_its_id_carries_its_places_too()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));
        await db.SaveAsync(MediaUsage.Create(asset.Id, MediaUsageKinds.Project, project.Id));

        var item = await Repository(db).FindAsync(asset.Id, CancellationToken.None);

        Assert.Equal(project.Id, Assert.Single(item!.Usages).Id);
        var afterAlt = await Repository(db).UpdateAltAsync(asset.Id, "vi", "en", CancellationToken.None);
        Assert.Equal(project.Id, Assert.Single(afterAlt!.Usages).Id);
    }

    [Fact]
    public async Task An_image_that_is_not_used_is_deleted_and_its_key_is_returned()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());

        var result = await Repository(db).DeleteAsync(asset.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.Deleted, result.Status);
        Assert.Equal(asset.StorageKey, result.StorageKey);
        Assert.Null(await Repository(db).FindAsync(asset.Id, CancellationToken.None));
    }

    [Fact]
    public async Task An_image_that_is_used_is_not_deleted_and_the_usages_are_listed()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var live = await db.SaveAsync(MediaData.NewProject("live"));
        await db.SaveAsync(MediaUsage.Create(asset.Id, MediaUsageKinds.Project, live.Id));

        var result = await Repository(db).DeleteAsync(asset.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.InUse, result.Status);
        Assert.Null(result.StorageKey);
        var usage = Assert.Single(result.Usages);
        Assert.Equal((MediaUsageKinds.Project, live.Id, false), (usage.Kind, usage.Id, usage.Deleted));
        Assert.NotNull(await Repository(db).FindAsync(asset.Id, CancellationToken.None));
    }

    [Fact]
    public async Task The_cover_of_a_soft_deleted_project_still_blocks_the_delete_and_is_marked_deleted()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("trashed"));
        await db.SaveAsync(MediaUsage.Create(asset.Id, MediaUsageKinds.Project, project.Id));
        await db.TrashAsync<Portfolio.Domain.Content.Project>("trashed");

        var delete = await Repository(db).DeleteAsync(asset.Id, CancellationToken.None);
        var usages = await Repository(db).ListUsagesAsync(asset.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.InUse, delete.Status);
        Assert.True(Assert.Single(usages!).Deleted);
        Assert.Equal(1, (await Repository(db).FindAsync(asset.Id, CancellationToken.None))!.UsageCount);
    }

    [Fact]
    public async Task Deleting_or_listing_the_usages_of_an_image_that_is_gone_says_not_found()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var delete = await Repository(db).DeleteAsync(Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.NotFound, delete.Status);
        Assert.Null(await Repository(db).ListUsagesAsync(Guid.CreateVersion7(), CancellationToken.None));
    }

    [Fact]
    public async Task A_cover_set_without_a_usage_row_still_blocks_the_delete()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = MediaData.NewProject("cover-only");
        project.SetCover(asset.Id);
        await db.SaveAsync(project);

        var result = await Repository(db).DeleteAsync(asset.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.InUse, result.Status);
    }

    [Fact]
    public async Task The_alt_text_is_saved_and_read_again_and_an_unknown_image_gives_null()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());

        var updated = await Repository(db).UpdateAltAsync(asset.Id, "Ảnh bìa", "Cover", CancellationToken.None);

        Assert.Equal(("Ảnh bìa", "Cover"), (updated!.AltVi, updated.AltEn));
        Assert.Equal("Cover", (await Repository(db).FindAsync(asset.Id, CancellationToken.None))!.AltEn);
        Assert.Null(await Repository(db).UpdateAltAsync(Guid.CreateVersion7(), "a", "b", CancellationToken.None));
    }

    [Fact]
    public async Task The_totals_and_the_known_keys_come_from_the_records()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var one = await db.SaveAsync(MediaData.Asset());
        await db.SaveAsync(MediaData.Asset());

        var stats = await Repository(db).StatsAsync(CancellationToken.None);
        var known = await Repository(db).KnownKeysAsync([one.StorageKey, "media/unknown.webp"], CancellationToken.None);

        Assert.Equal(new MediaStats(2, 2468), stats);
        Assert.Equal([one.StorageKey], known);
    }

    [Fact]
    public async Task With_no_images_the_totals_are_zero()
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(new MediaStats(0, 0), await Repository(db).StatsAsync(CancellationToken.None));
    }
}
