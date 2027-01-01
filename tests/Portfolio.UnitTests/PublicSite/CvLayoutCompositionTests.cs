using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Cv;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>U12: what a layout changes of a CV (chosen projects, freelance) and that the PDF follows it.</summary>
public sealed class CvLayoutCompositionTests
{
    private static CvSourceProject Named(string title, int? homeCaseOrder = null, int year = 2020) =>
        CvSamples.Project(new LocalizedText(title, title)) with
        {
            Id = Guid.NewGuid(),
            HomeCaseOrder = homeCaseOrder,
            StartMonth = new DateOnly(year, 1, 1),
        };

    private static CvLayout Manual(params CvSourceProject[] chosen) =>
        CvLayout.Default with { ProjectMode = CvProjectMode.Manual, ProjectIds = [.. chosen.Select(item => item.Id)] };

    private static CvData Build(CvSource source, CvLayout? layout = null, CvLanguage language = CvLanguage.En) =>
        CvAvailability.Build(source, language, layout)!;

    private static CvSource With(params CvSourceProject[] projects) =>
        CvSamples.Source(CvSamples.Profile(), projects: projects);

    [Fact]
    public void The_chosen_projects_are_the_cases_in_the_order_of_the_choice()
    {
        var home = Named("home", homeCaseOrder: 1);
        var old = Named("old", year: 2018);
        var recent = Named("recent", year: 2025);
        var source = With(home, old, recent);

        var projects = Build(source, Manual(old, recent)).ProjectList;

        Assert.Equal(["old", "recent", "home"], projects.Select(item => item.Title));
        Assert.All(projects.Take(2), item => Assert.NotEmpty(item.Highlights));
        // A case of the home page that was not chosen is short.
        Assert.Empty(projects[2].Highlights);
        Assert.Null(projects[2].Url);
        Assert.Equal(["recent", "old", "home"], Build(source, Manual(recent, old)).ProjectList.Select(item => item.Title));
    }

    [Fact]
    public void A_chosen_project_that_is_not_public_in_the_language_is_passed_over_without_a_stand_in()
    {
        var hidden = Named("hidden") with { ShownEn = false };
        var chosen = Named("chosen");
        var other = Named("other", homeCaseOrder: 1);

        var projects = Build(With(hidden, chosen, other), Manual(hidden, chosen)).ProjectList;

        Assert.Equal(["chosen", "other"], projects.Select(item => item.Title));
        Assert.Empty(projects[1].Highlights);
    }

    private static CvSourceExperience Job(ExperienceKind kind, string name) =>
        CvSamples.Work(new LocalizedText(name, name)) with { Kind = kind };

    [Fact]
    public void Freelance_joins_work_in_the_order_of_the_admin()
    {
        // The reader gives the order of the admin; the months say otherwise and are not used.
        var source = CvSamples.Source(
            CvSamples.Profile(),
            [
                Job(ExperienceKind.Freelance, "side") with { StartMonth = new DateOnly(2018, 1, 1) },
                Job(ExperienceKind.Work, "first"),
                Job(ExperienceKind.Freelance, "later") with { StartMonth = new DateOnly(2025, 1, 1) },
                Job(ExperienceKind.Work, "second"),
            ]);

        Assert.Equal(
            ["side", "first", "later", "second"],
            Build(source, CvLayout.Default with { IncludeFreelance = true }).Work.Select(item => item.Organization));
        Assert.Equal(["first", "second"], Build(source).Work.Select(item => item.Organization));
    }

    [Fact]
    public void Freelance_alone_does_not_make_a_cv()
    {
        var source = CvSamples.Source(CvSamples.Profile(), [Job(ExperienceKind.Freelance, "side")]);

        Assert.Null(CvAvailability.Build(source, CvLanguage.En, CvLayout.Default with { IncludeFreelance = true }));
    }

    [Fact]
    public void Every_setting_changes_the_fingerprint()
    {
        var chosen = Named("chosen");
        var source = With(chosen);
        var classic = CvLayout.Default;
        CvLayout[] layouts =
        [
            classic,
            classic with { Template = CvTemplate.Professional },
            classic with { Colors = classic.Colors with { Heading = "#000000" } },
            classic with { Colors = classic.Colors with { Body = "#111111" } },
            classic with { Colors = classic.Colors with { Secondary = "#222222" } },
            classic with { Colors = classic.Colors with { Link = "#333333" } },
            classic with { Colors = classic.Colors with { Divider = "#444444" } },
            classic with { Sections = [.. classic.Sections.Reverse()] },
            classic with { Sections = [.. classic.Sections.Select(item => item with { Visible = item.Id != CvSectionId.Skills })] },
            classic with { IncludeFreelance = true },
            Manual(chosen),
        ];

        var fingerprints = layouts.Select(layout => CvContentFingerprint.Compute(Build(source, layout))).ToList();

        Assert.Equal(layouts.Length, fingerprints.Distinct().Count());
        Assert.Equal(fingerprints[0], CvContentFingerprint.Compute(Build(source)));
    }

    [Theory]
    [InlineData(CvTemplate.Classic)]
    [InlineData(CvTemplate.Professional)]
    public void The_pdf_keeps_to_the_two_weights_of_the_font(CvTemplate template)
    {
        var pdf = System.Text.Encoding.Latin1.GetString(
            new QuestPdfCvRenderer().Render(Build(With(Named("one", homeCaseOrder: 1)), CvLayout.Preset(template))));

        var fonts = System.Text.RegularExpressions.Regex.Matches(pdf, @"/BaseFont\s*/[A-Z]+\+([A-Za-z\-]+)")
            .Select(match => match.Groups[1].Value)
            .Distinct()
            .ToList();
        Assert.NotEmpty(fonts);
        Assert.All(fonts, name => Assert.Matches("^Geist(-Regular|-Bold)?$", name));
    }

    [Fact]
    public void A_hidden_section_is_not_drawn_and_the_order_of_the_layout_is_followed()
    {
        var source = With(Named("one"));
        var sections = CvLayout.Default.Sections;

        var order = new QuestPdfCvRenderer().HeadingsOf(Build(source, CvLayout.Default with
        {
            Sections =
            [
                sections.Single(item => item.Id == CvSectionId.Projects),
                sections.Single(item => item.Id == CvSectionId.Experience),
                sections.Single(item => item.Id == CvSectionId.Summary) with { Visible = false },
                sections.Single(item => item.Id == CvSectionId.Education),
                sections.Single(item => item.Id == CvSectionId.Skills),
            ],
        }));

        // Education and skills have nothing in this sample.
        Assert.Equal([CvSectionId.Projects, CvSectionId.Experience], order);
    }
}
