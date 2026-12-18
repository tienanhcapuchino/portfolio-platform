using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Branding;
using Portfolio.Application.Media;
using Portfolio.Domain.Branding;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Branding;
using Portfolio.Infrastructure.Media;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Branding.Persistence;

/// <summary>The branding repository on a real PostgreSQL: the lock of a save, the usage rows by role, the reads (BR21.1, BR22.5, BR22.6, C9b).</summary>
[Trait("Unit", "u11-site-branding")]
[Collection(PostgresCollection.Name)]
public sealed class BrandingRepositoryTests(PostgresFixture postgres)
{
    private static BrandingRepository Repository(PortfolioDbContext context) => new(context, new MediaUsageRegistrar(context));

    private static async Task SaveFirstAsync(ContentDb db, BrandingDraft draft)
    {
        await using var context = db.NewContext();
        await using var scope = await Repository(context).OpenAsync(CancellationToken.None);
        Assert.Null(scope.Entity);
        scope.Add(SiteSettings.Create(draft));
        await scope.SetImageUsagesAsync(draft.LogoMediaIds, draft.FaviconMediaId, CancellationToken.None);
        await scope.CommitAsync(CancellationToken.None);
    }

    private static async Task SaveNextAsync(ContentDb db, BrandingDraft draft)
    {
        await using var context = db.NewContext();
        await using var scope = await Repository(context).OpenAsync(CancellationToken.None);
        scope.Entity!.Update(draft);
        await scope.SetImageUsagesAsync(draft.LogoMediaIds, draft.FaviconMediaId, CancellationToken.None);
        await scope.CommitAsync(CancellationToken.None);
    }

    private static async Task<List<(Guid MediaId, string Role)>> UsageRowsAsync(ContentDb db)
    {
        await using var context = db.NewContext();
        var rows = await context.MediaUsages.AsNoTracking()
            .Where(usage => usage.UsedByKind == MediaUsageKinds.SiteSettings && usage.UsedById == SiteSettings.SingletonId)
            .Select(usage => new { usage.MediaId, usage.Role })
            .ToListAsync();
        return rows.Select(row => (row.MediaId, row.Role)).OrderBy(row => row.Role, StringComparer.Ordinal).ThenBy(row => row.MediaId).ToList();
    }

    [Fact]
    public async Task Before_the_first_save_there_is_no_record_and_the_scope_has_no_entity()
    {
        var db = await ContentDb.CreateAsync(postgres);

        await using var context = db.NewContext();
        Assert.Null(await Repository(context).GetAsync(CancellationToken.None));
        await using var scope = await Repository(context).OpenAsync(CancellationToken.None);
        Assert.Null(scope.Entity);
    }

    [Fact]
    public async Task The_first_save_creates_version_1_and_a_later_save_raises_it_by_one()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await SaveFirstAsync(db, BrandingDraft.Default with { SiteName = "One" });

        await SaveNextAsync(db, BrandingDraft.Default with { SiteName = "Two" });

