using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

public sealed record CvLink(ProfileLinkKind Kind, string? Label, string Url);

public sealed record CvExperience(
    string Organization,
    string Role,
    DateOnly StartMonth,
    DateOnly? EndMonth,
    string? Description,
    IReadOnlyList<string> Achievements);

/// <summary>Skills of one group; a skill without a group in the language has a null group.</summary>
public sealed record CvSkillGroup(string? Group, IReadOnlyList<string> Skills);

/// <summary>
/// A CV of one language (PS32): every text is the text of that language, entries that miss it are
/// already left out (PS14). The same data feeds the CV page, the PDF and its fingerprint.
/// </summary>
public sealed record CvData(
    CvLanguage Language,
    string FullName,
    string? Headline,
    string Summary,
    IReadOnlyList<CvLink> Links,
    IReadOnlyList<CvExperience> Work,
    IReadOnlyList<CvExperience> Education,
    IReadOnlyList<CvSkillGroup> SkillGroups);
