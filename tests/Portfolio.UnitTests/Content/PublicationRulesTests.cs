using Portfolio.Application.Content;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.Content;

[Trait("Unit", "u2-content-api")]
public sealed class PublicationRulesTests
{
    private static readonly DateTimeOffset Now = ContentSamples.Now;

    private static Project Project(PublicationState state, LocalizedText? title = null, LocalizedText? body = null) =>
        Domain.Content.Project.Create(ContentSamples.ProjectDraft("rule-sample") with
        {
            State = state,
            Title = title ?? ContentSamples.Both(),
            Body = body ?? ContentSamples.Both("Nội dung", "Body"),
        });

    private static Project Trashed(Project project)
    {
        project.DeletedAt = Now.AddDays(-1);
        return project;
    }

    [Theory]
    [InlineData("draft", false)]
    [InlineData("published", true)]
    [InlineData("scheduled-past", true)]
    [InlineData("scheduled-now", true)]
    [InlineData("scheduled-future", false)]
    public void Visibility_depends_on_the_status_and_the_clock(string kind, bool expected)
    {
        var state = kind switch
        {
            "draft" => PublicationState.Draft,
            "published" => PublicationState.Published(Now.AddDays(-1)),
            "scheduled-past" => PublicationState.Scheduled(Now.AddMinutes(-1)),
            "scheduled-now" => PublicationState.Scheduled(Now),
            _ => PublicationState.Scheduled(Now.AddMinutes(1)),
        };

        Assert.Equal(expected, Project(state).IsVisible(Now));
    }

    [Fact]
    public void The_clock_is_compared_as_an_absolute_instant_not_as_local_time()
    {
        var project = Project(PublicationState.Scheduled(new DateTimeOffset(2026, 12, 5, 16, 0, 0, TimeSpan.FromHours(7))));

        Assert.True(project.IsVisible(new DateTimeOffset(2026, 12, 5, 9, 0, 0, TimeSpan.Zero)));
        Assert.False(project.IsVisible(new DateTimeOffset(2026, 12, 5, 8, 59, 59, TimeSpan.Zero)));
    }

    [Theory]
    [InlineData("Tiêu đề", "Nội dung", null, null, true)]
    [InlineData(null, null, "Title", "Body", true)]
    [InlineData("Tiêu đề", null, null, "Body", false)]
    [InlineData("Tiêu đề", null, null, null, false)]
    [InlineData(null, "Nội dung", null, null, false)]
    [InlineData("   ", "Nội dung", null, null, false)]
    public void An_item_is_public_only_with_a_language_that_has_a_title_and_a_body(
        string? titleVi,
        string? bodyVi,
        string? titleEn,
        string? bodyEn,
        bool expected)
    {
        var project = Project(
            PublicationState.Published(Now.AddDays(-1)),
            new LocalizedText(titleVi, titleEn),
            new LocalizedText(bodyVi, bodyEn));

        Assert.Equal(expected, project.IsVisible(Now));
        Assert.Equal(titleVi is not null && bodyVi is not null && !string.IsNullOrWhiteSpace(titleVi) && !string.IsNullOrWhiteSpace(bodyVi), project.HasVietnamese);
    }

    [Fact]
    public void The_effective_date_is_the_stored_date_else_the_scheduled_time()
    {
        var scheduled = Project(PublicationState.Scheduled(Now.AddHours(-2)));
        var stored = Project(new PublicationState(PublicationStatus.Scheduled, Now.AddHours(-2), Now.AddDays(-9)));
        var published = Project(PublicationState.Published(Now.AddDays(-4)));

        Assert.Equal(Now.AddHours(-2), scheduled.EffectiveDate());
        Assert.Equal(Now.AddDays(-9), stored.EffectiveDate());
        Assert.Equal(Now.AddDays(-4), published.EffectiveDate());
        Assert.Null(Project(PublicationState.Draft).EffectiveDate());
    }

    [Fact]
    public void A_slug_can_change_until_the_item_has_been_public()
    {
        var draft = Project(PublicationState.Draft);
        var future = Project(PublicationState.Scheduled(Now.AddDays(1)));

        draft.ChangeSlug("new-slug", Now);
        future.ChangeSlug("another-slug", Now);

        Assert.Equal("new-slug", draft.Slug);
        Assert.Equal("another-slug", future.Slug);
    }

