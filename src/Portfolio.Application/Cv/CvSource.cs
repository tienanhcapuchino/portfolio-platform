using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>The columns of the profile a CV is made from.</summary>
public sealed record CvSourceProfile(
    LocalizedText FullName,
    LocalizedText Headline,
    LocalizedText Summary,
    IReadOnlyList<ProfileLink> Links,
    LocalizedText? AvailabilityLine = null);

public sealed record CvSourceExperience(
    ExperienceKind Kind,
    LocalizedText Organization,
    LocalizedText Role,
    DateOnly StartMonth,
    DateOnly? EndMonth,
    LocalizedText Description,
    IReadOnlyList<LocalizedText> Achievements,
    bool HideDates = false);

public sealed record CvSourceSkill(LocalizedText Name, LocalizedText Group);

/// <summary>A public project: only what the CV shows of it.</summary>
public sealed record CvSourceProject(
    LocalizedText Title,
    LocalizedText Summary,
    LocalizedText Body,
    IReadOnlyList<Tag> Tags,
    string? DemoUrl,
    LocalizedText? Place = null,
    DateOnly? StartMonth = null,
    DateOnly? EndMonth = null,
    IReadOnlyList<ProjectMetric>? Metrics = null,
    int? HomeCaseOrder = null,
    bool ShownVi = true,
    bool ShownEn = true,
    Guid Id = default,
    string Slug = "");

/// <summary>Everything a CV of either language is made from, in display order (BR4.3).</summary>
public sealed record CvSource(
    CvSourceProfile? Profile,
    IReadOnlyList<CvSourceExperience> Experiences,
    IReadOnlyList<CvSourceSkill> Skills,
    IReadOnlyList<CvSourceProject>? Projects = null)
{
    /// <summary>Public projects, newest published first; empty when the source has none.</summary>
    public IReadOnlyList<CvSourceProject> PublicProjects => Projects ?? [];
}

/// <summary>Reads the data of the CV with one read; a failure of the database is an exception.</summary>
public interface ICvDataReader
{
    Task<CvSource> ReadAsync(CancellationToken cancellationToken);
}
