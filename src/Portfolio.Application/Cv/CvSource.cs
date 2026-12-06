using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>The columns of the profile a CV is made from.</summary>
public sealed record CvSourceProfile(
    LocalizedText FullName,
    LocalizedText Headline,
    LocalizedText Summary,
    IReadOnlyList<ProfileLink> Links);

public sealed record CvSourceExperience(
    ExperienceKind Kind,
    LocalizedText Organization,
    LocalizedText Role,
    DateOnly StartMonth,
    DateOnly? EndMonth,
    LocalizedText Description,
    IReadOnlyList<LocalizedText> Achievements);

public sealed record CvSourceSkill(LocalizedText Name, LocalizedText Group);

/// <summary>Everything a CV of either language is made from, in display order (BR4.3).</summary>
public sealed record CvSource(
    CvSourceProfile? Profile,
    IReadOnlyList<CvSourceExperience> Experiences,
    IReadOnlyList<CvSourceSkill> Skills);

/// <summary>Reads the data of the CV with one read; a failure of the database is an exception.</summary>
public interface ICvDataReader
{
    Task<CvSource> ReadAsync(CancellationToken cancellationToken);
}
