using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Content;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.AdminContent.Application;

/// <summary>The project use cases over a real PostgreSQL: BR1 to BR3, BR9, BR10, BR12.</summary>
[Trait("Unit", "u6-admin-content")]
[Collection(PostgresCollection.Name)]
public sealed class ProjectAdminServiceTests(PostgresFixture postgres)
{
    private const string UnknownComponent = ":::danger\nx\n:::";

    private async Task<(ContentHarness Harness, ProjectDto Project)> NewProjectAsync(string? slug = "my-project")
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var created = await harness.Projects().CreateAsync(ContentHarness.ProjectRequest(slug), CancellationToken.None);
        Assert.Equal(WriteStatus.Created, created.Status);
        return (harness, created.Value!);
    }

    [Fact]
    public async Task A_project_is_created_as_a_draft_in_both_languages_with_version_one()
    {
        var (_, project) = await NewProjectAsync();

        Assert.Equal(1, project.Version);
        Assert.Equal("draft", project.Publication.Vi);
        Assert.Equal("draft", project.Publication.En);
        Assert.Equal("Tiêu đề", project.Title.Vi);
    }

    [Fact]
    public async Task The_facts_of_a_case_study_are_stored_and_a_text_only_save_keeps_them()
    {
        var (harness, project) = await NewProjectAsync();
        var withFacts = ContentHarness.ProjectRequest() with
        {
            Featured = true,
            RepositoryUrl = "https://github.com/example/repo",
            Metrics = [new ProjectMetricDto(new Localized("Người dùng", "Users"), "3,000+", 0)],
            Tags = ["dotnet", "rabbitmq"],
            ProductionSystem = new ProductionSystemDto(new Localized(null, "About 3,000 concurrent users"), null, null, null),
        };

        var saved = await harness.Projects().UpdateAsync(project.Id, project.Version, withFacts, CancellationToken.None);
        Assert.Equal(WriteStatus.Ok, saved.Status);
        var again = await harness.Projects().UpdateAsync(saved.Value!.Id, saved.Value.Version, ContentHarness.ProjectRequest(), CancellationToken.None);
        Assert.Equal(WriteStatus.Ok, again.Status);

        var stored = await harness.Projects().GetAsync(project.Id, CancellationToken.None);
        Assert.True(stored!.Featured);
        Assert.Equal("https://github.com/example/repo", stored.RepositoryUrl);
        Assert.Equal(["dotnet", "rabbitmq"], stored.Tags);
        Assert.Equal("3,000+", Assert.Single(stored.Metrics).Value);
        Assert.Equal("About 3,000 concurrent users", stored.ProductionSystem.Scale!.En);
    }

    [Fact]
    public async Task A_bad_fact_is_refused_with_its_field_and_nothing_is_stored()
    {
        var (harness, project) = await NewProjectAsync();
        var request = ContentHarness.ProjectRequest() with { Featured = true, DemoUrl = "javascript:alert(1)" };

        var result = await harness.Projects().UpdateAsync(project.Id, project.Version, request, CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        Assert.Contains(result.Errors!, error => error.Field == "demoUrl");
        var stored = await harness.Projects().GetAsync(project.Id, CancellationToken.None);
        Assert.False(stored!.Featured);
        Assert.Equal(project.Version, stored.Version);
    }

    [Fact]
    public async Task A_bad_fact_and_a_bad_slug_are_both_reported_in_one_answer()
    {
        var (harness, project) = await NewProjectAsync();
        var request = ContentHarness.ProjectRequest() with
        {
            Slug = "Not A Slug!",
            Tags = [new string('x', 200)],
            DemoUrl = "javascript:alert(1)",
        };

        var result = await harness.Projects().UpdateAsync(project.Id, project.Version, request, CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        Assert.Contains(result.Errors!, error => error.Field == "slug");
        Assert.Contains(result.Errors!, error => error.Field == "demoUrl");
    }

    [Fact]
    public async Task A_missing_slug_is_made_from_the_english_title_without_accents()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));

        var created = await harness.Projects().CreateAsync(ContentHarness.ProjectRequest(slug: null, titleEn: "Hệ thống  Đặt hàng 2.0!"), CancellationToken.None);

        Assert.Equal("he-thong-dat-hang-2-0", created.Value!.Slug);
    }

    [Fact]
    public async Task No_slug_and_no_title_gives_a_slug_error_and_nothing_is_stored()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var request = new ProjectRequest(null, null, null, null, null);

        var result = await harness.Projects().CreateAsync(request, CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        Assert.Contains(result.Errors!, error => error.Field == "slug");
        Assert.Empty((await harness.Projects().ListAsync(false, 1, CancellationToken.None)).Items);
    }

    [Fact]
    public async Task A_slug_held_by_a_project_in_the_trash_is_taken_and_names_the_trash()
    {
        var (harness, project) = await NewProjectAsync();
        await harness.Projects().TrashAsync(project.Id, project.Version, CancellationToken.None);

        var again = await harness.Projects().CreateAsync(ContentHarness.ProjectRequest(), CancellationToken.None);

        Assert.Equal(WriteStatus.SlugTaken, again.Status);
        Assert.Equal("trash", again.Conflict!.Location);
        Assert.Equal(project.Id, again.Conflict.Id);
    }

    [Fact]
    public async Task An_unknown_component_is_refused_with_its_place_language_and_field_and_nothing_changes()
    {
        var (harness, project) = await NewProjectAsync();

        var result = await harness.Projects().UpdateAsync(project.Id, project.Version, ContentHarness.ProjectRequest(bodyEn: $"Hi\n\n{UnknownComponent}"), CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        var error = Assert.Single(result.Errors!);
        Assert.Equal(("body", "component_not_allowed", "en", 3, "danger"), (error.Field, error.Code, error.Lang, error.Line, error.Component));
        Assert.Equal(1, (await harness.Projects().GetAsync(project.Id, CancellationToken.None))!.Version);
    }

    [Fact]
    public async Task An_image_outside_the_library_and_an_image_that_is_gone_are_refused()
    {
        var (harness, project) = await NewProjectAsync();

        var external = await harness.Projects().UpdateAsync(project.Id, project.Version, ContentHarness.ProjectRequest(bodyVi: "![x](https://evil.test/a.png)"), CancellationToken.None);
        var gone = await harness.Projects().UpdateAsync(project.Id, project.Version, ContentHarness.ProjectRequest(bodyVi: $"![x](/media/{Guid.CreateVersion7()})"), CancellationToken.None);

        Assert.Equal("external_image", Assert.Single(external.Errors!).Code);
        Assert.Equal("media_not_found", Assert.Single(gone.Errors!).Code);
    }

    [Fact]
    public async Task Library_images_in_the_text_and_the_cover_are_registered_with_their_own_roles()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var inText = await harness.Db.SaveAsync(MediaData.Asset());
        var cover = await harness.Db.SaveAsync(MediaData.Asset());

        var created = await harness.Projects().CreateAsync(
            ContentHarness.ProjectRequest(bodyEn: $"![a](/media/{inText.Id})", cover: cover.Id),
            CancellationToken.None);

        Assert.Equal(WriteStatus.Created, created.Status);
        await using var read = harness.Db.NewContext();
        var rows = await read.MediaUsages.AsNoTracking().OrderBy(usage => usage.Role).ToListAsync();
        Assert.Equal([(MediaUsageRoles.Body, inText.Id), (MediaUsageRoles.Cover, cover.Id)], rows.Select(row => (row.Role, row.MediaId)));
        Assert.Equal(cover.Id, created.Value!.CoverMediaId);
    }

    [Fact]
    public async Task A_cover_that_is_gone_is_a_media_not_found()
    {
        var (harness, project) = await NewProjectAsync();

        var result = await harness.Projects().UpdateAsync(project.Id, project.Version, ContentHarness.ProjectRequest(cover: Guid.CreateVersion7()), CancellationToken.None);

        Assert.Equal(WriteStatus.MediaNotFound, result.Status);
    }

    [Fact]
    public async Task An_image_taken_out_of_the_text_can_be_deleted_from_the_library_again()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var asset = await harness.Db.SaveAsync(MediaData.Asset());
        var created = (await harness.Projects().CreateAsync(ContentHarness.ProjectRequest(bodyVi: $"![a](/media/{asset.Id})"), CancellationToken.None)).Value!;
        await using (var context = harness.Db.NewContext())
        {
            Assert.Equal(MediaDeleteStatus.InUse, (await new MediaRepository(context).DeleteAsync(asset.Id, CancellationToken.None)).Status);
        }

        await harness.Projects().UpdateAsync(created.Id, created.Version, ContentHarness.ProjectRequest(bodyVi: "plain"), CancellationToken.None);

        await using var after = harness.Db.NewContext();
        Assert.Equal(MediaDeleteStatus.Deleted, (await new MediaRepository(after).DeleteAsync(asset.Id, CancellationToken.None)).Status);
    }

    [Fact]
    public async Task A_save_with_the_right_version_raises_it_by_one_and_an_old_version_is_a_conflict_with_the_stored_item()
    {
        var (harness, project) = await NewProjectAsync();

        var saved = await harness.Projects().UpdateAsync(project.Id, 1, ContentHarness.ProjectRequest(titleEn: "Changed"), CancellationToken.None);
        var stale = await harness.Projects().UpdateAsync(project.Id, 1, ContentHarness.ProjectRequest(titleEn: "Lost"), CancellationToken.None);

        Assert.Equal(2, saved.Value!.Version);
        Assert.Equal(WriteStatus.VersionConflict, stale.Status);
        var current = Assert.IsType<ProjectDto>(stale.Current);
        Assert.Equal("Changed", current.Title.En);
        Assert.Equal(2, current.Version);
    }

    [Fact]
    public async Task The_version_is_checked_before_the_trash_state()
    {
        var (harness, project) = await NewProjectAsync();
        await harness.Projects().TrashAsync(project.Id, 1, CancellationToken.None);

        var old = await harness.Projects().UpdateAsync(project.Id, 1, ContentHarness.ProjectRequest(), CancellationToken.None);
        var current = await harness.Projects().UpdateAsync(project.Id, 2, ContentHarness.ProjectRequest(), CancellationToken.None);

        Assert.Equal(WriteStatus.VersionConflict, old.Status);
        Assert.Equal(WriteStatus.ProjectDeleted, current.Status);
    }

    [Fact]
    public async Task A_published_language_cannot_be_saved_empty_and_the_slug_locks_after_publication()
    {
        var (harness, project) = await NewProjectAsync();
        await harness.Projects().PublishAsync(project.Id, 1, ["vi"], CancellationToken.None);

        var emptied = await harness.Projects().UpdateAsync(project.Id, 2, ContentHarness.ProjectRequest(summaryVi: ""), CancellationToken.None);
        var renamed = await harness.Projects().UpdateAsync(project.Id, 2, ContentHarness.ProjectRequest(slug: "other-slug"), CancellationToken.None);

        Assert.Equal(("summary", "missing_field", "vi"), (emptied.Errors![0].Field, emptied.Errors[0].Code, emptied.Errors[0].Lang));
        Assert.Equal(("slug", "slug_locked"), (renamed.Errors![0].Field, renamed.Errors[0].Code));
    }

    [Fact]
    public async Task Publishing_one_language_warns_about_the_other_and_tells_the_site()
    {
        var (harness, project) = await NewProjectAsync();

        var published = await harness.Projects().PublishAsync(project.Id, 1, ["vi"], CancellationToken.None);

        Assert.Equal(["missing_translation:en"], published.Warnings);
        Assert.Equal("published", published.Value!.Item.Publication.Vi);
        Assert.Equal(2, published.Value.Item.Version);
        Assert.Contains("projects", harness.Notifier.Tags);
        Assert.Contains("project:my-project", harness.Notifier.Tags);
        Assert.Contains("sitemap", harness.Notifier.Tags);
    }

    [Fact]
    public async Task Publishing_with_a_gap_lists_every_missing_field_and_publishes_nothing()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var created = (await harness.Projects().CreateAsync(ContentHarness.ProjectRequest(summaryEn: "", bodyEn: ""), CancellationToken.None)).Value!;

        var result = await harness.Projects().PublishAsync(created.Id, 1, ["vi", "en"], CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        Assert.Equal([("summary", "en"), ("body", "en")], result.Errors!.Select(error => (error.Field, error.Lang)));
        Assert.Equal("draft", (await harness.Projects().GetAsync(created.Id, CancellationToken.None))!.Publication.Vi);
    }

    [Fact]
    public async Task Publishing_again_changes_nothing_and_tells_nobody()
    {
        var (harness, project) = await NewProjectAsync();
        await harness.Projects().PublishAsync(project.Id, 1, ["vi"], CancellationToken.None);
        var sent = harness.Notifier.Requests.Count;

        var again = await harness.Projects().PublishAsync(project.Id, 2, ["vi"], CancellationToken.None);

        Assert.Equal(WriteStatus.Ok, again.Status);
        Assert.Equal(2, again.Value!.Item.Version);
        Assert.Equal(sent, harness.Notifier.Requests.Count);
    }

    [Fact]
    public async Task A_language_name_the_site_does_not_have_is_a_validation_error()
    {
        var (harness, project) = await NewProjectAsync();

        var result = await harness.Projects().PublishAsync(project.Id, 1, ["fr"], CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        Assert.Equal("languages", Assert.Single(result.Errors!).Field);
    }

    [Fact]
    public async Task Trash_restore_and_erase_follow_their_states_and_codes()
    {
        var (harness, project) = await NewProjectAsync();
        var activeRestore = await harness.Projects().RestoreAsync(project.Id, 1, CancellationToken.None);
        var activeErase = await harness.Projects().ErasePermanentlyAsync(project.Id, 1, CancellationToken.None);
        var trashed = await harness.Projects().TrashAsync(project.Id, 1, CancellationToken.None);
        var twice = await harness.Projects().TrashAsync(project.Id, 2, CancellationToken.None);
        var publishTrashed = await harness.Projects().PublishAsync(project.Id, 2, ["vi"], CancellationToken.None);
        var restored = await harness.Projects().RestoreAsync(project.Id, 2, CancellationToken.None);
        await harness.Projects().TrashAsync(project.Id, 3, CancellationToken.None);
        var erased = await harness.Projects().ErasePermanentlyAsync(project.Id, 4, CancellationToken.None);

        Assert.Equal(WriteStatus.ProjectNotDeleted, activeRestore.Status);
        Assert.Equal(WriteStatus.ProjectNotDeleted, activeErase.Status);
        Assert.Equal(WriteStatus.Deleted, trashed.Status);
        Assert.Equal(WriteStatus.ProjectDeleted, twice.Status);
        Assert.Equal(WriteStatus.ProjectDeleted, publishTrashed.Status);
        Assert.Equal(3, restored.Value!.Version);
        Assert.Null(restored.Value.DeletedAt);
        Assert.Equal(WriteStatus.Deleted, erased.Status);
        Assert.Null(await harness.Projects().GetAsync(project.Id, CancellationToken.None));
    }

    [Fact]
    public async Task A_trashed_project_keeps_its_publication_state_when_restored()
    {
        var (harness, project) = await NewProjectAsync();
        await harness.Projects().PublishAsync(project.Id, 1, ["en"], CancellationToken.None);
        await harness.Projects().TrashAsync(project.Id, 2, CancellationToken.None);

        var restored = await harness.Projects().RestoreAsync(project.Id, 3, CancellationToken.None);

        Assert.Equal(("draft", "published"), (restored.Value!.Publication.Vi, restored.Value.Publication.En));
    }

    [Fact]
    public async Task A_failed_refresh_does_not_undo_the_save()
    {
        var (harness, project) = await NewProjectAsync();
        harness.Notifier.Fail = true;

        var result = await harness.Projects().UpdateAsync(project.Id, 1, ContentHarness.ProjectRequest(titleEn: "Kept"), CancellationToken.None);

        Assert.Equal(WriteStatus.Ok, result.Status);
        Assert.Equal("Kept", (await harness.Projects().GetAsync(project.Id, CancellationToken.None))!.Title.En);
    }

    [Fact]
    public async Task Two_saves_with_the_same_version_at_once_give_one_success_and_one_conflict()
    {
        var (harness, project) = await NewProjectAsync();

        var results = await Task.WhenAll(
            harness.Projects().UpdateAsync(project.Id, 1, ContentHarness.ProjectRequest(titleEn: "A"), CancellationToken.None),
            harness.Projects().UpdateAsync(project.Id, 1, ContentHarness.ProjectRequest(titleEn: "B"), CancellationToken.None));

        Assert.Equal([WriteStatus.Ok, WriteStatus.VersionConflict], results.Select(result => result.Status).Order());
    }

    [Fact]
    public async Task Setting_the_cover_through_the_library_and_saving_the_form_at_once_neither_hangs_nor_disagree()
    {
        var (harness, project) = await NewProjectAsync();
        var first = await harness.Db.SaveAsync(MediaData.Asset());
        var second = await harness.Db.SaveAsync(MediaData.Asset());

        async Task<CoverStatus> ViaLibraryAsync()
        {
            await using var context = harness.Db.NewContext();
            return (await new ProjectCoverRepository(context).SetCoverAsync(project.Id, first.Id, CancellationToken.None)).Status;
        }

        var form = harness.Projects().UpdateAsync(project.Id, 1, ContentHarness.ProjectRequest(cover: second.Id), CancellationToken.None);
        var library = ViaLibraryAsync();
        await Task.WhenAll(form, library).WaitAsync(TimeSpan.FromSeconds(30));

        await using var read = harness.Db.NewContext();
        var stored = await read.Projects.AsNoTracking().SingleAsync();
        var usage = await read.MediaUsages.AsNoTracking().Where(row => row.Role == MediaUsageRoles.Cover).SingleAsync();
        Assert.Equal(stored.CoverMediaId, usage.MediaId);
    }

    [Fact]
    public async Task The_list_marks_each_language_and_the_trash_is_a_separate_list()
    {
        var (harness, project) = await NewProjectAsync();
        await harness.Projects().PublishAsync(project.Id, 1, ["vi"], CancellationToken.None);
        await harness.Projects().CreateAsync(ContentHarness.ProjectRequest("second"), CancellationToken.None);

        var list = await harness.Projects().ListAsync(false, 1, CancellationToken.None);
        var trash = await harness.Projects().ListAsync(true, 1, CancellationToken.None);

        Assert.Equal(2, list.Total);
        Assert.Equal(("published", "draft"), (list.Items.Single(item => item.Slug == "my-project").Publication.Vi, list.Items.Single(item => item.Slug == "my-project").Publication.En));
        Assert.Empty(trash.Items);
    }

    [Fact]
    public async Task The_list_gives_the_title_in_each_language_next_to_the_one_title_it_always_had()
    {
        var (harness, _) = await NewProjectAsync();

        var item = Assert.Single((await harness.Projects().ListAsync(false, 1, CancellationToken.None)).Items);

        Assert.Equal("Tiêu đề", item.Title);
        Assert.Equal("Tiêu đề", item.TitleVi);
        Assert.Equal("Title", item.TitleEn);
    }
}
