using Portfolio.Application.Cv;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>CV sources; a test changes only the part it is about.</summary>
internal static class CvSamples
{
    public static CvSourceProfile Profile(
        LocalizedText? fullName = null,
        LocalizedText? headline = null,
        LocalizedText? summary = null) =>
        new(
            fullName ?? new LocalizedText("Nguyễn Tiến Anh", "Nguyen Tien Anh"),
            headline ?? new LocalizedText("Kỹ sư backend", "Backend engineer"),
            summary ?? new LocalizedText("Tóm tắt", "Summary"),
            [new ProfileLink(ProfileLinkKind.Github, null, "https://github.com/example", 0)]);

    public static CvSourceExperience Work(
        LocalizedText? organization = null,
        LocalizedText? role = null,
        params LocalizedText[] achievements) =>
        new(
            ExperienceKind.Work,
            organization ?? new LocalizedText("Công ty A", "Company A"),
            role ?? new LocalizedText("Kỹ sư", "Engineer"),
            new DateOnly(2020, 3, 1),
            null,
            new LocalizedText("Mô tả", "Description"),
            achievements);

    public static CvSourceExperience Education(LocalizedText? organization = null, LocalizedText? role = null) =>
        new(
            ExperienceKind.Education,
            organization ?? new LocalizedText("Đại học B", "University B"),
            role ?? new LocalizedText("Cử nhân", "Bachelor"),
            new DateOnly(2012, 9, 1),
            new DateOnly(2016, 6, 1),
            LocalizedText.Empty,
            []);

    public static CvSourceSkill Skill(string vi, string en, string groupVi = "Nhóm", string groupEn = "Group") =>
        new(new LocalizedText(vi, en), new LocalizedText(groupVi, groupEn));

    public static CvSourceProject Project(
        LocalizedText? title = null,
        LocalizedText? body = null) =>
        new(
            title ?? new LocalizedText("Dự án", "Project"),
            new LocalizedText("Tóm tắt dự án", "Project summary"),
            body ?? new LocalizedText("- Việc một\n- Việc hai", "- First task\n- Second task"),
            [new Tag("C#", 0)],
            "https://example.com/demo");

    public static CvSource Source(
        CvSourceProfile? profile = null,
        IReadOnlyList<CvSourceExperience>? experiences = null,
        IReadOnlyList<CvSourceSkill>? skills = null,
        IReadOnlyList<CvSourceProject>? projects = null) =>
        new(profile, experiences ?? [Work()], skills ?? [], projects ?? []);

    public static CvData Data(CvSource? source = null, CvLanguage language = CvLanguage.En) =>
        CvAvailability.Build(source ?? Source(Profile()), language)
        ?? throw new InvalidOperationException("The sample CV must be available.");
}
