using System.Globalization;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>
/// The one place that decides whether a CV of a language can be made (PS14, PS36) and that picks
/// the language out of the stored data. The 404 of the PDF and the flag of the availability
/// endpoint both come from here, so they cannot disagree.
/// </summary>
public static class CvAvailability
{
    private const int FeaturedProjects = 3;
    private const int HighlightsPerProject = 3;
    private const int TagsPerProject = 6;

    private static readonly string[] TeamSizeLabels = ["Team size", "Quy mô nhóm", "Số người trong nhóm"];

    /// <summary>Null when the language cannot be made.</summary>
    public static CvData? Build(CvSource source, CvLanguage language, CvLayout? layout = null)
    {
        ArgumentNullException.ThrowIfNull(source);

        var profile = source.Profile;
        var fullName = profile is null ? null : Pick(profile.FullName, language);
        var summary = profile is null ? null : Pick(profile.Summary, language);
        if (profile is null || fullName is null || summary is null)
        {
            return null;
        }

        layout ??= CvLayout.Default;
        var work = Experiences(source, language, ExperienceKind.Work);
        if (work.Count == 0)
        {
            return null;
        }

        return new CvData(
            language,
            fullName,
            Pick(profile.Headline, language),
            summary,
            profile.Links.Select(link => new CvLink(link.Kind, link.Label, link.Url)).ToList(),
            // Freelance joins work in the order of the admin, not by month.
            layout.IncludeFreelance ? Experiences(source, language, ExperienceKind.Work, ExperienceKind.Freelance) : work,
            Experiences(source, language, ExperienceKind.Education),
            SkillGroups(source, language),
            Projects(source, language, layout),
            profile.AvailabilityLine is { } availability ? Pick(availability, language) : null,
            layout);
    }

    public static bool IsAvailable(CvSource source, CvLanguage language) => Build(source, language) is not null;

    private static List<CvExperience> Experiences(CvSource source, CvLanguage language, params ExperienceKind[] kinds)
    {
        var result = new List<CvExperience>();
        foreach (var item in source.Experiences.Where(experience => kinds.Contains(experience.Kind)))
        {
            var organization = Pick(item.Organization, language);
            var role = Pick(item.Role, language);
            if (organization is null || role is null)
            {
                continue;
            }

            result.Add(new CvExperience(
                organization,
                role,
                item.StartMonth,
                item.EndMonth,
                Pick(item.Description, language),
                item.Achievements.Select(achievement => Pick(achievement, language)).OfType<string>().ToList(),
                item.HideDates));
        }

        return result;
    }

    /// <summary>
    /// The projects the CV of a language lists: published in it with a title and a body in it, like on the public site
    /// (BR2.1, BR2.8).
    /// </summary>
    public static IEnumerable<CvSourceProject> ListedProjects(CvSource source, CvLanguage language)
    {
        ArgumentNullException.ThrowIfNull(source);
        return source.PublicProjects.Where(item => (language == CvLanguage.Vi ? item.ShownVi : item.ShownEn)
            && Pick(item.Title, language) is not null && Pick(item.Body, language) is not null);
    }