    [Theory]
    [InlineData("published")]
    [InlineData("scheduled-due")]
    [InlineData("draft-after-publication")]
    [InlineData("trashed-after-publication")]
    public void A_slug_is_locked_once_the_item_has_been_public(string kind)
    {
        var project = kind switch
        {
            "published" => Project(PublicationState.Published(Now.AddDays(-1))),
            "scheduled-due" => Project(PublicationState.Scheduled(Now.AddHours(-1))),
            "draft-after-publication" => Project(new PublicationState(PublicationStatus.Draft, null, Now.AddDays(-1))),
            _ => Trashed(Project(new PublicationState(PublicationStatus.Draft, null, Now.AddDays(-1)))),
        };

        var error = Assert.Throws<ContentValidationException>(() => project.ChangeSlug("changed", Now));

        Assert.Equal("slug", error.Field);
        Assert.Contains("locked", error.Message, StringComparison.Ordinal);
        Assert.Equal("rule-sample", project.Slug);
    }

    [Fact]
    public void A_scheduled_item_that_went_to_the_trash_before_its_time_never_locked_the_slug()
    {
        var project = Trashed(Project(PublicationState.Scheduled(Now.AddHours(-1))));

        project.ChangeSlug("free-again", Now);

        Assert.Equal("free-again", project.Slug);
    }

    [Fact]
    public void Naming_the_same_slug_is_not_a_change_even_when_it_is_locked()
    {
        var project = Project(PublicationState.Published(Now.AddDays(-1)));

        project.ChangeSlug("rule-sample", Now);

        Assert.Equal("rule-sample", project.Slug);
    }

    [Fact]
    public void A_new_slug_must_still_be_well_formed()
    {
        var draft = Project(PublicationState.Draft);

        Assert.Throws<ContentValidationException>(() => draft.ChangeSlug("Not Valid", Now));
    }

    [Fact]
    public void The_slug_of_a_static_page_never_changes()
    {
        var page = SitePage.Create(new SitePageDraft("privacy", PublicationState.Draft)
        {
            Title = ContentSamples.Both(),
            Body = ContentSamples.Both(),
        });

        var error = Assert.Throws<ContentValidationException>(() => page.ChangeSlug("other", Now));

        Assert.Equal("slug", error.Field);
        Assert.Equal("privacy", page.Slug);
    }

    [Fact]
    public void A_write_fixes_the_publication_date_of_a_due_scheduled_item_once()
    {
        var project = Project(PublicationState.Scheduled(Now.AddHours(-5)));

        project.FixPublicationDate(Now);
        project.FixPublicationDate(Now.AddDays(3));

        Assert.Equal(Now.AddHours(-5), project.PublishedAt);
    }

    [Fact]
    public void Fixing_the_date_changes_nothing_when_there_is_nothing_to_fix()
    {
        var stored = Project(new PublicationState(PublicationStatus.Scheduled, Now.AddHours(-5), Now.AddDays(-9)));
        var future = Project(PublicationState.Scheduled(Now.AddHours(5)));
        var draft = Project(PublicationState.Draft);
        var trashed = Trashed(Project(PublicationState.Scheduled(Now.AddHours(-5))));

        foreach (var project in new[] { stored, future, draft, trashed })
        {
            project.FixPublicationDate(Now);
        }

        Assert.Equal(Now.AddDays(-9), stored.PublishedAt);
        Assert.Null(future.PublishedAt);
        Assert.Null(draft.PublishedAt);
        Assert.Null(trashed.PublishedAt);
    }

    [Fact]
    public void Publishing_keeps_a_date_that_exists_else_uses_the_due_time_else_now()
    {
        var kept = Project(new PublicationState(PublicationStatus.Draft, null, Now.AddDays(-9)));
        var due = Project(PublicationState.Scheduled(Now.AddHours(-5)));
        var early = Project(PublicationState.Scheduled(Now.AddHours(5)));
        var draft = Project(PublicationState.Draft);

        Assert.Equal(Now.AddDays(-9), kept.PublishedAtOnPublish(Now));
        Assert.Equal(Now.AddHours(-5), due.PublishedAtOnPublish(Now));
        Assert.Equal(Now, early.PublishedAtOnPublish(Now));
        Assert.Equal(Now, draft.PublishedAtOnPublish(Now));
    }

    [Theory]
    [InlineData(new string[0], true)]
    [InlineData(new[] { "vi" }, true)]
    [InlineData(new[] { "en" }, true)]
    [InlineData(new[] { "fr" }, false)]
    [InlineData(new[] { "" }, false)]
    [InlineData(new[] { "VI" }, false)]
    [InlineData(new[] { " vi" }, false)]
    [InlineData(new[] { "vi", "en" }, false)]
    [InlineData(new[] { "vi", "vi" }, false)]
    public void The_lang_parameter_accepts_nothing_or_exactly_one_known_language(string[] values, bool expected)
    {
        Assert.Equal(expected, LanguageParameter.IsValid(values));
    }

    [Fact]
    public void A_null_value_of_the_lang_parameter_is_refused()
    {
        Assert.False(LanguageParameter.IsValid([null]));
    }
}
