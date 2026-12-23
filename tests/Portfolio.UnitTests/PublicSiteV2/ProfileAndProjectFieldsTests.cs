using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSiteV2;

/// <summary>The new fields of U15 on Profile, Project and Experience (ADR-0044).</summary>
[Trait("Unit", "u15-public-site-v2")]
public sealed class ProfileAndProjectFieldsTests
{
    private static LocalizedText T(string vi, string en) => new(vi, en);

    private static Profile NewProfile() => Profile.Create(new ProfileDraft(T("Tên", "Name")));

    private static ProjectEdit Edit() => new("p", T("Tiêu đề", "Title"), T("Tóm tắt", "Summary"), T("Thân", "Body"));

    [Fact]
    public void A_new_profile_has_no_statement_and_no_hobbies()
    {
        var profile = NewProfile();

        Assert.True(profile.Statement.IsEmpty);
        Assert.Empty(profile.Hobbies);
    }

    [Fact]
    public void A_save_without_the_new_fields_leaves_them_as_they_are()
    {
        var profile = NewProfile();
        profile.Update(new ProfileDraft(T("Tên", "Name")) { Statement = T("Câu", "Sentence"), Hobbies = [new ProfileHobby("bike", T("Đạp xe", "Cycling"), 0)] });

        var issues = profile.Update(new ProfileDraft(T("Tên mới", "New name")));

        Assert.Empty(issues);
        Assert.Equal("Sentence", profile.Statement.En);
        Assert.Single(profile.Hobbies);
    }

    [Fact]
    public void An_empty_statement_and_an_empty_list_clear_them()
    {
        var profile = NewProfile();
        profile.Update(new ProfileDraft(T("Tên", "Name")) { Statement = T("Câu", "Sentence"), Hobbies = [new ProfileHobby("bike", T("Đạp xe", "Cycling"), 0)] });

        profile.Update(new ProfileDraft(T("Tên", "Name")) { Statement = LocalizedText.Empty, Hobbies = [] });

        Assert.True(profile.Statement.IsEmpty);
        Assert.Empty(profile.Hobbies);
    }

    [Fact]
    public void The_statement_is_limited_to_200_characters_in_each_language()
    {
        var issues = Profile.Validate(new ProfileDraft(T("Tên", "Name")) { Statement = T(new string('a', 201), "ok") });

        Assert.Equal([new ContentIssue("statement", ContentIssue.TooLong, ContentLanguage.Vi)], issues);
    }

    [Theory]
    [InlineData("wrench", true)]
    [InlineData("mountain", true)]
    [InlineData("rocket", false)]
    [InlineData("", false)]
    public void A_hobby_icon_comes_from_the_closed_list(string icon, bool known)
    {
        Assert.Equal(known, HobbyIcons.IsKnown(icon));
        if (!known)
        {
            Assert.Throws<ContentValidationException>(() => new ProfileHobby(icon, T("a", "a"), 0));
        }
    }

    [Fact]
    public void A_hobby_needs_a_sentence_and_the_list_holds_at_most_six_in_order()
    {
        Assert.Throws<ContentValidationException>(() => new ProfileHobby("bike", LocalizedText.Empty, 0));
        var seven = Enumerable.Range(0, 7).Select(index => new ProfileHobby("bike", T("a", "a"), index)).ToList();

        var issues = Profile.Validate(new ProfileDraft(T("Tên", "Name")) { Hobbies = seven });

        Assert.Equal(["hobbies"], issues.Select(issue => issue.Field));
        Assert.Throws<ContentValidationException>(() => new ProfileHobby("bike", T("a", "a"), -1));
    }

    [Fact]
    public void Freelance_is_a_kind_of_experience_next_to_work_and_education()
    {
        Assert.Equal(["Work", "Education", "Freelance"], Enum.GetNames<ExperienceKind>());
        var draft = new ExperienceDraft(ExperienceKind.Freelance, T("Khách", "Client"), T("Dev", "Dev"), new DateOnly(2024, 3, 1), 0);

        Assert.Empty(Experience.Validate(draft));
        Assert.Equal(ExperienceKind.Freelance, Experience.Create(draft).Kind);
    }