    private static List<CvProject> Projects(CvSource source, CvLanguage language, CvLayout layout)
    {
        var result = new List<CvProject>();
        var shown = ListedProjects(source, language).ToList();
        var ordered = Ordered(shown);
        // Two pages: only a case keeps its points and its link. A case is a chosen project, or else a case of the home page.
        List<CvSourceProject> cases;
        if (layout.ProjectMode == CvProjectMode.Manual)
        {
            // A chosen project that is not public in the language is passed over; no other one stands in for it.
            cases = layout.ProjectIds.SelectMany(id => ordered.Where(item => item.Id == id)).ToList();
            ordered = [.. cases, .. ordered.Where(item => !layout.ProjectIds.Contains(item.Id))];
        }
        else
        {
            cases = ordered.Take(FeaturedProjects).Where(item => item.HomeCaseOrder is not null).ToList();
        }

        foreach (var item in ordered)
        {
            var isCase = cases.Any(chosen => ReferenceEquals(chosen, item));
            var title = Pick(item.Title, language)!;
            var body = Pick(item.Body, language)!;
            var summary = Pick(item.Summary, language);
            result.Add(new CvProject(
                title,
                summary,
                isCase
                    ? CvMarkdown.Bullets(body)
                        .Where(line => !string.Equals(line, summary?.Trim(), StringComparison.OrdinalIgnoreCase))
                        .Take(HighlightsPerProject)
                        .ToList()
                    : [],
                item.Tags.OrderBy(tag => tag.DisplayOrder).Take(TagsPerProject).Select(tag => tag.Name).ToList(),
                isCase ? item.DemoUrl : null,
                Facts(item, language)));
        }

        return result;
    }

    /// <summary>
    /// The order of the public site (<c>project-order.ts</c>): the three cases of the home page in the order of the owner,
    /// then the others by the month the work started, newest first, one without a period last. Both sorts keep the order of
    /// the source for equal keys.
    /// </summary>
    private static List<CvSourceProject> Ordered(List<CvSourceProject> projects)
    {
        var featured = projects
            .Where(item => item.HomeCaseOrder is not null)
            .OrderBy(item => item.HomeCaseOrder)
            .Take(FeaturedProjects)
            .ToList();
        var others = projects.Except(featured, ReferenceEqualityComparer.Instance)
            .Cast<CvSourceProject>()
            .OrderByDescending(item => item.StartMonth ?? DateOnly.MinValue);
        return [.. featured, .. others];
    }

    /// <summary>Where, when and the size of the team, joined by a middle dot; a part that is not known is left out.</summary>
    private static string? Facts(CvSourceProject item, CvLanguage language)
    {
        var parts = new List<string>();
        if (item.Place is { } place && Pick(place, language) is { } shownPlace)
        {
            parts.Add(shownPlace);
        }

        if (item.StartMonth is { } start)
        {
            var end = item.EndMonth is { } month ? Month(month) : language == CvLanguage.Vi ? "Hiện tại" : "Present";
            parts.Add($"{Month(start)} – {end}");
        }

        var size = (item.Metrics ?? [])
            .OrderBy(metric => metric.DisplayOrder)
            .FirstOrDefault(metric => IsTeamSize(metric.Label.Vi) || IsTeamSize(metric.Label.En));
        if (size is not null && Pick(size.Label, language) is { } label)
        {
            parts.Add($"{label}: {size.Value}");
        }

        return parts.Count == 0 ? null : string.Join(" · ", parts);
    }

    private static bool IsTeamSize(string? label) =>
        label is not null && TeamSizeLabels.Contains(label.Trim(), StringComparer.OrdinalIgnoreCase);

    private static string Month(DateOnly month) => month.ToString("MM/yyyy", CultureInfo.InvariantCulture);

    private static List<CvSkillGroup> SkillGroups(CvSource source, CvLanguage language)
    {
        // Groups keep the order in which they first appear; a skill without a name is left out.
        var groups = new List<(string? Group, List<string> Skills)>();
        foreach (var skill in source.Skills)
        {
            var name = Pick(skill.Name, language);
            if (name is null)
            {
                continue;
            }

            var group = Pick(skill.Group, language);
            var index = groups.FindIndex(entry => string.Equals(entry.Group, group, StringComparison.Ordinal));
            if (index < 0)
            {
                groups.Add((group, [name]));
            }
            else
            {
                groups[index].Skills.Add(name);
            }
        }

        return groups.Select(entry => new CvSkillGroup(entry.Group, entry.Skills)).ToList();
    }

    /// <summary>The text of the language; a text with only blanks is already null in a <see cref="LocalizedText"/>.</summary>
    private static string? Pick(LocalizedText text, CvLanguage language) =>
        language == CvLanguage.Vi ? text.Vi : text.En;
}
