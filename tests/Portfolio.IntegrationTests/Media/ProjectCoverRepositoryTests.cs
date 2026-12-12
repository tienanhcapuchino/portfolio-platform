using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Media;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Media;

/// <summary>Cover changes, the usage registrar and the races between delete and set cover on a real PostgreSQL (BR4, BR5, ADR-001, ADR-002).</summary>
[Trait("Unit", "u5-media")]
[Collection(PostgresCollection.Name)]
public sealed class ProjectCoverRepositoryTests(PostgresFixture postgres)
{
    private static ProjectCoverRepository Covers(ContentDb db) => new(db.NewContext());

    private static async Task<long> UsagesOfAsync(PostgresFixture postgres, ContentDb db, Guid mediaId) =>
        await postgres.ScalarAsync<long>(db.Database.Name, $"SELECT count(*) FROM media_usages WHERE media_id = '{mediaId}'");

    [Fact]
    public async Task Setting_a_cover_changes_the_project_and_the_usage_together()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));

        var change = await Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);

        Assert.Equal(new CoverChange(CoverStatus.Changed, "p", null), change);
        Assert.Equal(asset.Id, (await db.NewContext().Projects.SingleAsync()).CoverMediaId);
        Assert.Equal(1, await UsagesOfAsync(postgres, db, asset.Id));
    }

    [Fact]
    public async Task Replacing_a_cover_moves_the_usage_and_frees_the_old_image()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var first = await db.SaveAsync(MediaData.Asset());
        var second = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));
        await Covers(db).SetCoverAsync(project.Id, first.Id, CancellationToken.None);

        var change = await Covers(db).SetCoverAsync(project.Id, second.Id, CancellationToken.None);

        Assert.Equal(first.Id, change.PreviousMediaId);
        Assert.Equal(0, await UsagesOfAsync(postgres, db, first.Id));
        Assert.Equal(1, await UsagesOfAsync(postgres, db, second.Id));
        Assert.Equal(MediaDeleteStatus.Deleted, (await new MediaRepository(db.NewContext()).DeleteAsync(first.Id, CancellationToken.None)).Status);
    }

    [Fact]
    public async Task Setting_the_same_cover_again_changes_nothing_and_keeps_the_count()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));
        await Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);

        var again = await Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);

        Assert.Equal(CoverStatus.Unchanged, again.Status);
        Assert.Equal(1, await UsagesOfAsync(postgres, db, asset.Id));
    }

    [Fact]
    public async Task Two_projects_can_share_one_image()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var one = await db.SaveAsync(MediaData.NewProject("one"));
        var two = await db.SaveAsync(MediaData.NewProject("two"));

        await Covers(db).SetCoverAsync(one.Id, asset.Id, CancellationToken.None);
        await Covers(db).SetCoverAsync(two.Id, asset.Id, CancellationToken.None);

        Assert.Equal(2, (await new MediaRepository(db.NewContext()).FindAsync(asset.Id, CancellationToken.None))!.UsageCount);
    }

    [Fact]
    public async Task A_soft_deleted_project_cannot_get_a_cover_but_the_project_is_checked_before_the_image()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("gone"));
        await db.TrashAsync<Project>("gone");

        var withImage = await Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);
        var withoutImage = await Covers(db).SetCoverAsync(project.Id, Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(CoverStatus.ProjectDeleted, withImage.Status);
        Assert.Equal(CoverStatus.ProjectDeleted, withoutImage.Status);
        Assert.Equal(0, await UsagesOfAsync(postgres, db, asset.Id));
    }

    [Fact]
    public async Task An_unknown_project_or_image_is_not_found_with_nothing_changed()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));

        var noProject = await Covers(db).SetCoverAsync(Guid.CreateVersion7(), asset.Id, CancellationToken.None);
        var noImage = await Covers(db).SetCoverAsync(project.Id, Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(CoverStatus.ProjectNotFound, noProject.Status);
        Assert.Equal(CoverStatus.MediaNotFound, noImage.Status);
        Assert.Null((await db.NewContext().Projects.SingleAsync()).CoverMediaId);
    }

    [Fact]
    public async Task Removing_a_cover_clears_both_and_a_second_removal_changes_nothing()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));
        await Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);

        var removed = await Covers(db).RemoveCoverAsync(project.Id, CancellationToken.None);
        var again = await Covers(db).RemoveCoverAsync(project.Id, CancellationToken.None);

        Assert.Equal(new CoverChange(CoverStatus.Changed, "p", asset.Id), removed);
        Assert.Equal(CoverStatus.Unchanged, again.Status);
        Assert.Equal(0, await UsagesOfAsync(postgres, db, asset.Id));
        Assert.Null((await db.NewContext().Projects.SingleAsync()).CoverMediaId);
    }

    [Fact]
    public async Task A_soft_deleted_project_can_lose_its_cover_which_unlocks_the_image()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("trashed"));
        await Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);
        await db.TrashAsync<Project>("trashed");

        var removed = await Covers(db).RemoveCoverAsync(project.Id, CancellationToken.None);
        var unknown = await Covers(db).RemoveCoverAsync(Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(CoverStatus.Changed, removed.Status);
        Assert.Equal(CoverStatus.ProjectNotFound, unknown.Status);
        Assert.Equal(MediaDeleteStatus.Deleted, (await new MediaRepository(db.NewContext()).DeleteAsync(asset.Id, CancellationToken.None)).Status);
    }

    [Fact]
    public async Task The_options_list_only_projects_that_are_not_in_the_trash_with_their_cover()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var alive = await db.SaveAsync(MediaData.NewProject("alive"));
        await db.SaveAsync(MediaData.NewProject("trashed"));
        await db.TrashAsync<Project>("trashed");
        await Covers(db).SetCoverAsync(alive.Id, asset.Id, CancellationToken.None);

        var options = await Covers(db).ListOptionsAsync(CancellationToken.None);

        var option = Assert.Single(options);
        Assert.Equal((alive.Id, asset.Id), (option.Id, option.CoverMediaId));
    }

    [Fact]
    public async Task A_delete_and_a_set_cover_at_the_same_moment_never_leave_a_cover_without_an_image()
    {
        for (var round = 0; round < 8; round++)
        {
            var db = await ContentDb.CreateAsync(postgres);
            var asset = await db.SaveAsync(MediaData.Asset());
            var project = await db.SaveAsync(MediaData.NewProject("race"));

            var delete = new MediaRepository(db.NewContext()).DeleteAsync(asset.Id, CancellationToken.None);
            var set = Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);
            await Task.WhenAll(delete, set);

            var deleteResult = await delete;
            var setResult = await set;
            var deleted = deleteResult.Status == MediaDeleteStatus.Deleted;
            var covered = setResult.Status == CoverStatus.Changed;
            Assert.True(deleted ^ covered, $"delete {deleteResult.Status}, set {setResult.Status}");
            Assert.Equal(covered ? 1L : 0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM media"));
            Assert.Equal(0L, await postgres.ScalarAsync<long>(
                db.Database.Name,
                "SELECT count(*) FROM projects p WHERE p.cover_media_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM media m WHERE m.id = p.cover_media_id)"));
            Assert.True(
                setResult.Status is CoverStatus.Changed or CoverStatus.MediaNotFound,
                $"set answered {setResult.Status}");
        }
    }

    [Fact]
    public async Task Two_set_covers_for_the_same_project_leave_exactly_one_usage()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var first = await db.SaveAsync(MediaData.Asset());
        var second = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));

        await Task.WhenAll(
            Covers(db).SetCoverAsync(project.Id, first.Id, CancellationToken.None),
            Covers(db).SetCoverAsync(project.Id, second.Id, CancellationToken.None));

        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM media_usages"));
        var cover = (await db.NewContext().Projects.SingleAsync()).CoverMediaId;
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, $"SELECT count(*) FROM media_usages WHERE media_id = '{cover}'"));
    }

    [Fact]
    public async Task The_cover_change_moves_updated_at_of_the_project_through_the_interceptor()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));
        db.Clock.Advance(TimeSpan.FromMinutes(7));

        await Covers(db).SetCoverAsync(project.Id, asset.Id, CancellationToken.None);

        Assert.Equal(ContentDb.Start.AddMinutes(7), (await db.NewContext().Projects.SingleAsync()).UpdatedAt);
    }

    [Fact]
    public async Task The_registrar_replaces_the_list_and_listing_shows_where_an_image_is_used()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var one = await db.SaveAsync(MediaData.Asset());
        var two = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));

        await using (var context = db.NewContext())
        {
            var registrar = new MediaUsageRegistrar(context);
            await registrar.RegisterAsync([one.Id], MediaUsageKinds.Project, project.Id, CancellationToken.None);
            await registrar.RegisterAsync([two.Id], MediaUsageKinds.Project, project.Id, CancellationToken.None);
            await registrar.RegisterAsync([two.Id, two.Id], MediaUsageKinds.Project, project.Id, CancellationToken.None);
        }

        await using var reader = db.NewContext();
        var check = new MediaUsageRegistrar(reader);
        Assert.Empty(await check.ListUsagesAsync(one.Id, CancellationToken.None));
        Assert.Equal(project.Id, Assert.Single(await check.ListUsagesAsync(two.Id, CancellationToken.None)).Id);
        Assert.Equal([Guid.Empty], await check.MissingAsync([one.Id, two.Id, Guid.Empty], CancellationToken.None));
    }

    [Fact]
    public async Task The_registrar_unregisters_and_a_missing_image_makes_the_save_fail()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));
        await using var context = db.NewContext();
        var registrar = new MediaUsageRegistrar(context);

        await registrar.RegisterAsync([asset.Id], MediaUsageKinds.Project, project.Id, CancellationToken.None);
        await registrar.UnregisterAsync(MediaUsageKinds.Project, project.Id, CancellationToken.None);
        Assert.Equal(0, await UsagesOfAsync(postgres, db, asset.Id));

        await Assert.ThrowsAsync<DbUpdateException>(() =>
            registrar.RegisterAsync([Guid.CreateVersion7()], MediaUsageKinds.Project, project.Id, CancellationToken.None));
    }

    [Fact]
    public async Task Registering_inside_the_transaction_of_the_caller_is_lost_with_it()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("p"));

        await using (var context = db.NewContext())
        {
            await using var transaction = await context.Database.BeginTransactionAsync();
            await new MediaUsageRegistrar(context).RegisterAsync([asset.Id], MediaUsageKinds.Project, project.Id, CancellationToken.None);
            await transaction.RollbackAsync();
        }

        Assert.Equal(0, await UsagesOfAsync(postgres, db, asset.Id));
    }
}
