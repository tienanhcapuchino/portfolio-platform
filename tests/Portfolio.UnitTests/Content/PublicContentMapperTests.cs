using System.Text.Json;
using Portfolio.Application.Content;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;

namespace Portfolio.UnitTests.Content;

[Trait("Unit", "u2-content-api")]
public sealed class PublicContentMapperTests
{
    private static readonly DateTimeOffset Now = ContentSamples.Now;

    private static Project ViOnlyProject() =>
        Project.Create(ContentSamples.ProjectDraft("vi-only") with
        {
            Title = new LocalizedText("Tiêu đề", "Orphan English title"),
            Summary = new LocalizedText("Tóm tắt", "English summary"),
            Body = new LocalizedText("Nội dung", null),
            ProductionSystem = new ProductionSystemBlock(
                new LocalizedText("Quy mô", "Scale"),
                null,
                new LocalizedText("Đánh đổi", "Trade-offs"),
                null),
            Metrics = [new ProjectMetric(new LocalizedText("Người dùng", "Users"), "1,200", 0)],
            Tags = [new Tag("dotnet", 0)],
            RepositoryUrl = "https://example.com/repo",
        });

    [Fact]
    public void A_missing_language_is_null_in_every_bilingual_field_and_the_other_keeps_its_value()
    {
        var detail = PublicContentMapper.ToDetail(ViOnlyProject());

        Assert.Equal(new Localized("Tiêu đề", null), detail.Title);
        Assert.Equal(new Localized("Tóm tắt", null), detail.Summary);
        Assert.Equal(new Localized("Nội dung", null), detail.Body);
        Assert.Equal(new Localized("Quy mô", null), detail.ProductionSystemBlock.Scale);
        Assert.Equal(new Localized("Đánh đổi", null), detail.ProductionSystemBlock.TradeOffs);
        Assert.Equal(new Localized("Người dùng", null), Assert.Single(detail.Metrics).Label);
        Assert.Equal("1,200", detail.Metrics[0].Value);
        Assert.Equal(["dotnet"], detail.Tags);
        Assert.Equal("https://example.com/repo", detail.RepositoryUrl);
        Assert.Null(detail.DemoUrl);
    }

    [Fact]
    public void An_empty_part_of_the_running_system_block_is_null_never_a_placeholder()
    {
        var detail = PublicContentMapper.ToDetail(ViOnlyProject());

        Assert.Equal(Localized.None, detail.ProductionSystemBlock.Architecture);
        Assert.Equal(Localized.None, detail.ProductionSystemBlock.MeasuredResults);
    }

    [Fact]
    public void An_item_with_both_languages_returns_both()
    {
        var detail = PublicContentMapper.ToDetail(Project.Create(ContentSamples.ProjectDraft("both")));

        Assert.Equal(new Localized("Tiêu đề", "Title"), detail.Title);
        Assert.Equal(new Localized("Nội dung", "Body"), detail.Body);
        Assert.Equal(Now.AddDays(-10), detail.PublishedAt);
        Assert.Null(detail.Cover);
        Assert.Empty(detail.Metrics);
        Assert.Empty(detail.Tags);
    }

    [Fact]
    public void A_scheduled_item_shows_its_scheduled_time_as_the_publication_date()
    {
        var post = Post.Create(ContentSamples.PostDraft("due") with { State = PublicationState.Scheduled(Now.AddHours(-3)) });

        Assert.Equal(Now.AddHours(-3), PublicContentMapper.ToDetail(post).PublishedAt);
    }

