using Portfolio.Application.Cv;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>The projects of a CV: which ones, what of them, and that they change the fingerprint.</summary>
public sealed class CvProjectsTests
{
    /// <summary>A case of the home page: only those show their points and their link.</summary>
    private static CvSourceProject Case(LocalizedText? body = null) => CvSamples.Project(body: body) with { HomeCaseOrder = 1 };

    [Fact]
    public void A_project_becomes_a_title_a_summary_bullets_tags_and_a_link()
    {
        var data = CvSamples.Data(CvSamples.Source(CvSamples.Profile(), projects: [Case()]));

        var project = Assert.Single(data.ProjectList);
        Assert.Equal("Project", project.Title);
        Assert.Equal("Project summary", project.Summary);
        Assert.Equal(["First task", "Second task"], project.Highlights);
        Assert.Equal(["C#"], project.Tags);
        Assert.Equal("https://example.com/demo", project.Url);
    }

    [Fact]
    public void A_body_without_a_list_gives_no_highlight_so_no_paragraph_is_printed_twice()
    {
        var body = new LocalizedText("## Bài toán\n\nMột đoạn văn.", "## Problem\n\nProject summary\n\nA paragraph.");
        var data = CvSamples.Data(CvSamples.Source(CvSamples.Profile(), projects: [Case(body)]));

        Assert.Empty(Assert.Single(data.ProjectList).Highlights);
    }

    [Fact]
    public void A_highlight_that_repeats_the_summary_is_left_out()
    {
        var body = new LocalizedText("- Việc", "- **Project summary**\n- Second task");
        var data = CvSamples.Data(CvSamples.Source(CvSamples.Profile(), projects: [Case(body)]));

        Assert.Equal(["Second task"], Assert.Single(data.ProjectList).Highlights);
    }

    [Fact]
    public void A_project_without_a_title_or_body_in_the_language_is_left_out()
    {
        var source = CvSamples.Source(
            CvSamples.Profile(),
            projects:
            [
                CvSamples.Project(title: new LocalizedText("Chỉ tiếng Việt", null)),
                CvSamples.Project(body: new LocalizedText("- Việc", null)),
            ]);

        Assert.Empty(CvSamples.Data(source, CvLanguage.En).ProjectList);
        Assert.Equal(2, CvSamples.Data(source, CvLanguage.Vi).ProjectList.Count);
    }

    [Fact]
    public void A_project_hidden_in_a_language_is_left_out_and_takes_no_case_place_there()
    {
        var source = CvSamples.Source(
            CvSamples.Profile(),
            projects:
            [
                CvSamples.Project(title: new LocalizedText("Ẩn EN", "Hidden EN")) with { HomeCaseOrder = 1, ShownEn = false },
                CvSamples.Project(title: new LocalizedText("Ẩn VI", "Hidden VI")) with { ShownVi = false },
                Case() with { HomeCaseOrder = 2 },
                Case() with { HomeCaseOrder = 3 },
                Case() with { HomeCaseOrder = 4 },
            ]);

        var en = CvSamples.Data(source, CvLanguage.En).ProjectList;
        var vi = CvSamples.Data(source, CvLanguage.Vi).ProjectList;

        Assert.DoesNotContain(en, item => item.Title == "Hidden EN");
        Assert.DoesNotContain(vi, item => item.Title == "Ẩn VI");
        Assert.All(en.Take(3), item => Assert.NotNull(item.Url));
        Assert.Contains(vi, item => item.Title == "Ẩn EN");
    }

    [Fact]
    public void A_source_without_projects_gives_a_cv_without_projects()
    {
        Assert.Empty(CvSamples.Data().ProjectList);
        Assert.Empty(new CvSource(null, [], []).PublicProjects);
    }

    [Fact]
    public void Adding_or_changing_a_project_changes_the_fingerprint()
    {
        var without = CvContentFingerprint.Compute(CvSamples.Data());
        var with = CvContentFingerprint.Compute(
            CvSamples.Data(CvSamples.Source(CvSamples.Profile(), projects: [Case()])));
        var edited = CvContentFingerprint.Compute(
            CvSamples.Data(CvSamples.Source(
                CvSamples.Profile(),
                projects: [Case(new LocalizedText("- Khác", "- Other"))])));

        Assert.NotEqual(without, with);
        Assert.NotEqual(with, edited);
    }

    [Theory]
    [InlineData("## Heading\n\n- one\n* **two**\n+ [three](https://x.io)", "one|two|three")]
    [InlineData("## Heading\n\nA paragraph.\n\nAnother `one`.", "")]
    [InlineData("", "")]
    public void Markdown_is_turned_into_plain_bullets(string markdown, string expected)
    {
        Assert.Equal(expected, string.Join('|', CvMarkdown.Bullets(markdown)));
    }
}
