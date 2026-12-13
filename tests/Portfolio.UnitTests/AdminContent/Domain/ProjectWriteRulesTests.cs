using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.AdminContent.Domain;

/// <summary>Writing, publishing per language, the slug lock and the trash of a project (BR1, BR2, BR3).</summary>
[Trait("Unit", "u6-admin-content")]
public sealed class ProjectWriteRulesTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 13, 8, 0, 0, TimeSpan.Zero);

    internal static ProjectEdit Edit(string slug = "my-project", string? titleVi = "Tiêu đề", string? titleEn = "Title", string? summaryVi = "Tóm tắt", string? summaryEn = "Summary", string? bodyVi = "Nội dung", string? bodyEn = "Body") =>
        new(slug, new LocalizedText(titleVi, titleEn), new LocalizedText(summaryVi, summaryEn), new LocalizedText(bodyVi, bodyEn));

    internal static Project NewProject(ProjectEdit? edit = null)
    {
        var (project, issues) = Project.CreateDraft(edit ?? Edit(), null);
        Assert.Empty(issues);
        return project!;
    }

    [Fact]
    public void A_new_project_is_a_draft_in_both_languages_with_version_one()
    {
        var project = NewProject();

        Assert.Equal(1, project.Version);
        Assert.False(project.Publication.AnyPublished);
        Assert.Equal(PublicationStatus.Draft, project.Status);
        Assert.False(project.IsShownIn(ContentLanguage.Vi));
    }

    [Fact]
    public void A_project_with_one_language_only_can_be_saved()
    {
        var (project, issues) = Project.CreateDraft(Edit(titleEn: null, summaryEn: null, bodyEn: null), null);

        Assert.Empty(issues);
        Assert.NotNull(project);
    }

    [Theory]
    [InlineData(120, true)]
    [InlineData(121, false)]
    public void The_title_limit_is_120_characters_per_language(int length, bool fits)
    {
        var (_, issues) = Project.CreateDraft(Edit(titleVi: new string('a', length)), null);

        Assert.Equal(fits, issues.Count == 0);
        Assert.All(issues, issue => Assert.Equal(new ContentIssue("title", ContentIssue.TooLong, ContentLanguage.Vi), issue));
    }

    [Theory]
    [InlineData(300, true)]
    [InlineData(301, false)]
    public void The_summary_limit_is_300_characters(int length, bool fits)
    {
        var (_, issues) = Project.CreateDraft(Edit(summaryEn: new string('a', length)), null);

        Assert.Equal(fits, issues.Count == 0);
    }

    [Theory]
    [InlineData(100_000, true)]
    [InlineData(100_001, false)]
    public void The_body_limit_is_100000_characters(int length, bool fits)
    {
        var (_, issues) = Project.CreateDraft(Edit(bodyVi: new string('a', length)), null);

        Assert.Equal(fits, issues.Count == 0);
    }

    [Theory]
    [InlineData("")]
    [InlineData("Bad Slug")]
    [InlineData("-lead")]
    public void A_slug_that_is_not_lower_case_words_is_refused(string slug)
    {
        var (project, issues) = Project.CreateDraft(Edit(slug), null);

        Assert.Null(project);
        Assert.Contains(new ContentIssue("slug", ContentIssue.Invalid), issues);
    }

    [Fact]
    public void Editing_changes_the_text_and_raises_the_version_by_one()
    {
        var project = NewProject();

        var issues = project.Edit(Edit("new-slug", titleEn: "Changed"));

        Assert.Empty(issues);
        Assert.Equal(2, project.Version);
        Assert.Equal("new-slug", project.Slug);
        Assert.Equal("Changed", project.Title.En);
    }

    [Fact]
    public void A_refused_edit_changes_nothing()
    {
        var project = NewProject();

        var issues = project.Edit(Edit(titleVi: new string('a', 200)));

        Assert.NotEmpty(issues);
        Assert.Equal(1, project.Version);
        Assert.Equal("Tiêu đề", project.Title.Vi);
    }

    [Fact]
    public void Publishing_a_language_records_its_first_instant_and_writes_the_old_status()
    {
        var project = NewProject();

        var result = project.Publish([ContentLanguage.Vi], Now);

        Assert.True(result.Succeeded);
        Assert.True(result.Changed);
        Assert.True(project.IsShownIn(ContentLanguage.Vi));
        Assert.False(project.IsShownIn(ContentLanguage.En));
        Assert.Equal(Now, project.Publication.ViFirstPublishedAt);
        Assert.Equal(PublicationStatus.Published, project.Status);
        Assert.Equal(Now, project.PublishedAt);
        Assert.Equal(2, project.Version);
    }

    [Fact]
    public void Publishing_again_changes_nothing_not_even_the_version()
    {
        var project = NewProject();
        project.Publish([ContentLanguage.Vi], Now);

        var result = project.Publish([ContentLanguage.Vi], Now.AddHours(1));

        Assert.True(result.Succeeded);
        Assert.False(result.Changed);
        Assert.Equal(2, project.Version);
        Assert.Equal(Now, project.Publication.ViFirstPublishedAt);
    }

    [Fact]
    public void A_language_with_a_gap_is_refused_with_every_missing_field_and_nothing_is_published()
    {
        var project = NewProject(Edit(summaryEn: "  ", bodyEn: null));

        var result = project.Publish([ContentLanguage.Vi, ContentLanguage.En], Now);

        Assert.False(result.Succeeded);
        Assert.Contains(new ContentIssue("summary", ContentIssue.MissingField, ContentLanguage.En), result.Issues);
        Assert.Contains(new ContentIssue("body", ContentIssue.MissingField, ContentLanguage.En), result.Issues);
        Assert.False(project.Publication.AnyPublished);
        Assert.Equal(1, project.Version);
    }

    [Fact]
    public void Unpublishing_keeps_the_text_the_slug_lock_and_the_first_instant()
    {
        var project = NewProject();
        project.Publish([ContentLanguage.Vi, ContentLanguage.En], Now);

        var result = project.Unpublish([ContentLanguage.Vi]);

        Assert.True(result.Changed);
        Assert.False(project.IsShownIn(ContentLanguage.Vi));
        Assert.True(project.IsShownIn(ContentLanguage.En));
        Assert.Equal(Now, project.Publication.ViFirstPublishedAt);
        Assert.True(project.SlugLocked);
        Assert.Equal(PublicationStatus.Published, project.Status);

        project.Unpublish([ContentLanguage.En]);
        Assert.Equal(PublicationStatus.Draft, project.Status);
        Assert.Equal(Now, project.PublishedAt);
    }

    [Fact]
    public void Unpublishing_a_draft_language_changes_nothing()
    {
        var project = NewProject();

        var result = project.Unpublish([ContentLanguage.En]);

        Assert.False(result.Changed);
        Assert.Equal(1, project.Version);
    }

    [Fact]
    public void The_slug_is_locked_after_the_first_publication_even_after_unpublishing()
    {
        var project = NewProject();
        project.Publish([ContentLanguage.En], Now);
        project.Unpublish([ContentLanguage.En]);

        var issues = project.Edit(Edit("other-slug"));

        Assert.Equal([new ContentIssue("slug", ContentIssue.SlugLocked)], issues);
        Assert.Equal("my-project", project.Slug);
    }

    [Fact]
    public void Saving_the_same_slug_after_publication_is_allowed()
    {
        var project = NewProject();
        project.Publish([ContentLanguage.En], Now);

        Assert.Empty(project.Edit(Edit(titleEn: "Retitled")));
    }

    [Fact]
    public void A_published_language_cannot_be_saved_with_a_gap()
    {
        var project = NewProject();
        project.Publish([ContentLanguage.Vi], Now);

        var issues = project.Edit(Edit(summaryVi: ""));

        Assert.Equal([new ContentIssue("summary", ContentIssue.MissingField, ContentLanguage.Vi)], issues);
        Assert.Equal(2, project.Version);
    }

    [Fact]
    public void A_draft_language_may_be_emptied()
    {
        var project = NewProject();
        project.Publish([ContentLanguage.Vi], Now);

        Assert.Empty(project.Edit(Edit(titleEn: null, summaryEn: null, bodyEn: null)));
    }

    [Fact]
    public void Trashing_and_restoring_keep_the_publication_and_raise_the_version()
    {
        var project = NewProject();
        project.Publish([ContentLanguage.En], Now);

        project.MoveToTrash(Now.AddDays(1));
        Assert.Equal(Now.AddDays(1), project.DeletedAt);
        Assert.Equal(3, project.Version);

        project.Restore();
        Assert.Null(project.DeletedAt);
        Assert.True(project.IsShownIn(ContentLanguage.En));
        Assert.Equal(4, project.Version);
    }

    [Fact]
    public void A_project_built_as_published_shows_each_language_that_has_text()
    {
        var project = Project.Create(new ProjectDraft("seeded", PublicationState.Published(Now))
        {
            Title = new LocalizedText("Tiêu đề", null),
            Summary = new LocalizedText("Tóm tắt", null),
            Body = new LocalizedText("Nội dung", null),
        });

        Assert.True(project.IsShownIn(ContentLanguage.Vi));
        Assert.False(project.IsShownIn(ContentLanguage.En));
        Assert.Equal(Now, project.Publication.ViFirstPublishedAt);
    }
}