    [Fact]
    public void A_list_row_uses_the_flags_of_the_row_not_the_text_it_happens_to_hold()
    {
        var row = new ProjectListRow(
            "slug",
            Now,
            new LocalizedText("Tiêu đề", "Title"),
            new LocalizedText("Tóm tắt", "Summary"),
            [new Tag("b", 1), new Tag("a", 0)],
            [new ProjectMetric(new LocalizedText("Nhãn", "Label"), "1", 0)],
            true,
            Guid.CreateVersion7(),
            true,
            false);

        var summary = PublicContentMapper.ToSummary(row);

        Assert.Equal(new Localized("Tiêu đề", null), summary.Title);
        Assert.Equal(new Localized("Tóm tắt", null), summary.Summary);
        Assert.Equal(new Localized("Nhãn", null), Assert.Single(summary.Metrics).Label);
        Assert.Equal(["a", "b"], summary.Tags);
        Assert.True(summary.Featured);
        // The row carries a cover id: the path comes from the id and the alt is a Localized pair, empty when none was written.
        Assert.NotNull(summary.Cover);
        Assert.Equal(new Localized(string.Empty, string.Empty), summary.Cover.Alt);
    }

    [Fact]
    public void A_post_list_row_follows_the_same_rule()
    {
        var row = new PostListRow(
            "slug",
            Now,
            new LocalizedText("Tiêu đề", "Title"),
            new LocalizedText("Trích", "Excerpt"),
            [],
            null,
            false,
            true);

        var summary = PublicContentMapper.ToSummary(row);

        Assert.Equal(new Localized(null, "Title"), summary.Title);
        Assert.Equal(new Localized(null, "Excerpt"), summary.Excerpt);
    }

    [Fact]
    public void A_page_carries_its_update_time()
    {
        var page = SitePage.Create(new SitePageDraft("privacy", PublicationState.Published(Now.AddDays(-2)))
        {
            Title = ContentSamples.Both("Riêng tư", "Privacy"),
            Body = ContentSamples.Both("Nội dung", "Body"),
        });
        page.UpdatedAt = Now.AddDays(-1);

        var response = PublicContentMapper.ToDetail(page);

        Assert.Equal(Now.AddDays(-2), response.PublishedAt);
        Assert.Equal(Now.AddDays(-1), response.UpdatedAt);
    }

    [Fact]
    public void Without_a_profile_the_page_still_answers_with_empty_lists()
    {
        var response = PublicContentMapper.ToResponse(new ProfileData(null, [], []));

        Assert.Null(response.Profile);
        Assert.Empty(response.Experiences);
        Assert.Empty(response.Skills);
    }

    [Fact]
    public void An_experience_that_hides_its_dates_says_so()
    {
        var profile = Profile.Create(new ProfileDraft(new LocalizedText("A", null)));
        var shown = Experience.Create(ContentSamples.ExperienceDraft());
        var hidden = Experience.Create(ContentSamples.ExperienceDraft() with { HideDates = true });

        var response = PublicContentMapper.ToResponse(new ProfileData(profile, [shown, hidden], []));

        Assert.Equal([false, true], response.Experiences.Select(item => item.HideDates));
    }

    [Fact]
    public void The_profile_returns_each_field_as_stored_with_months_and_kinds_as_text()
    {
        var avatarId = Guid.CreateVersion7();
        var profile = Profile.Create(new ProfileDraft(new LocalizedText("Nguyễn Văn A", null))
        {
            Headline = new LocalizedText(null, "Backend engineer"),
            Links =
            [
                new ProfileLink(ProfileLinkKind.Github, null, "https://github.com/example", 1),
                new ProfileLink(ProfileLinkKind.Email, "Email", "mailto:a@example.com", 0),
            ],
            AvatarMediaId = avatarId,
        });
        var experience = Experience.Create(ContentSamples.ExperienceDraft() with
        {
            EndMonth = new DateOnly(2022, 6, 15),
            Achievements = [new LocalizedText("Thành tích", null)],
        });
        var skill = Skill.Create(new SkillDraft(ContentSamples.Both("Ngôn ngữ", "Language"), ContentSamples.Both("Nhóm", "Group"), 0));

        var response = PublicContentMapper.ToResponse(new ProfileData(profile, [experience], [skill]));

        Assert.Equal(new Localized("Nguyễn Văn A", null), response.Profile!.FullName);
        Assert.Equal(new Localized(null, "Backend engineer"), response.Profile.Headline);
        Assert.Equal(["email", "github"], response.Profile.Links.Select(link => link.Kind));
        // The avatar chosen in the admin reaches the public answer; its alt text is the name, in each language that has one.
        Assert.Equal(new ImageResponse(MediaAsset.PublicPathOf(avatarId), new Localized("Nguyễn Văn A", string.Empty)), response.Profile.Avatar);
        var shown = Assert.Single(response.Experiences);
        Assert.Equal("work", shown.Kind);
        Assert.Equal("2020-03", shown.StartMonth);
        Assert.Equal("2022-06", shown.EndMonth);
        Assert.Equal(new Localized("Thành tích", null), Assert.Single(shown.Achievements));
        Assert.Equal(new Localized("Ngôn ngữ", "Language"), Assert.Single(response.Skills).Name);
    }

