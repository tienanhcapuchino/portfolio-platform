using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

public sealed record CvLink(ProfileLinkKind Kind, string? Label, string Url);

public sealed record CvExperience(
    string Organization,
    string Role,
    DateOnly StartMonth,
    DateOnly? EndMonth,
    string? Description,
    IReadOnlyList<string> Achievements,
    bool HideDates = false);

/// <summary>
/// A project of the CV: its summary, the first bullet points of its text and technologies, and the line under its name
/// (where, when, size of the team), null when nothing of it is known.
/// </summary>
public sealed record CvProject(
    string Title,
    string? Summary,
    IReadOnlyList<string> Highlights,
    IReadOnlyList<string> Tags,
    string? Url,
    string? Facts = null);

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
    IReadOnlyList<CvSkillGroup> SkillGroups,
    IReadOnlyList<CvProject>? Projects = null,
    string? AvailabilityLine = null,
    CvLayout? Layout = null)
{
    /// <summary>How the CV is laid out; the default when none was given.</summary>
    public CvLayout Settings => Layout ?? CvLayout.Default;

    /// <summary>Projects of the CV; empty when there are none.</summary>
    public IReadOnlyList<CvProject> ProjectList => Projects ?? [];
}
