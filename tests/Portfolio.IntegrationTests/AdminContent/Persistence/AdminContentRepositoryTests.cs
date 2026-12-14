using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Content;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Media;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Content.Admin;
using Portfolio.Infrastructure.Media;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.AdminContent.Persistence;

/// <summary>The repositories of the admin write side on a real PostgreSQL: locks, paging, slugs, usages per role, public reads.</summary>
[Trait("Unit", "u6-admin-content")]
[Collection(PostgresCollection.Name)]
public sealed class AdminContentRepositoryTests(PostgresFixture postgres)
{
    private static readonly DateTimeOffset Now = ContentDb.Start;

    internal static ProjectAdminRepository Projects(PortfolioDbContext context) => new(context, new MediaUsageRegistrar(context));

    internal static async Task<Project> CreateProjectAsync(ContentDb db, string slug, bool published = false)
    {
        await using var context = db.NewContext();
        var repository = Projects(context);
        await using var scope = await repository.OpenNewAsync(CancellationToken.None);
        var (project, issues) = Project.CreateDraft(
            new ProjectEdit(slug, new LocalizedText("Tiêu đề", "Title"), new LocalizedText("Tóm tắt", "Summary"), new LocalizedText("Nội dung", "Body")),
            null);
        Assert.Empty(issues);
        if (published)
        {
            project!.Publish([ContentLanguage.Vi, ContentLanguage.En], Now);
        }

        scope.Add(project!);
        await scope.CommitAsync(CancellationToken.None);
        return project!;
    }

    [Fact]
    public async Task Two_writers_of_one_project_run_one_after_the_other_and_the_second_sees_the_version_of_the_first()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await CreateProjectAsync(db, "race");
        await using var firstContext = db.NewContext();
        await using var secondContext = db.NewContext();
        var first = await Projects(firstContext).OpenAsync(project.Id, CancellationToken.None);

        var second = Projects(secondContext).OpenAsync(project.Id, CancellationToken.None);
        await Task.Delay(400);
        Assert.False(second.IsCompleted);

        first.Entity!.Edit(new ProjectEdit("race", new LocalizedText("Mới", "New"), new LocalizedText("a", "b"), new LocalizedText("c", "d")));
        await first.CommitAsync(CancellationToken.None);
        await first.DisposeAsync();