    [Fact]
    public void A_project_keeps_the_case_texts_the_place_the_period_and_the_script()
    {
        var (project, issues) = Project.CreateDraft(
            Edit() with
            {
                CaseTitle = T("Bài toán", "Problem"),
                CaseLead = T("Dẫn", "Lead"),
                Place = T("Công ty", "Company"),
                StartMonth = new DateOnly(2025, 3, 17),
                EndMonth = new DateOnly(2025, 9, 2),
            },
            null);

        Assert.Empty(issues);
        Assert.Equal("Problem", project!.CaseTitle.En);
        Assert.Equal("Company", project.Place.En);
        // Only the month counts: the day is the first.
        Assert.Equal(new DateOnly(2025, 3, 1), project.StartMonth);
        Assert.Equal(new DateOnly(2025, 9, 1), project.EndMonth);
        Assert.Null(project.FlowScenario);
    }

    [Fact]
    public void An_edit_that_does_not_carry_the_new_fields_leaves_them_as_they_are()
    {
        var (project, _) = Project.CreateDraft(Edit() with { CaseTitle = T("Bài toán", "Problem"), StartMonth = new DateOnly(2025, 1, 1) }, null);

        var issues = project!.Edit(Edit() with { Place = T("Nơi", "Place") });

        Assert.Empty(issues);
        Assert.Equal("Problem", project.CaseTitle.En);
        Assert.Equal(new DateOnly(2025, 1, 1), project.StartMonth);
        Assert.Equal("Place", project.Place.En);
    }

    [Fact]
    public void The_period_can_be_set_to_an_open_end_and_cleared()
    {
        var (project, _) = Project.CreateDraft(Edit() with { StartMonth = new DateOnly(2025, 1, 1), EndMonth = new DateOnly(2025, 6, 1) }, null);

        project!.Edit(Edit() with { StartMonth = new DateOnly(2025, 2, 1) });
        Assert.Equal(new DateOnly(2025, 2, 1), project.StartMonth);
        Assert.Null(project.EndMonth);

        project.Edit(Edit() with { ClearPeriod = true });
        Assert.Null(project.StartMonth);
        Assert.Null(project.EndMonth);
    }

    [Fact]
    public void An_end_before_the_start_is_refused()
    {
        var issues = Edit() with { StartMonth = new DateOnly(2025, 6, 1), EndMonth = new DateOnly(2025, 5, 1) };
        var (project, found) = Project.CreateDraft(issues, null);

        Assert.Null(project);
        Assert.Equal(["endMonth"], found.Select(issue => issue.Field));
    }

    [Fact]
    public void The_new_texts_have_their_limits()
    {
        var (project, found) = Project.CreateDraft(
            Edit() with { CaseTitle = T(new string('a', 161), "x"), CaseLead = T("x", new string('a', 501)), Place = T(new string('a', 81), "x") },
            null);

        Assert.Null(project);
        Assert.Equal(["caseTitle", "caseLead", "place"], found.Select(issue => issue.Field));
    }

    [Fact]
    public void A_script_is_validated_with_the_edit_and_can_be_removed()
    {
        var bad = new FlowScenario { Version = 1, Renderer = "nope" };
        var (refused, found) = Project.CreateDraft(Edit() with { FlowScenario = bad }, null);
        Assert.Null(refused);
        Assert.Equal(["flowScenario.renderer"], found.Select(issue => issue.Field));

        var good = new FlowScenario
        {
            Version = 1,
            Renderer = "envelope",
            Steps = [new FlowStep { Position = new FlowPoint { X = 55, Y = 70 }, Title = T("a", "a") }],
        };
        var (project, _) = Project.CreateDraft(Edit() with { FlowScenario = good }, null);
        Assert.Equal("envelope", project!.FlowScenario!.Renderer);

        project.Edit(Edit());
        Assert.NotNull(project.FlowScenario);
        project.Edit(Edit() with { ClearFlowScenario = true });
        Assert.Null(project.FlowScenario);
    }
}
