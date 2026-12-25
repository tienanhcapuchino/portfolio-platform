using Portfolio.Application.Content;
using Portfolio.Application.Content.Admin;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSiteV2;

/// <summary>How the new fields of U15 leave through the public and admin APIs: the same language rule as every other bilingual field.</summary>
[Trait("Unit", "u15-public-site-v2")]
public sealed class PublicMappingTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 22, 10, 0, 0, TimeSpan.Zero);

    private static LocalizedText T(string vi, string en) => new(vi, en);

    private static FlowScenario Scenario() => new()
    {
        Version = 1,
        Renderer = "envelope",
        Title = T("Luồng", "Flow"),
        Steps = [new FlowStep { Position = new FlowPoint { X = 55, Y = 70 }, Title = T("Bước", "Step"), Text = T("Chữ", "Text") }],
    };

    private static Project WithFields(PublicationState state) =>
        Project.Create(new ProjectDraft("p", state)
        {
            Title = T("Tiêu đề", "Title"),
            Summary = T("Tóm tắt", "Summary"),
            Body = T("Thân", "Body"),
            Featured = true,
            CaseTitle = T("Bài toán", "Problem"),
            CaseLead = T("Dẫn", "Lead"),
            Place = T("Công ty", "Company"),
            StartMonth = new DateOnly(2025, 3, 1),
            EndMonth = null,
            FlowScenario = Scenario(),
        });

    private static ProjectListRow Row(bool featured, bool vietnamese = true, bool english = true) =>
        new(
            "p",
            Now,
            T("Tiêu đề", "Title"),
            T("Tóm tắt", "Summary"),
            [],
            [],
            featured,
            null,
            vietnamese,
            english,
            null,
            null,
            T("Bài toán", "Problem"),
            T("Dẫn", "Lead"),
            T("Công ty", "Company"),
            new DateOnly(2025, 3, 1),
            new DateOnly(2025, 9, 1),
            Scenario());

    [Fact]
    public void A_featured_row_carries_the_case_texts_the_place_the_period_and_the_script()
    {
        var summary = PublicContentMapper.ToSummary(Row(featured: true));

        Assert.Equal("Problem", summary.CaseTitle!.En);
        Assert.Equal("Lead", summary.CaseLead!.En);
        Assert.Equal("Company", summary.Place!.En);
        Assert.Equal(new PeriodResponse("2025-03", "2025-09"), summary.Period);
        Assert.Equal("envelope", summary.Flow!.Renderer);
    }

    [Fact]
    public void A_row_that_is_not_featured_carries_no_script_so_the_list_stays_small()
    {
        var summary = PublicContentMapper.ToSummary(Row(featured: false));

        Assert.Null(summary.Flow);
        Assert.Equal("Problem", summary.CaseTitle!.En);
    }

    [Fact]
    public void A_language_that_is_not_public_is_null_in_the_new_texts_and_in_the_script()
    {
        var summary = PublicContentMapper.ToSummary(Row(featured: true, vietnamese: false));

        Assert.Null(summary.CaseTitle!.Vi);
        Assert.Equal("Problem", summary.CaseTitle.En);
        Assert.Null(summary.Place!.Vi);
        Assert.Null(summary.Flow!.Title.Vi);
        Assert.Equal("Flow", summary.Flow.Title.En);
        Assert.Null(summary.Flow.Steps[0].Title.Vi);
    }

    [Fact]
    public void An_open_period_has_no_end_and_no_start_means_no_period()
    {
        var open = PublicContentMapper.ToDetail(WithFields(PublicationState.Published(Now.AddDays(-1))), now: Now);
        var none = PublicContentMapper.ToSummary(Row(featured: true) with { StartMonth = null, EndMonth = null });

        Assert.Equal(new PeriodResponse("2025-03", null), open.Period);
        Assert.Null(none.Period);
    }

    [Fact]
    public void The_detail_carries_the_place_the_period_and_the_script_in_the_public_languages_only()
    {
        var detail = PublicContentMapper.ToDetail(WithFields(PublicationState.Published(Now.AddDays(-1))), now: Now);

        Assert.Equal("Company", detail.Place!.En);
        Assert.Equal("Flow", detail.Flow!.Title.En);
        Assert.Equal("Flow", detail.Flow.Title.En);
    }

    [Fact]
    public void A_project_without_a_script_gives_none()
    {
        var project = Project.Create(new ProjectDraft("q", PublicationState.Published(Now.AddDays(-1)))
        {
            Title = T("Tiêu đề", "Title"),
            Summary = T("Tóm tắt", "Summary"),
            Body = T("Thân", "Body"),
        });

        Assert.Null(PublicContentMapper.ToDetail(project, now: Now).Flow);
    }

    [Fact]
    public void The_profile_response_carries_the_statement_and_the_hobbies_in_order()
    {
        var profile = Profile.Create(new ProfileDraft(T("Tên", "Name"))
        {
            Statement = T("Câu", "Sentence"),
            Hobbies = [new ProfileHobby("bike", T("Hai", "Two"), 1), new ProfileHobby("book", T("Một", "One"), 0)],
        });

        var response = PublicContentMapper.ToResponse(new ProfileData(profile, [], []));

        Assert.Equal("Sentence", response.Profile!.Statement!.En);
        Assert.Equal(["book", "bike"], response.Profile.Hobbies!.Select(hobby => hobby.Icon));
    }

    [Fact]
    public void An_experience_of_the_freelance_kind_is_named_freelance()
    {
        var experience = Experience.Create(new ExperienceDraft(ExperienceKind.Freelance, T("Khách", "Client"), T("Dev", "Dev"), new DateOnly(2024, 1, 1), 0));

        Assert.Equal("freelance", PublicContentMapper.ToResponse(new ProfileData(null, [experience], [])).Experiences[0].Kind);
        Assert.Equal("freelance", AdminContentMapper.ToDto(experience).Kind);
    }

    [Fact]
    public void The_admin_sees_every_language_as_stored_the_period_as_months_and_the_script()
    {
        var dto = AdminContentMapper.ToDto(WithFields(PublicationState.Draft));

        Assert.Equal("Bài toán", dto.CaseTitle!.Vi);
        Assert.Equal(new PeriodDto("2025-03", null), dto.Period);
        Assert.Equal("envelope", dto.FlowScenario!.Renderer);
    }

    [Fact]
    public void The_admin_profile_carries_the_statement_and_the_hobbies()
    {
        var profile = Profile.Create(new ProfileDraft(T("Tên", "Name"))
        {
            Statement = T("Câu", "Sentence"),
            Hobbies = [new ProfileHobby("camera", T("Ảnh", "Photos"), 0)],
        });

        var dto = AdminContentMapper.ToDto(profile);

        Assert.Equal("Câu", dto.Statement!.Vi);
        Assert.Equal("camera", dto.Hobbies![0].Icon);
    }
}
