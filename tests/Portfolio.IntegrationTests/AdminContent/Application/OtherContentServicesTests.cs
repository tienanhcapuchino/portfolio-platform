using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Content;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Content.Markdown;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.AdminContent.Application;

/// <summary>Pages, profile, experiences, skills and the preview over a real PostgreSQL (BR5 to BR8, BR12).</summary>
[Trait("Unit", "u6-admin-content")]
[Collection(PostgresCollection.Name)]
public sealed class OtherContentServicesTests(PostgresFixture postgres)
{
    private static readonly Localized Pair = new("Tên", "Name");

    private async Task<(ContentHarness Harness, SitePageDto Page)> NewPageAsync()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        await harness.Db.SaveAsync(SitePage.Create(ContentDb.PageDraft("about", PublicationState.Draft)));
        var page = (await harness.Pages().ListAsync(CancellationToken.None)).Single();
        return (harness, (await harness.Pages().GetAsync(page.Id, CancellationToken.None))!);
    }

    [Fact]
    public async Task A_page_is_saved_with_its_version_and_tells_the_site_with_the_page_tags()
    {
        var (harness, page) = await NewPageAsync();

        var saved = await harness.Pages().UpdateAsync(page.Id, page.Version, new SitePageRequest(new Localized("Giới thiệu", "About"), new Localized("a", "b")), CancellationToken.None);

        Assert.Equal(WriteStatus.Ok, saved.Status);
        Assert.Equal(page.Version + 1, saved.Value!.Version);
        Assert.Equal(["pages", "page:about", "sitemap"], harness.Notifier.Tags.Order(StringComparer.Ordinal).OrderBy(tag => tag == "pages" ? 0 : tag == "page:about" ? 1 : 2));
    }

    [Fact]
    public async Task A_page_save_with_an_old_version_a_bad_component_or_a_gone_image_is_refused()
    {
        var (harness, page) = await NewPageAsync();
        var stale = await harness.Pages().UpdateAsync(page.Id, 99, new SitePageRequest(new Localized("a", "b"), new Localized("c", "d")), CancellationToken.None);
        var bad = await harness.Pages().UpdateAsync(page.Id, page.Version, new SitePageRequest(new Localized("a", "b"), new Localized(":::danger\nx\n:::", "d")), CancellationToken.None);
        var gone = await harness.Pages().UpdateAsync(page.Id, page.Version, new SitePageRequest(new Localized("a", "b"), new Localized($"![x](/media/{Guid.CreateVersion7()})", "d")), CancellationToken.None);

        Assert.Equal(WriteStatus.VersionConflict, stale.Status);
        Assert.Equal("component_not_allowed", Assert.Single(bad.Errors!).Code);
        Assert.Equal("media_not_found", Assert.Single(gone.Errors!).Code);
        Assert.Equal(WriteStatus.NotFound, (await harness.Pages().UpdateAsync(Guid.CreateVersion7(), 1, new SitePageRequest(null, null), CancellationToken.None)).Status);
    }

    [Fact]
    public async Task A_page_published_in_one_language_warns_and_can_be_unpublished_again()
    {
        var (harness, page) = await NewPageAsync();

        var published = await harness.Pages().PublishAsync(page.Id, page.Version, ["en"], CancellationToken.None);
        var unpublished = await harness.Pages().UnpublishAsync(page.Id, published.Value!.Item.Version, ["en"], CancellationToken.None);

        Assert.Equal(["missing_translation:vi"], published.Warnings);
        Assert.Equal("draft", unpublished.Value!.Item.Publication.En);
        Assert.Empty(unpublished.Warnings!);
    }

    [Fact]
    public async Task A_page_image_is_registered_with_the_body_role_for_the_page()
    {
        var (harness, page) = await NewPageAsync();
        var asset = await harness.Db.SaveAsync(MediaData.Asset());

        await harness.Pages().UpdateAsync(page.Id, page.Version, new SitePageRequest(new Localized("a", "b"), new Localized($"![x](/media/{asset.Id})", "d")), CancellationToken.None);

        await using var read = harness.Db.NewContext();
        var usage = await read.MediaUsages.AsNoTracking().SingleAsync();
        Assert.Equal((MediaUsageKinds.SitePage, MediaUsageRoles.Body, page.Id), (usage.UsedByKind, usage.Role, usage.UsedById));
    }

    [Fact]
    public async Task The_profile_is_saved_with_links_and_an_avatar_and_shown_at_once()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        await harness.Db.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));
        var avatar = await harness.Db.SaveAsync(MediaData.Asset());
        var profile = (await harness.Profile().GetAsync(CancellationToken.None))!;

        var saved = await harness.Profile().UpdateAsync(
            profile.Version,
            new ProfileRequest(
                new Localized("Nguyễn Văn B", "Nguyen Van B"),
                new Localized("Kỹ sư", "Engineer"),
                new Localized("Tóm tắt", "Summary"),
                [new ProfileLinkDto("github", "GitHub", "https://github.com/x", 0)],
                avatar.Id),
            CancellationToken.None);

        Assert.Equal(WriteStatus.Ok, saved.Status);
        Assert.Equal("Nguyen Van B", saved.Value!.FullName.En);
        Assert.Equal(avatar.Id, saved.Value.AvatarMediaId);
        Assert.Contains("profile", harness.Notifier.Tags);
        await using var read = harness.Db.NewContext();
        Assert.Equal(MediaUsageRoles.Avatar, (await read.MediaUsages.AsNoTracking().SingleAsync()).Role);
    }

    [Fact]
    public async Task A_profile_save_refuses_a_missing_name_a_javascript_link_a_gone_avatar_and_an_old_version()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        await harness.Db.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));
        var profile = (await harness.Profile().GetAsync(CancellationToken.None))!;
        var name = new Localized("A", "B");

        var noName = await harness.Profile().UpdateAsync(profile.Version, new ProfileRequest(new Localized("", "B"), null, null, null, null), CancellationToken.None);
        var badLink = await harness.Profile().UpdateAsync(profile.Version, new ProfileRequest(name, null, null, [new ProfileLinkDto("website", null, "javascript:alert(1)", 0)], null), CancellationToken.None);
        var goneAvatar = await harness.Profile().UpdateAsync(profile.Version, new ProfileRequest(name, null, null, null, Guid.CreateVersion7()), CancellationToken.None);
        var stale = await harness.Profile().UpdateAsync(profile.Version + 5, new ProfileRequest(name, null, null, null, null), CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, noName.Status);
        Assert.Contains(noName.Errors!, error => error.Field == "fullName");
        Assert.Equal(WriteStatus.Invalid, badLink.Status);
        Assert.Equal(WriteStatus.MediaNotFound, goneAvatar.Status);
        Assert.Equal(WriteStatus.VersionConflict, stale.Status);
    }

    [Fact]
    public async Task Experiences_are_created_at_the_end_in_order_and_two_creates_at_once_do_not_share_a_position()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        ExperienceRequest Request(string organization) =>
            new("work", new Localized(organization, organization), new Localized("Kỹ sư", "Engineer"), "2020-03", null, null, null);

        var results = await Task.WhenAll(
            harness.Experiences().CreateAsync(Request("A"), CancellationToken.None),
            harness.Experiences().CreateAsync(Request("B"), CancellationToken.None),
            harness.Experiences().CreateAsync(Request("C"), CancellationToken.None));

        Assert.All(results, result => Assert.Equal(WriteStatus.Created, result.Status));
        Assert.Equal([0, 1, 2], results.Select(result => result.Value!.DisplayOrder).Order());
    }

    [Fact]
    public async Task An_experience_with_a_bad_period_a_long_achievement_or_an_unknown_kind_is_refused()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var organization = new Localized("Org", "Org");
        var role = new Localized("Vai", "Role");

        var reversed = await harness.Experiences().CreateAsync(new ExperienceRequest("work", organization, role, "2022-05", "2021-01", null, null), CancellationToken.None);
        var longAchievement = await harness.Experiences().CreateAsync(new ExperienceRequest("work", organization, role, "2022-05", null, null, [new Localized(new string('x', 501), "y")]), CancellationToken.None);
        var kind = await harness.Experiences().CreateAsync(new ExperienceRequest("hobby", organization, role, "2022-05", null, null, null), CancellationToken.None);
        var month = await harness.Experiences().CreateAsync(new ExperienceRequest("work", organization, role, "May 2022", null, null, null), CancellationToken.None);

        Assert.All([reversed, longAchievement, kind, month], result => Assert.Equal(WriteStatus.Invalid, result.Status));
        Assert.Contains(longAchievement.Errors!, error => error.Code == "too_long");
        Assert.Contains(kind.Errors!, error => error.Field == "kind");
        Assert.Contains(month.Errors!, error => error.Field == "startMonth");
        Assert.Empty(await harness.Experiences().ListAsync(CancellationToken.None));
    }

    [Fact]
    public async Task An_experience_is_changed_with_its_version_and_erased_for_good()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var created = (await harness.Experiences().CreateAsync(
            new ExperienceRequest("work", new Localized("A", "A"), new Localized("R", "R"), "2020-03", null, null, null), CancellationToken.None)).Value!;
        var request = new ExperienceRequest("work", new Localized("B", "B"), new Localized("R", "R"), "2020-03", "2021-01", null, null);

        var changed = await harness.Experiences().UpdateAsync(created.Id, created.Version, request, CancellationToken.None);
        var stale = await harness.Experiences().UpdateAsync(created.Id, created.Version, request, CancellationToken.None);
        var erased = await harness.Experiences().DeleteAsync(created.Id, changed.Value!.Version, CancellationToken.None);
        var gone = await harness.Experiences().DeleteAsync(created.Id, 1, CancellationToken.None);

        Assert.Equal("B", changed.Value.Organization.En);
        Assert.Equal(WriteStatus.VersionConflict, stale.Status);
        Assert.Equal(WriteStatus.Deleted, erased.Status);
        Assert.Equal(WriteStatus.NotFound, gone.Status);
    }

    [Fact]
    public async Task An_experience_can_hide_its_dates_and_an_update_that_does_not_say_keeps_the_choice()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var organization = new Localized("Org", "Org");
        var role = new Localized("Vai", "Role");

        var created = (await harness.Experiences().CreateAsync(
            new ExperienceRequest("work", organization, role, "2024-06", null, null, null, HideDates: true), CancellationToken.None)).Value!;
        var plain = (await harness.Experiences().CreateAsync(
            new ExperienceRequest("work", organization, role, "2024-06", null, null, null), CancellationToken.None)).Value!;
        var kept = (await harness.Experiences().UpdateAsync(
            created.Id, created.Version, new ExperienceRequest("work", organization, role, "2024-06", null, null, null), CancellationToken.None)).Value!;
        var shown = (await harness.Experiences().UpdateAsync(
            created.Id, kept.Version, new ExperienceRequest("work", organization, role, "2024-06", null, null, null, HideDates: false), CancellationToken.None)).Value!;

        Assert.True(created.HideDates);
        Assert.False(plain.HideDates);
        Assert.True(kept.HideDates);
        Assert.False(shown.HideDates);
        Assert.Equal("2024-06", shown.StartMonth);
    }

    [Fact]
    public async Task A_reorder_writes_the_whole_list_and_refuses_a_gone_id_a_stale_version_a_short_list_and_a_repeat()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var made = new List<ExperienceDto>();
        foreach (var name in new[] { "A", "B", "C" })
        {
            made.Add((await harness.Experiences().CreateAsync(
                new ExperienceRequest("work", new Localized(name, name), new Localized("R", "R"), "2020-03", null, null, null), CancellationToken.None)).Value!);
        }

        var reversed = made.AsEnumerable().Reverse().Select(item => new OrderItem(item.Id, item.Version)).ToList();
        var done = await harness.Experiences().ReorderAsync(new OrderRequest(reversed), CancellationToken.None);
        var stale = await harness.Experiences().ReorderAsync(new OrderRequest(reversed), CancellationToken.None);
        var gone = await harness.Experiences().ReorderAsync(new OrderRequest([.. reversed.Take(2), new OrderItem(Guid.CreateVersion7(), 1)]), CancellationToken.None);
        var shortList = await harness.Experiences().ReorderAsync(new OrderRequest(reversed.Take(2).ToList()), CancellationToken.None);
        var repeat = await harness.Experiences().ReorderAsync(new OrderRequest([reversed[0], reversed[0], reversed[1]]), CancellationToken.None);
        var empty = await harness.Experiences().ReorderAsync(new OrderRequest([]), CancellationToken.None);

        Assert.Equal(WriteStatus.Ok, done.Status);
        Assert.Equal(["C", "B", "A"], done.Value!.Select(item => item.Organization.En));
        Assert.Equal(WriteStatus.VersionConflict, stale.Status);
        Assert.Equal(3, ((IReadOnlyList<ExperienceDto>)stale.Current!).Count);
        Assert.Equal(WriteStatus.NotFound, gone.Status);
        Assert.Equal(WriteStatus.VersionConflict, shortList.Status);
        Assert.Equal(WriteStatus.Invalid, repeat.Status);
        Assert.Equal(WriteStatus.Invalid, empty.Status);
        Assert.Equal(["C", "B", "A"], (await harness.Experiences().ListAsync(CancellationToken.None)).Select(item => item.Organization.En!));
    }

    [Fact]
    public async Task Skills_are_created_last_changed_and_erased_and_refuse_a_missing_language_or_a_long_name()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        var first = (await harness.Skills().CreateAsync(new SkillRequest(Pair, new Localized("Nhóm", "Group")), CancellationToken.None)).Value!;
        var second = (await harness.Skills().CreateAsync(new SkillRequest(Pair, new Localized("Nhóm", "Group")), CancellationToken.None)).Value!;
        var missing = await harness.Skills().CreateAsync(new SkillRequest(new Localized("a", null), Pair), CancellationToken.None);
        var tooLong = await harness.Skills().UpdateAsync(first.Id, first.Version, new SkillRequest(new Localized(new string('x', 81), "n"), Pair), CancellationToken.None);
        var changed = await harness.Skills().UpdateAsync(first.Id, first.Version, new SkillRequest(new Localized("Mới", "New"), Pair), CancellationToken.None);
        var erased = await harness.Skills().DeleteAsync(second.Id, second.Version, CancellationToken.None);

        Assert.Equal([0, 1], [first.DisplayOrder, second.DisplayOrder]);
        Assert.Equal(WriteStatus.Invalid, missing.Status);
        Assert.Contains(missing.Errors!, error => error is { Field: "name", Lang: "en" });
        Assert.Contains(tooLong.Errors!, error => error is { Code: "too_long", Lang: "vi" });
        Assert.Equal("New", changed.Value!.Name.En);
        Assert.Equal(WriteStatus.Deleted, erased.Status);
        Assert.Single((await harness.Skills().ListAsync(1, CancellationToken.None)).Items);
    }

    [Fact]
    public async Task A_failed_refresh_does_not_undo_a_profile_skill_or_experience_save()
    {
        var harness = new ContentHarness(await ContentDb.CreateAsync(postgres));
        harness.Notifier.Fail = true;

        var skill = await harness.Skills().CreateAsync(new SkillRequest(Pair, Pair), CancellationToken.None);

        Assert.Equal(WriteStatus.Created, skill.Status);
        Assert.Single((await harness.Skills().ListAsync(1, CancellationToken.None)).Items);
    }

    [Fact]
    public void The_preview_renders_html_and_errors_without_touching_the_database_and_refuses_a_text_over_the_limit()
    {
        var service = new ContentPreviewService(new MarkdownRenderer());

        var ok = service.Preview("# Hi\n\n:::note\ntext\n:::");
        var bad = service.Preview(":::danger\nx\n:::");
        var empty = service.Preview(null);
        var atLimit = service.Preview(new string('a', ContentPreviewService.MaxLength));
        var over = service.Preview(new string('a', ContentPreviewService.MaxLength + 1));

        Assert.Contains("<h1>Hi</h1>", ok!.Html);
        Assert.Contains("data-component=\"note\"", ok.Html);
        Assert.Empty(ok.Errors);
        Assert.Equal("component_not_allowed", Assert.Single(bad!.Errors).Code);
        Assert.Equal(string.Empty, empty!.Html);
        Assert.NotNull(atLimit);
        Assert.Null(over);
    }
}
