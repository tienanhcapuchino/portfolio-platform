using Portfolio.Application.Cv;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>PS14 (when a CV can be made), PS32 (what it holds) and the fingerprint of PD4.</summary>
public sealed class CvRulesTests
{
    [Fact]
    public void A_complete_profile_makes_a_cv_in_both_languages()
    {
        var source = CvSamples.Source(CvSamples.Profile());

        Assert.True(CvAvailability.IsAvailable(source, CvLanguage.En));
        Assert.True(CvAvailability.IsAvailable(source, CvLanguage.Vi));
        Assert.Equal("Nguyễn Tiến Anh", CvAvailability.Build(source, CvLanguage.Vi)!.FullName);
        Assert.Equal("Nguyen Tien Anh", CvAvailability.Build(source, CvLanguage.En)!.FullName);
    }

    [Fact]
    public void Without_a_profile_no_language_is_available()
    {
        var source = CvSamples.Source(profile: null);

        Assert.False(CvAvailability.IsAvailable(source, CvLanguage.En));
        Assert.False(CvAvailability.IsAvailable(source, CvLanguage.Vi));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void A_profile_without_name_or_summary_in_a_language_makes_that_language_unavailable(bool withoutName)
    {
        var profile = withoutName
            ? CvSamples.Profile(fullName: new LocalizedText("Nguyễn Tiến Anh", null))
            : CvSamples.Profile(summary: new LocalizedText("Tóm tắt", null));
        var source = CvSamples.Source(profile);

        Assert.False(CvAvailability.IsAvailable(source, CvLanguage.En));
        Assert.True(CvAvailability.IsAvailable(source, CvLanguage.Vi));
    }

    [Fact]
    public void At_least_one_work_entry_with_role_and_organization_in_the_language_is_needed()
    {
        var onlyEducation = CvSamples.Source(CvSamples.Profile(), experiences: [CvSamples.Education()]);
        var workWithoutRole = CvSamples.Source(
            CvSamples.Profile(),
            experiences: [CvSamples.Work(role: new LocalizedText("Kỹ sư", null))]);
        var workWithoutOrganization = CvSamples.Source(
            CvSamples.Profile(),
            experiences: [CvSamples.Work(organization: new LocalizedText("Công ty", null))]);

        Assert.False(CvAvailability.IsAvailable(onlyEducation, CvLanguage.Vi));
        Assert.False(CvAvailability.IsAvailable(workWithoutRole, CvLanguage.En));
        Assert.False(CvAvailability.IsAvailable(workWithoutOrganization, CvLanguage.En));
        Assert.True(CvAvailability.IsAvailable(workWithoutRole, CvLanguage.Vi));
    }

    [Fact]
    public void Entries_and_skills_that_miss_the_language_are_left_out_of_the_cv()
    {
        var source = CvSamples.Source(
            CvSamples.Profile(),
            experiences:
            [
                CvSamples.Work(achievements: [new LocalizedText("Thành tựu", "Achievement"), new LocalizedText("Chỉ tiếng Việt", null)]),
                CvSamples.Work(role: new LocalizedText("Chỉ tiếng Việt", null)),
                CvSamples.Education(),
                CvSamples.Education(organization: new LocalizedText("Trường", null)),
            ],
            skills:
            [
                CvSamples.Skill("C#", "C#"),
                CvSamples.Skill("Chỉ tiếng Việt", null!),
                CvSamples.Skill("SQL", "SQL", "Dữ liệu", "Data"),
                CvSamples.Skill("PostgreSQL", "PostgreSQL", "Dữ liệu", "Data"),
            ]);

        var cv = CvAvailability.Build(source, CvLanguage.En)!;

        Assert.Single(cv.Work);
        Assert.Equal(["Achievement"], cv.Work[0].Achievements);
        Assert.Single(cv.Education);
        Assert.Equal(["Group", "Data"], cv.SkillGroups.Select(group => group.Group));
        Assert.Equal(["SQL", "PostgreSQL"], cv.SkillGroups[1].Skills);
    }

    [Fact]
    public void Skill_groups_keep_the_order_in_which_they_first_appear()
    {
        var source = CvSamples.Source(
            CvSamples.Profile(),
            skills:
            [
                CvSamples.Skill("A", "A", "G2", "G2"),
                CvSamples.Skill("B", "B", "G1", "G1"),
                CvSamples.Skill("C", "C", "G2", "G2"),
            ]);

        var cv = CvAvailability.Build(source, CvLanguage.En)!;

        Assert.Equal(["G2", "G1"], cv.SkillGroups.Select(group => group.Group));
        Assert.Equal(["A", "C"], cv.SkillGroups[0].Skills);
    }

    [Fact]
    public void The_fingerprint_is_stable_and_changes_when_content_count_or_order_changes()
    {
        var baseline = CvSamples.Source(
            CvSamples.Profile(),
            experiences: [CvSamples.Work(), CvSamples.Work(organization: new LocalizedText("Công ty B", "Company B"))],
            skills: [CvSamples.Skill("A", "A"), CvSamples.Skill("B", "B")]);
        var fingerprint = CvContentFingerprint.Compute(CvSamples.Data(baseline));

        Assert.Equal(fingerprint, CvContentFingerprint.Compute(CvSamples.Data(baseline)));

        var edited = CvSamples.Source(
            CvSamples.Profile(summary: new LocalizedText("Khác", "Different")),
            baseline.Experiences,
            baseline.Skills);
        var removed = CvSamples.Source(CvSamples.Profile(), [baseline.Experiences[0]], baseline.Skills);
        var reorderedExperiences = CvSamples.Source(
            CvSamples.Profile(),
            [baseline.Experiences[1], baseline.Experiences[0]],
            baseline.Skills);
        var reorderedSkills = CvSamples.Source(CvSamples.Profile(), baseline.Experiences, [baseline.Skills[1], baseline.Skills[0]]);

        var changed = new[] { edited, removed, reorderedExperiences, reorderedSkills }
            .Select(source => CvContentFingerprint.Compute(CvSamples.Data(source)))
            .Append(fingerprint)
            .ToList();
        Assert.Equal(changed.Count, changed.Distinct().Count());
    }

    [Fact]
    public void Hiding_the_dates_of_an_entry_changes_the_fingerprint_and_the_data()
    {
        var shown = CvSamples.Source(CvSamples.Profile(), experiences: [CvSamples.Work()]);
        var hidden = CvSamples.Source(CvSamples.Profile(), experiences: [CvSamples.Work() with { HideDates = true }]);

        Assert.False(Assert.Single(CvSamples.Data(shown).Work).HideDates);
        Assert.True(Assert.Single(CvSamples.Data(hidden).Work).HideDates);
        Assert.NotEqual(
            CvContentFingerprint.Compute(CvSamples.Data(shown)),
            CvContentFingerprint.Compute(CvSamples.Data(hidden)));
    }

    [Fact]
    public void The_fingerprint_ignores_content_of_the_other_language_and_differs_per_language()
    {
        var source = CvSamples.Source(CvSamples.Profile());
        var withOtherLanguageEdited = CvSamples.Source(
            CvSamples.Profile(headline: new LocalizedText("Đã sửa", "Backend engineer")),
            source.Experiences,
            source.Skills);

        Assert.Equal(
            CvContentFingerprint.Compute(CvSamples.Data(source)),
            CvContentFingerprint.Compute(CvSamples.Data(withOtherLanguageEdited)));
        Assert.NotEqual(
            CvContentFingerprint.Compute(CvSamples.Data(source, CvLanguage.En)),
            CvContentFingerprint.Compute(CvSamples.Data(source, CvLanguage.Vi)));
    }

    [Fact]
    public void Language_codes_parse_only_exact_lower_case_values()
    {
        Assert.True(CvLanguages.TryParse("vi", out var vi));
        Assert.Equal(CvLanguage.Vi, vi);
        Assert.True(CvLanguages.TryParse("en", out var en));
        Assert.Equal(CvLanguage.En, en);
        Assert.False(CvLanguages.TryParse("EN", out _));
        Assert.False(CvLanguages.TryParse("fr", out _));
        Assert.False(CvLanguages.TryParse(null, out _));
        Assert.Equal("vi", CvLanguages.Code(CvLanguage.Vi));
    }
}
