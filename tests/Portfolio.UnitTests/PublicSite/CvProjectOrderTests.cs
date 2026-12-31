using Portfolio.Application.Cv;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>Lot 18: the projects of the PDF are in the order of the site, with a line of facts and a limit on each.</summary>
public sealed class CvProjectOrderTests
{
    private static CvSourceProject Named(string title, DateOnly? start = null, int? homeCaseOrder = null) =>
        CvSamples.Project(new LocalizedText(title, title)) with { StartMonth = start, HomeCaseOrder = homeCaseOrder };

    private static IReadOnlyList<CvProject> Build(CvLanguage language, params CvSourceProject[] projects) =>
        CvSamples.Data(CvSamples.Source(CvSamples.Profile(), projects: projects), language).ProjectList;

    [Fact]
    public void The_cases_of_the_home_page_come_first_then_the_newest_work_and_one_without_a_period_last()
    {
        var projects = Build(
            CvLanguage.En,
            Named("no period"),
            Named("2023", new DateOnly(2023, 1, 1)),
            Named("second case", new DateOnly(2020, 1, 1), 2),
            Named("2025 published later", new DateOnly(2025, 1, 1)),
            Named("first case", null, 1),
            Named("2025 published earlier", new DateOnly(2025, 1, 1)),
            Named("third case", new DateOnly(2021, 1, 1), 3));

        Assert.Equal(
            ["first case", "second case", "third case", "2025 published later", "2025 published earlier", "2023", "no period"],
            projects.Select(item => item.Title));
    }

    [Theory]
    [InlineData(CvLanguage.En, "Client · 05/2024 – Present · Team size: 2")]
    [InlineData(CvLanguage.Vi, "Khách hàng · 05/2024 – Hiện tại · Quy mô nhóm: 2")]
    public void The_line_of_facts_is_written_in_the_language_of_the_cv(CvLanguage language, string expected)
    {
        var project = CvSamples.Project() with
        {
            Place = new LocalizedText("Khách hàng", "Client"),
            StartMonth = new DateOnly(2024, 5, 1),
            Metrics = [new ProjectMetric(new LocalizedText("Quy mô nhóm", "Team size"), "2", 0)],
        };

        Assert.Equal(expected, Assert.Single(Build(language, project)).Facts);
    }

    [Fact]
    public void A_part_that_is_not_known_is_left_out_of_the_line()
    {
        var ended = CvSamples.Project() with
        {
            StartMonth = new DateOnly(2022, 9, 1),
            EndMonth = new DateOnly(2024, 12, 1),
            Metrics = [new ProjectMetric(new LocalizedText("Quốc gia", "Countries"), "6", 0)],
        };
        var people = CvSamples.Project() with
        {
            Metrics = [new ProjectMetric(new LocalizedText("Số người trong nhóm", "People"), "5", 0)],
        };

        Assert.Equal("09/2022 – 12/2024", Assert.Single(Build(CvLanguage.En, ended)).Facts);
        Assert.Equal("People: 5", Assert.Single(Build(CvLanguage.En, people)).Facts);
        Assert.Null(Assert.Single(Build(CvLanguage.En, CvSamples.Project())).Facts);
    }

    [Fact]
    public void A_project_shows_three_points_and_six_technologies_in_display_order()
    {
        var project = CvSamples.Project(body: new LocalizedText("- 1\n- 2\n- 3\n- 4", "- 1\n- 2\n- 3\n- 4")) with
        {
            HomeCaseOrder = 1,
            Tags = [.. Enumerable.Range(0, 8).Reverse().Select(order => new Tag($"t{order}", order))],
        };

        var shown = Assert.Single(Build(CvLanguage.En, project));

        Assert.Equal(["1", "2", "3"], shown.Highlights);
        Assert.Equal(["t0", "t1", "t2", "t3", "t4", "t5"], shown.Tags);
    }

    [Fact]
    public void Only_the_cases_of_the_home_page_keep_their_points_and_link()
    {
        var projects = Build(
            CvLanguage.En,
            Named("other"),
            Named("first", homeCaseOrder: 1),
            Named("second", homeCaseOrder: 2),
            Named("third", homeCaseOrder: 3));

        Assert.All(projects.Take(3), item =>
        {
            Assert.NotEmpty(item.Highlights);
            Assert.NotNull(item.Url);
        });
        var other = projects[3];
        Assert.Empty(other.Highlights);
        Assert.Null(other.Url);
        Assert.Equal("Project summary", other.Summary);
        Assert.Equal(["C#"], other.Tags);
    }

    [Fact]
    public void Without_a_case_of_the_home_page_every_project_is_short() =>
        Assert.Empty(Assert.Single(Build(CvLanguage.En, Named("only"))).Highlights);

    [Fact]
    public void The_availability_line_of_the_language_is_printed_and_changes_the_pdf()
    {
        var profile = CvSamples.Profile();
        var without = CvSamples.Source(profile);
        var with = CvSamples.Source(profile with { AvailabilityLine = new LocalizedText("Từ xa", "Remote") });

        Assert.Null(CvSamples.Data(without).AvailabilityLine);
        Assert.Equal("Remote", CvSamples.Data(with).AvailabilityLine);
        Assert.Equal("Từ xa", CvSamples.Data(with, CvLanguage.Vi).AvailabilityLine);
        Assert.NotEqual(
            CvContentFingerprint.Compute(CvSamples.Data(without)),
            CvContentFingerprint.Compute(CvSamples.Data(with)));
    }

    [Fact]
    public void A_changed_line_of_facts_makes_a_new_pdf()
    {
        var before = CvSamples.Source(CvSamples.Profile(), projects: [CvSamples.Project()]);
        var after = before with { Projects = [CvSamples.Project() with { StartMonth = new DateOnly(2024, 5, 1) }] };

        Assert.NotEqual(
            CvContentFingerprint.Compute(CvSamples.Data(before)),
            CvContentFingerprint.Compute(CvSamples.Data(after)));
    }
}