        await using var context = db.NewContext();
        var stored = await Repository(context).GetAsync(CancellationToken.None);
        Assert.Equal(2, stored!.Version);
        Assert.Equal("Two", stored.SiteName);
        Assert.Equal(1, await context.SiteSettings.CountAsync());
    }

    [Fact]
    public async Task A_scope_that_is_not_committed_stores_nothing_and_releases_the_lock()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logo = await db.SaveAsync(MediaData.Asset());
        await using (var context = db.NewContext())
        {
            await using var scope = await Repository(context).OpenAsync(CancellationToken.None);
            scope.Add(SiteSettings.Create(BrandingDraft.Default with { SharedLogo = new LogoIds(logo.Id, null) }));
            await scope.SetImageUsagesAsync([logo.Id], null, CancellationToken.None);
        }

        await using var read = db.NewContext();
        Assert.Null(await Repository(read).GetAsync(CancellationToken.None));
        Assert.Empty(await UsageRowsAsync(db));

        // The lock is gone, so another save can start at once.
        await SaveFirstAsync(db, BrandingDraft.Default);
    }

    [Fact]
    public async Task Two_saves_run_one_after_the_other_and_the_second_sees_the_first()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await SaveFirstAsync(db, BrandingDraft.Default);

        await using var firstContext = db.NewContext();
        await using var first = await Repository(firstContext).OpenAsync(CancellationToken.None);
        var secondContext = db.NewContext();
        var second = Task.Run(async () =>
        {
            await using var scope = await Repository(secondContext).OpenAsync(CancellationToken.None);
            return scope.Entity!.Version;
        });

        await Task.Delay(500);
        Assert.False(second.IsCompleted, "The second save must wait for the lock of the first.");
        first.Entity!.Update(BrandingDraft.Default with { SiteName = "First" });
        await first.CommitAsync(CancellationToken.None);

        Assert.Equal(2, await second.WaitAsync(TimeSpan.FromSeconds(20)));
        await secondContext.DisposeAsync();
    }

    [Fact]
    public async Task Two_first_saves_cannot_both_see_no_record_the_second_finds_the_first()
    {
        var db = await ContentDb.CreateAsync(postgres);

        await using var firstContext = db.NewContext();
        await using var first = await Repository(firstContext).OpenAsync(CancellationToken.None);
        Assert.Null(first.Entity);
        var secondContext = db.NewContext();
        var second = Task.Run(async () =>
        {
            await using var scope = await Repository(secondContext).OpenAsync(CancellationToken.None);
            return scope.Entity?.Version;
        });

        await Task.Delay(500);
        Assert.False(second.IsCompleted, "The second first save must wait for the lock of the first.");
        first.Add(SiteSettings.Create(BrandingDraft.Default));
        await first.CommitAsync(CancellationToken.None);

        Assert.Equal(1, await second.WaitAsync(TimeSpan.FromSeconds(20)));
        await secondContext.DisposeAsync();
    }

    [Fact]
    public async Task The_usage_rows_are_written_by_role_for_the_logos_and_the_favicon()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logo = await db.SaveAsync(MediaData.Asset());
        var dark = await db.SaveAsync(MediaData.Asset());
        var favicon = await db.SaveAsync(MediaData.Asset());

        await SaveFirstAsync(db, BrandingDraft.Default with { PublicLogo = new LogoIds(logo.Id, dark.Id), FaviconMediaId = favicon.Id });

        var rows = await UsageRowsAsync(db);
        Assert.Equal(3, rows.Count);
        Assert.Equal(2, rows.Count(row => row.Role == MediaUsageRoles.Logo));
        Assert.Contains((favicon.Id, MediaUsageRoles.Favicon), rows);
    }

    [Fact]
    public async Task Changing_an_image_drops_its_old_usage_and_registers_the_new_one()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var oldLogo = await db.SaveAsync(MediaData.Asset());
        var newLogo = await db.SaveAsync(MediaData.Asset());
        await SaveFirstAsync(db, BrandingDraft.Default with { SharedLogo = new LogoIds(oldLogo.Id, null) });

        await SaveNextAsync(db, BrandingDraft.Default with { SharedLogo = new LogoIds(newLogo.Id, null) });

        Assert.Equal([(newLogo.Id, MediaUsageRoles.Logo)], await UsageRowsAsync(db));
    }

    [Fact]
    public async Task An_image_used_by_two_fields_keeps_its_usage_when_one_field_changes()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var shared = await db.SaveAsync(MediaData.Asset());
        var other = await db.SaveAsync(MediaData.Asset());
        await SaveFirstAsync(db, BrandingDraft.Default with { SharedLogo = new LogoIds(shared.Id, null), PublicLogo = new LogoIds(shared.Id, null) });

        await SaveNextAsync(db, BrandingDraft.Default with { SharedLogo = new LogoIds(shared.Id, null), PublicLogo = new LogoIds(other.Id, null) });

        var rows = await UsageRowsAsync(db);
        Assert.Equal(2, rows.Count);
        Assert.Contains((shared.Id, MediaUsageRoles.Logo), rows);
        Assert.Contains((other.Id, MediaUsageRoles.Logo), rows);
    }

    [Fact]
    public async Task Removing_the_favicon_removes_only_the_favicon_usage_and_never_touches_other_kinds()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logo = await db.SaveAsync(MediaData.Asset());
        var favicon = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));
        await db.SaveAsync(MediaUsage.Create(logo.Id, MediaUsageKinds.Project, project.Id));
        await SaveFirstAsync(db, BrandingDraft.Default with { SharedLogo = new LogoIds(logo.Id, null), FaviconMediaId = favicon.Id });

        await SaveNextAsync(db, BrandingDraft.Default with { SharedLogo = new LogoIds(logo.Id, null) });

        Assert.Equal([(logo.Id, MediaUsageRoles.Logo)], await UsageRowsAsync(db));
        await using var context = db.NewContext();
        Assert.Equal(1, await context.MediaUsages.CountAsync(usage => usage.UsedByKind == MediaUsageKinds.Project));
    }

    [Fact]
    public async Task An_image_gone_between_the_check_and_the_write_is_a_missing_media_error_and_nothing_is_stored()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logo = await db.SaveAsync(MediaData.Asset());
        await using var context = db.NewContext();
        await using var scope = await Repository(context).OpenAsync(CancellationToken.None);
        scope.Add(SiteSettings.Create(BrandingDraft.Default with { SharedLogo = new LogoIds(logo.Id, null) }));
        await using (var other = db.NewContext())
        {
            other.Remove(await other.Set<MediaAsset>().SingleAsync(asset => asset.Id == logo.Id));
            await other.SaveChangesAsync();
        }

        await Assert.ThrowsAsync<BrandingMediaMissingException>(() => scope.SetImageUsagesAsync([logo.Id], null, CancellationToken.None));

        await using var read = db.NewContext();
        Assert.Null(await Repository(read).GetAsync(CancellationToken.None));
    }

    /// <summary>NFR22.12: a save that registers an image and the delete of that image from the library run together, ten times over.</summary>
    [Fact]
    public async Task A_save_that_registers_an_image_and_the_delete_of_that_image_never_deadlock_or_leave_a_wrong_usage_row()
    {
        var db = await ContentDb.CreateAsync(postgres);
        for (var round = 0; round < 10; round++)
        {
            var asset = await db.SaveAsync(MediaData.Asset());
            var draft = BrandingDraft.Default with { SharedLogo = new LogoIds(asset.Id, null) };

            var save = Task.Run(async () =>
            {
                await using var context = db.NewContext();
                await using var scope = await Repository(context).OpenAsync(CancellationToken.None);
                if (scope.Entity is null)
                {
                    scope.Add(SiteSettings.Create(draft));
                }
                else
                {
                    scope.Entity.Update(draft);
                }

                try
                {
                    await scope.SetImageUsagesAsync(draft.LogoMediaIds, draft.FaviconMediaId, CancellationToken.None);
                    await scope.CommitAsync(CancellationToken.None);
                    return true;
                }
                catch (BrandingMediaMissingException)
                {
                    return false;
                }
            });
            var delete = Task.Run(async () =>
            {
                await using var context = db.NewContext();
                return (await new MediaRepository(context).DeleteAsync(asset.Id, CancellationToken.None)).Status;
            });

            // A deadlock would hold both for ever: the wait is the proof that there is none.
            await Task.WhenAll(save, delete).WaitAsync(TimeSpan.FromSeconds(30));

            await using var read = db.NewContext();
            var exists = await read.Set<MediaAsset>().AnyAsync(item => item.Id == asset.Id);
            var usages = await read.MediaUsages.CountAsync(usage => usage.MediaId == asset.Id && usage.UsedByKind == MediaUsageKinds.SiteSettings);
            var referenced = await read.SiteSettings.AnyAsync(item => item.SharedLogoMediaId == asset.Id);
            var saved = await save;
            var deleted = await delete;
            if (saved)
            {
                // The save won: the image is kept, used once and pointed to by the record.
                Assert.Equal(MediaDeleteStatus.InUse, deleted);
                Assert.True(exists);
                Assert.Equal(1, usages);
                Assert.True(referenced);
            }
            else
            {
                // The delete won: the image is gone and nothing points to it, no row is left over.
                Assert.Equal(MediaDeleteStatus.Deleted, deleted);
                Assert.False(exists);
                Assert.Equal(0, usages);
                Assert.False(referenced);
            }
        }
    }

    [Fact]
    public async Task The_dimensions_are_of_the_images_that_exist_and_an_unknown_id_is_left_out()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaAsset.Create(Guid.CreateVersion7(), "a.jpg", 10, 640, 480, ContentDb.Start));
        await using var context = db.NewContext();

        var found = await Repository(context).GetDimensionsAsync([asset.Id, Guid.NewGuid()], CancellationToken.None);

        var item = Assert.Single(found);
        Assert.Equal(asset.Id, item.Id);
        Assert.Equal(640, item.Width);
        Assert.Equal(480, item.Height);
        Assert.Equal($"/api/public/media/{asset.Id}.webp", item.PublicPath);
        Assert.Empty(await Repository(context).GetDimensionsAsync([], CancellationToken.None));
    }

    [Fact]
    public async Task The_dimensions_leave_out_an_image_that_was_deleted()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        await using (var context = db.NewContext())
        {
            context.Remove(await context.Set<MediaAsset>().SingleAsync(item => item.Id == asset.Id));
            await context.SaveChangesAsync();
        }

        await using var read = db.NewContext();
        Assert.Empty(await Repository(read).GetDimensionsAsync([asset.Id], CancellationToken.None));
    }

    [Fact]
    public async Task The_media_list_names_the_settings_as_a_place_with_the_roles()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var both = await db.SaveAsync(MediaData.Asset());
        var logoOnly = await db.SaveAsync(MediaData.Asset());
        await SaveFirstAsync(db, BrandingDraft.Default with { SharedLogo = new LogoIds(both.Id, null), PublicLogo = new LogoIds(logoOnly.Id, null), FaviconMediaId = both.Id });

        var bothPlaces = await new MediaRepository(db.NewContext()).ListUsagesAsync(both.Id, CancellationToken.None);
        var logoPlaces = await new MediaRepository(db.NewContext()).ListUsagesAsync(logoOnly.Id, CancellationToken.None);

        var place = Assert.Single(bothPlaces!);
        Assert.Equal(MediaUsageKinds.SiteSettings, place.Kind);
        Assert.Equal(SiteSettings.SingletonId, place.Id);
        Assert.Equal("favicon, logo", place.Title);
        Assert.False(place.Deleted);
        Assert.Equal("logo", Assert.Single(logoPlaces!).Title);
    }

    [Fact]
    public async Task The_profile_name_is_read_in_the_language_asked_and_null_without_a_profile()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using (var empty = db.NewContext())
        {
            Assert.Null(await Repository(empty).GetProfileNameAsync("vi", CancellationToken.None));
        }

        await db.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));

        await using var context = db.NewContext();
        Assert.Equal("Nguyễn Văn A", await Repository(context).GetProfileNameAsync("vi", CancellationToken.None));
        Assert.Equal("Nguyen Van A", await Repository(context).GetProfileNameAsync("en", CancellationToken.None));
    }
}