        await using var secondScope = await second.WaitAsync(TimeSpan.FromSeconds(10));
        Assert.Equal(2, secondScope.Entity!.Version);
        Assert.Equal("New", secondScope.Entity.Title.En);
    }

    [Fact]
    public async Task A_slug_held_by_a_project_in_the_trash_is_reported_with_its_place()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await CreateProjectAsync(db, "taken");
        await using (var context = db.NewContext())
        {
            await using var scope = await Projects(context).OpenAsync(project.Id, CancellationToken.None);
            scope.Entity!.MoveToTrash(Now);
            await scope.CommitAsync(CancellationToken.None);
        }

        await using var other = db.NewContext();
        await using var fresh = await Projects(other).OpenNewAsync(CancellationToken.None);
        var conflict = await fresh.FindSlugConflictAsync("taken", CancellationToken.None);

        Assert.Equal(new Portfolio.Application.Errors.SlugConflict("project", project.Id, "Tiêu đề", "trash"), conflict);
        Assert.Null(await fresh.FindSlugConflictAsync("free", CancellationToken.None));
    }

    [Fact]
    public async Task A_list_of_1000_projects_is_paged_by_20_newest_first_and_the_trash_is_apart()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var drafts = Enumerable.Range(0, 1000).Select(index => Project.Create(ContentDb.ProjectDraft($"p-{index:D4}", PublicationState.Draft))).ToList();
        await db.SaveAllAsync([.. drafts]);
        await db.TrashAsync<Project>("p-0007");

        await using var context = db.NewContext();
        var repository = Projects(context);
        var first = await repository.ListAsync(false, 1, CancellationToken.None);
        var last = await repository.ListAsync(false, 50, CancellationToken.None);
        var beyond = await repository.ListAsync(false, 51, CancellationToken.None);
        var trash = await repository.ListAsync(true, 1, CancellationToken.None);

        Assert.Equal(20, first.Items.Count);
        Assert.Equal(999, first.Total);
        Assert.Equal(19, last.Items.Count);
        Assert.Empty(beyond.Items);
        Assert.Equal("p-0007", Assert.Single(trash.Items).Slug);
        Assert.Equal(1, trash.Total);
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM pg_indexes WHERE indexname = 'ix_projects_updated_at_id'"));
    }

    [Fact]
    public async Task Skills_are_paged_by_20_in_display_order_and_new_skills_go_last()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync([.. Enumerable.Range(0, 1000).Select(index => Skill.Create(new SkillDraft(new LocalizedText($"v{index}", $"e{index}"), new LocalizedText("g", "g"), index)))]);

        await using var context = db.NewContext();
        var repository = new SkillAdminRepository(context);
        var page = await repository.ListAsync(2, CancellationToken.None);
        await using var scope = await repository.OpenAsync(null, CancellationToken.None);

        Assert.Equal(1000, page.Total);
        Assert.Equal(Enumerable.Range(20, 20), page.Items.Select(item => item.DisplayOrder));
        Assert.Equal(1000, scope.NextDisplayOrder);
    }

    [Fact]
    public async Task Two_creates_of_experiences_at_once_get_two_positions()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Experience.Create(ContentDb.ExperienceDraft()));

        async Task<int> CreateAsync()
        {
            await using var context = db.NewContext();
            await using var scope = await new ExperienceAdminRepository(context).OpenAsync(null, true, CancellationToken.None);
            var order = scope.NextDisplayOrder;
            await Task.Delay(150);
            scope.Add(Experience.Create(ContentDb.ExperienceDraft() with { DisplayOrder = order }));
            await scope.CommitAsync(CancellationToken.None);
            return order;
        }

        var orders = await Task.WhenAll(CreateAsync(), CreateAsync());

        Assert.Equal([1, 2], orders.Order());
    }

    [Fact]
    public async Task Moving_experiences_in_one_transaction_writes_every_position_and_raises_the_versions()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var first = await db.SaveAsync(Experience.Create(ContentDb.ExperienceDraft() with { DisplayOrder = 0 }));
        var second = await db.SaveAsync(Experience.Create(ContentDb.ExperienceDraft() with { DisplayOrder = 1 }));

        await using (var context = db.NewContext())
        {
            await using var scope = await new ExperienceAdminRepository(context).OpenAsync(null, true, CancellationToken.None);
            scope.All.Single(item => item.Id == first.Id).MoveTo(1);
            scope.All.Single(item => item.Id == second.Id).MoveTo(0);
            await scope.CommitAsync(CancellationToken.None);
        }

        await using var read = db.NewContext();
        var list = await new ExperienceAdminRepository(read).ListAsync(CancellationToken.None);
        Assert.Equal([second.Id, first.Id], list.Select(item => item.Id));
        Assert.All(list, item => Assert.Equal(2, item.Version));
    }

    [Fact]
    public async Task Each_write_replaces_only_the_usage_rows_of_its_own_role()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await CreateProjectAsync(db, "roles");
        var cover = await db.SaveAsync(MediaData.Asset());
        var body = await db.SaveAsync(MediaData.Asset());
        var other = await db.SaveAsync(MediaData.Asset());

        await using (var context = db.NewContext())
        {
            await using var scope = await Projects(context).OpenAsync(project.Id, CancellationToken.None);
            Assert.True(await scope.SetCoverAsync(cover.Id, CancellationToken.None));
            await scope.SetBodyUsagesAsync([body.Id, cover.Id], CancellationToken.None);
            await scope.CommitAsync(CancellationToken.None);
        }

        await using (var context = db.NewContext())
        {
            await using var scope = await Projects(context).OpenAsync(project.Id, CancellationToken.None);
            await scope.SetBodyUsagesAsync([other.Id], CancellationToken.None);
            await scope.CommitAsync(CancellationToken.None);
        }

        await using var read = db.NewContext();
        var rows = await read.MediaUsages.AsNoTracking().OrderBy(usage => usage.Role).ToListAsync();
        Assert.Equal(
            [(MediaUsageRoles.Body, other.Id), (MediaUsageRoles.Cover, cover.Id)],
            rows.Select(row => (row.Role, row.MediaId)));
        Assert.Equal(cover.Id, (await read.Projects.AsNoTracking().SingleAsync()).CoverMediaId);
    }

    [Fact]
    public async Task An_image_used_in_a_text_a_page_or_the_profile_cannot_be_deleted_and_each_place_is_listed_once()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await CreateProjectAsync(db, "uses");
        var asset = await db.SaveAsync(MediaData.Asset());
        var pageId = Guid.CreateVersion7();
        await db.SaveAllAsync(
            SitePage.Create(ContentDb.PageDraft("terms")),
            Profile.Create(ContentDb.ProfileDraft()),
            MediaUsage.Create(asset.Id, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Cover),
            MediaUsage.Create(asset.Id, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Body));
        await using (var seed = db.NewContext())
        {
            var page = await seed.SitePages.SingleAsync();
            var profile = await seed.Profiles.SingleAsync();
            seed.MediaUsages.AddRange(
                MediaUsage.Create(asset.Id, MediaUsageKinds.SitePage, page.Id, MediaUsageRoles.Body),
                MediaUsage.Create(asset.Id, MediaUsageKinds.Profile, profile.Id, MediaUsageRoles.Avatar));
            await seed.SaveChangesAsync();
        }

        await using var context = db.NewContext();
        var result = await new MediaRepository(context).DeleteAsync(asset.Id, CancellationToken.None);

        Assert.Equal(MediaDeleteStatus.InUse, result.Status);
        Assert.Equal([MediaUsageKinds.Project, MediaUsageKinds.SitePage, MediaUsageKinds.Profile], result.Usages.Select(usage => usage.Kind));
        Assert.NotEqual(Guid.Empty, pageId);
    }

    [Fact]
    public async Task The_cover_set_by_the_form_and_by_the_library_stay_consistent_and_raise_the_version()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await CreateProjectAsync(db, "two-paths");
        var viaForm = await db.SaveAsync(MediaData.Asset());
        var viaLibrary = await db.SaveAsync(MediaData.Asset());
        await using (var context = db.NewContext())
        {
            await using var scope = await Projects(context).OpenAsync(project.Id, CancellationToken.None);
            await scope.SetCoverAsync(viaForm.Id, CancellationToken.None);
            scope.Entity!.NextVersion();
            await scope.CommitAsync(CancellationToken.None);
        }

        await using (var context = db.NewContext())
        {
            var change = await new ProjectCoverRepository(context).SetCoverAsync(project.Id, viaLibrary.Id, CancellationToken.None);
            Assert.Equal(CoverStatus.Changed, change.Status);
        }

        await using var read = db.NewContext();
        var stored = await read.Projects.AsNoTracking().SingleAsync();
        var usage = await read.MediaUsages.AsNoTracking().SingleAsync();
        Assert.Equal(viaLibrary.Id, stored.CoverMediaId);
        Assert.Equal(viaLibrary.Id, usage.MediaId);
        Assert.Equal(3, stored.Version);
    }

    [Fact]
    public async Task Erasing_a_project_for_good_frees_its_slug_and_every_usage()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await CreateProjectAsync(db, "erase-me");
        var asset = await db.SaveAsync(MediaData.Asset());
        await using (var context = db.NewContext())
        {
            await using var scope = await Projects(context).OpenAsync(project.Id, CancellationToken.None);
            await scope.SetCoverAsync(asset.Id, CancellationToken.None);
            await scope.SetBodyUsagesAsync([asset.Id], CancellationToken.None);
            await scope.CommitAsync(CancellationToken.None);
        }

        await using (var context = db.NewContext())
        {
            await using var scope = await Projects(context).OpenAsync(project.Id, CancellationToken.None);
            await scope.ErasePermanentlyAsync(CancellationToken.None);
            await scope.CommitAsync(CancellationToken.None);
        }

        await using var read = db.NewContext();
        Assert.Empty(await read.Projects.IgnoreQueryFilters().ToListAsync());
        Assert.Empty(await read.MediaUsages.ToListAsync());
        await CreateProjectAsync(db, "erase-me");
    }

    [Fact]
    public async Task The_public_read_shows_only_the_published_languages_and_hides_drafts_and_the_trash()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await CreateProjectAsync(db, "hidden-draft");
        await CreateProjectAsync(db, "shown-both", published: true);
        var viOnly = await CreateProjectAsync(db, "shown-vi");
        await using (var context = db.NewContext())
        {
            await using var scope = await Projects(context).OpenAsync(viOnly.Id, CancellationToken.None);
            scope.Entity!.Publish([ContentLanguage.Vi], Now);
            await scope.CommitAsync(CancellationToken.None);
        }

        await CreateProjectAsync(db, "in-trash", published: true);
        await db.TrashAsync<Project>("in-trash");

        var reader = db.NewReader();
        var list = await reader.ListProjectsAsync(Now.AddDays(1), CancellationToken.None);
        var detail = await reader.FindProjectAsync("shown-vi", Now.AddDays(1), CancellationToken.None);

        Assert.Equal(["shown-both", "shown-vi"], list.Select(row => row.Slug).Order());
        Assert.Null(await reader.FindProjectAsync("hidden-draft", Now.AddDays(1), CancellationToken.None));
        Assert.Null(await reader.FindProjectAsync("in-trash", Now.AddDays(1), CancellationToken.None));
        var mapped = PublicContentMapper.ToDetail(detail!);
        Assert.Equal(["vi"], mapped.AvailableLanguages);
        Assert.Null(mapped.Title.En);
        Assert.Equal("Tiêu đề", mapped.Title.Vi);
        Assert.Equal(["vi"], PublicContentMapper.ToSummary(list.Single(row => row.Slug == "shown-vi")).AvailableLanguages);
    }

    [Fact]
    public async Task A_page_with_no_published_language_is_not_public_and_one_published_in_english_shows_only_english()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            SitePage.Create(ContentDb.PageDraft("draft-page", PublicationState.Draft)),
            SitePage.Create(ContentDb.PageDraft("live-page", PublicationState.Draft)));
        await using (var context = db.NewContext())
        {
            var page = await context.SitePages.SingleAsync(item => item.Slug == "live-page");
            await using var scope = await new SitePageAdminRepository(context, new MediaUsageRegistrar(context)).OpenAsync(page.Id, CancellationToken.None);
            scope.Entity!.Publish([ContentLanguage.En], Now);
            await scope.CommitAsync(CancellationToken.None);
        }

        var reader = db.NewReader();

        Assert.Null(await reader.FindPageAsync("draft-page", Now, CancellationToken.None));
        var mapped = PublicContentMapper.ToDetail((await reader.FindPageAsync("live-page", Now, CancellationToken.None))!);
        Assert.Equal(["en"], mapped.AvailableLanguages);
        Assert.Null(mapped.Body.Vi);
    }
}