    [Fact]
    public void A_current_job_has_no_end_month()
    {
        var experience = Experience.Create(ContentSamples.ExperienceDraft());

        var shown = Assert.Single(PublicContentMapper.ToResponse(new ProfileData(null, [experience], [])).Experiences);

        Assert.Null(shown.EndMonth);
    }

    [Fact]
    public void A_project_detail_has_exactly_the_documented_keys_and_none_of_the_administrative_ones()
    {
        var json = JsonSerializer.Serialize(PublicContentMapper.ToDetail(ViOnlyProject()), JsonSerializerOptions.Web);
        using var document = JsonDocument.Parse(json);

        var keys = document.RootElement.EnumerateObject().Select(property => property.Name).Order().ToArray();

        Assert.Equal(
            new[]
            {
                "availableLanguages", "body", "cover", "demoUrl", "featured", "flow", "metrics", "period", "place", "productionSystemBlock",
                "publishedAt", "repositoryUrl", "showcase", "slug", "summary", "tags", "title",
            }.Order(),
            keys);
        Assert.Equal(JsonValueKind.Null, document.RootElement.GetProperty("cover").ValueKind);
        Assert.Equal(JsonValueKind.Null, document.RootElement.GetProperty("demoUrl").ValueKind);
        Assert.Equal(JsonValueKind.Null, document.RootElement.GetProperty("title").GetProperty("en").ValueKind);
        Assert.Equal(
            ["architecture", "measuredResults", "scale", "tradeOffs"],
            document.RootElement.GetProperty("productionSystemBlock").EnumerateObject().Select(p => p.Name).Order());
    }

    [Fact]
    public void The_other_bodies_have_exactly_the_documented_keys()
    {
        static string[] KeysOf(object value)
        {
            using var document = JsonDocument.Parse(JsonSerializer.Serialize(value, JsonSerializerOptions.Web));
            return document.RootElement.EnumerateObject().Select(property => property.Name).Order().ToArray();
        }

        var post = Post.Create(ContentSamples.PostDraft("p"));
        var page = SitePage.Create(new SitePageDraft("privacy", PublicationState.Published(Now))
        {
            Title = ContentSamples.Both(),
            Body = ContentSamples.Both(),
        });
        var profile = PublicContentMapper.ToResponse(new ProfileData(Profile.Create(ContentSamples.ProfileDraft()), [], []));

        Assert.Equal(["body", "cover", "excerpt", "publishedAt", "slug", "tags", "title"], KeysOf(PublicContentMapper.ToDetail(post)));
        Assert.Equal(["cover", "excerpt", "publishedAt", "slug", "tags", "title"], KeysOf(PublicContentMapper.ToSummary(new PostListRow("p", Now, post.Title, post.Excerpt, [], null, true, true))));
        Assert.Equal(["availableLanguages", "body", "publishedAt", "slug", "title", "updatedAt"], KeysOf(PublicContentMapper.ToDetail(page)));
        Assert.Equal(["experiences", "profile", "skills"], KeysOf(profile));
        Assert.Equal(["avatar", "fullName", "headline", "hobbies", "links", "showcase", "statement", "summary"], KeysOf(profile.Profile!));
    }
}
