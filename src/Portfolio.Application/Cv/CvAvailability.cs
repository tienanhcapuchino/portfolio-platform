using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>
/// The one place that decides whether a CV of a language can be made (PS14, PS36) and that picks
/// the language out of the stored data. The 404 of the PDF and the flag of the availability
/// endpoint both come from here, so they cannot disagree.
/// </summary>
public static class CvAvailability
{
    /// <summary>Null when the language cannot be made.</summary>
    public static CvData? Build(CvSource source, CvLanguage language)
    {
        ArgumentNullException.ThrowIfNull(source);

        var profile = source.Profile;
        var fullName = profile is null ? null : Pick(profile.FullName, language);
        var summary = profile is null ? null : Pick(profile.Summary, language);
        if (profile is null || fullName is null || summary is null)
        {
            return null;
        }

        var work = Experiences(source, ExperienceKind.Work, language);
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
            work,
            Experiences(source, ExperienceKind.Education, language),
            SkillGroups(source, language),
            Projects(source, language));
    }

    public static bool IsAvailable(CvSource source, CvLanguage language) => Build(source, language) is not null;

    private static List<CvExperience> Experiences(CvSource source, ExperienceKind kind, CvLanguage language)
    {
        var result = new List<CvExperience>();
        foreach (var item in source.Experiences.Where(experience => experience.Kind == kind))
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

    private static List<CvProject> Projects(CvSource source, CvLanguage language)
    {
        var result = new List<CvProject>();
        foreach (var item in source.PublicProjects)
        {
            // A project needs a title and a body in the language, like on the public site (BR2.1).
            var title = Pick(item.Title, language);
            var body = Pick(item.Body, language);
            if (title is null || body is null)
            {
                continue;
            }

            var summary = Pick(item.Summary, language);
            result.Add(new CvProject(
                title,
                summary,
                CvMarkdown.Bullets(body)
                    .Where(line => !string.Equals(line, summary?.Trim(), StringComparison.OrdinalIgnoreCase))
                    .ToList(),
                item.Tags.Select(tag => tag.Name).ToList(),
                item.DemoUrl));
        }

        return result;
    }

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
