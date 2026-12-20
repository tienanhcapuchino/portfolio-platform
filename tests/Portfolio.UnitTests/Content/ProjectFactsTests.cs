using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.Content;

/// <summary>
/// The facts of a case study (featured, links, figures, topics, running-system block) are saved by the same edit as its
/// text: a fact that the edit leaves out stays as stored, an empty one clears it, and a bad one changes nothing.
/// </summary>
[Trait("Unit", "hotfix-portfolio-review")]
public sealed class ProjectFactsTests
{
    private static ProjectEdit TextOnly(string slug = "sample-project") =>
        new(slug, ContentSamples.Both(), ContentSamples.Both("Tóm tắt", "Summary"), ContentSamples.Both("Nội dung", "Body"));

    private static Project WithFacts() =>
        Project.Create(ContentSamples.ProjectDraft() with
        {
            Featured = true,
            RepositoryUrl = "https://github.com/example/repo",
            DemoUrl = "https://demo.example.com",
            Tags = [new Tag("dotnet", 0)],
            Metrics = [new ProjectMetric(ContentSamples.Both("Người dùng", "Users"), "3,000+", 0)],
        });

    [Fact]
    public void An_edit_that_carries_no_facts_leaves_them_as_stored()
    {
        var project = WithFacts();

        var issues = project.Edit(TextOnly());

        Assert.Empty(issues);
        Assert.True(project.Featured);
        Assert.Equal("https://github.com/example/repo", project.RepositoryUrl);
        Assert.Equal("https://demo.example.com", project.DemoUrl);
        Assert.Equal(["dotnet"], project.Tags.Select(tag => tag.Name));
        Assert.Equal("3,000+", Assert.Single(project.Metrics).Value);
    }

    [Fact]
    public void An_edit_replaces_the_facts_it_carries()
    {
        var project = WithFacts();

        var issues = project.Edit(TextOnly() with
        {
            Featured = false,
            RepositoryUrl = "https://github.com/example/other",
            Tags = [new Tag("redis", 0), new Tag("dotnet", 1)],
            Metrics =
            [
                new ProjectMetric(ContentSamples.Both("Khách hàng", "Tenants"), "10+", 0),
                new ProjectMetric(ContentSamples.Both("Quốc gia", "Countries"), "6", 1),
            ],
            ProductionSystem = new ProductionSystemBlock(ContentSamples.Both("Quy mô", "Scale"), null, null, null),
        });

        Assert.Empty(issues);
        Assert.False(project.Featured);
        Assert.Equal("https://github.com/example/other", project.RepositoryUrl);
        Assert.Equal("https://demo.example.com", project.DemoUrl);
        Assert.Equal(["redis", "dotnet"], project.Tags.Select(tag => tag.Name));
        Assert.Equal(["10+", "6"], project.Metrics.Select(metric => metric.Value));
        Assert.Equal("Scale", project.ProductionSystem.Scale.En);
    }

    [Fact]
    public void An_empty_link_or_list_clears_what_was_stored()
    {
        var project = WithFacts();

        var issues = project.Edit(TextOnly() with { DemoUrl = string.Empty, Tags = [], Metrics = [] });

        Assert.Empty(issues);
        Assert.Null(project.DemoUrl);
        Assert.Empty(project.Tags);
        Assert.Empty(project.Metrics);
        Assert.Equal("https://github.com/example/repo", project.RepositoryUrl);
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("ftp://example.com/file")]
    [InlineData("not a link")]
    public void A_link_that_is_not_a_web_address_is_refused_and_nothing_changes(string link)
    {
        var project = WithFacts();
        var version = project.Version;

        var issues = project.Edit(TextOnly() with { Featured = false, RepositoryUrl = link });

        Assert.Contains(issues, issue => issue.Field == "repositoryUrl" && issue.Code == ContentIssue.Invalid);
        Assert.True(project.Featured);
        Assert.Equal("https://github.com/example/repo", project.RepositoryUrl);
        Assert.Equal(version, project.Version);
    }

    [Fact]
    public void Two_figures_in_the_same_place_are_refused()
    {
        var project = WithFacts();

        var issues = project.Edit(TextOnly() with
        {
            Metrics =
            [
                new ProjectMetric(ContentSamples.Both("A", "A"), "1", 0),
                new ProjectMetric(ContentSamples.Both("B", "B"), "2", 0),
            ],
        });

        Assert.Contains(issues, issue => issue.Field == "metrics");
        Assert.Equal("3,000+", Assert.Single(project.Metrics).Value);
    }

    [Fact]
    public void A_new_draft_stores_an_empty_link_as_none_like_an_edit_does()
    {
        var (project, issues) = Project.CreateDraft(
            TextOnly("new-project") with { RepositoryUrl = "", DemoUrl = "  " },
            coverMediaId: null);

        Assert.Empty(issues);
        Assert.NotNull(project);
        Assert.Null(project.RepositoryUrl);
        Assert.Null(project.DemoUrl);
    }

    [Fact]
    public void Validate_names_the_problems_of_the_text_and_of_the_facts_together_and_changes_nothing()
    {
        var project = WithFacts();

        var issues = project.Validate(TextOnly("Not A Slug!") with { DemoUrl = "javascript:alert(1)" });

        Assert.Contains(issues, issue => issue.Field == "slug");
        Assert.Contains(issues, issue => issue.Field == "demoUrl");
        Assert.Equal("https://demo.example.com", project.DemoUrl);
    }

    [Fact]
    public void A_new_draft_takes_the_facts_of_its_edit()
    {
        var (project, issues) = Project.CreateDraft(
            TextOnly("new-project") with
            {
                Featured = true,
                DemoUrl = "https://demo.example.com",
                Tags = [new Tag("dotnet", 0)],
            },
            coverMediaId: null);

        Assert.Empty(issues);
        Assert.NotNull(project);
        Assert.True(project.Featured);
        Assert.Equal("https://demo.example.com", project.DemoUrl);
        Assert.Equal("dotnet", Assert.Single(project.Tags).Name);
    }
}
