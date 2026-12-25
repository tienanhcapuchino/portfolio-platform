using System.Globalization;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content.Admin;

/// <summary>Turns stored content into the bodies of the admin write API. Every language is shown as stored, never filled from the other.</summary>
public static class AdminContentMapper
{
    public static PublicationDto ToDto(PublicationByLanguage publication)
    {
        ArgumentNullException.ThrowIfNull(publication);
        return new PublicationDto(
            Name(publication.ViVisible),
            Name(publication.EnVisible),
            publication.ViFirstPublishedAt,
            publication.EnFirstPublishedAt);
    }

    public static ProjectDto ToDto(Project project)
    {
        ArgumentNullException.ThrowIfNull(project);
        return new ProjectDto(
            project.Id,
            project.Slug,
            Stored(project.Title),
            Stored(project.Summary),
            Stored(project.Body),
            ToDto(project.Publication),
            project.CoverMediaId,
            project.DeletedAt,
            project.Version,
            project.UpdatedAt,
            project.Featured,
            project.RepositoryUrl,
            project.DemoUrl,
            project.Metrics
                .OrderBy(metric => metric.DisplayOrder)
                .Select(metric => new ProjectMetricDto(Stored(metric.Label), metric.Value, metric.DisplayOrder))
                .ToList(),
            project.Tags.OrderBy(tag => tag.DisplayOrder).Select(tag => tag.Name).ToList(),
            new ProductionSystemDto(
                Stored(project.ProductionSystem.Scale),
                Stored(project.ProductionSystem.Architecture),
                Stored(project.ProductionSystem.TradeOffs),
                Stored(project.ProductionSystem.MeasuredResults)),
            Stored(project.CaseTitle),
            Stored(project.CaseLead),
            Stored(project.Place),
            PeriodOf(project.StartMonth, project.EndMonth),
            project.FlowScenario,
            project.Showcase);
    }

    private static PeriodDto? PeriodOf(DateOnly? start, DateOnly? end) =>
        start is null && end is null ? null : new PeriodDto(start is { } first ? Month(first) : null, end is { } last ? Month(last) : null);

    public static SitePageDto ToDto(SitePage page)
    {
        ArgumentNullException.ThrowIfNull(page);
        return new SitePageDto(page.Id, page.Slug, Stored(page.Title), Stored(page.Body), ToDto(page.Publication), page.Version, page.UpdatedAt);
    }

    public static ProfileDto ToDto(Profile profile)
    {
        ArgumentNullException.ThrowIfNull(profile);
        return new ProfileDto(
            profile.Id,
            Stored(profile.FullName),
            Stored(profile.Headline),
            Stored(profile.Summary),
            profile.Links.OrderBy(link => link.DisplayOrder)
                .Select(link => new ProfileLinkDto(link.Kind.ToString().ToLowerInvariant(), link.Label, link.Url, link.DisplayOrder))
                .ToList(),
            profile.AvatarMediaId,
            profile.Version,
            Stored(profile.Statement),
            profile.Hobbies.OrderBy(hobby => hobby.DisplayOrder).Select(hobby => new ProfileHobbyDto(hobby.Icon, Stored(hobby.Text), hobby.DisplayOrder)).ToList(),
            profile.Showcase);
    }

    public static ExperienceDto ToDto(Experience experience)
    {
        ArgumentNullException.ThrowIfNull(experience);
        return new ExperienceDto(
            experience.Id,
            experience.Kind.ToString().ToLowerInvariant(),
            Stored(experience.Organization),
            Stored(experience.Role),
            Month(experience.StartMonth),
            experience.EndMonth is { } end ? Month(end) : null,
            Stored(experience.Description),
            experience.Achievements.Select(Stored).ToList(),
            experience.HideDates,
            experience.DisplayOrder,
            experience.Version);
    }

    public static SkillDto ToDto(Skill skill)
    {
        ArgumentNullException.ThrowIfNull(skill);
        return new SkillDto(skill.Id, Stored(skill.Name), Stored(skill.Group), skill.DisplayOrder, skill.Version);
    }

    public static string Title(LocalizedText title, string slug) => title.Vi ?? title.En ?? slug;

    public static Localized Stored(LocalizedText text) => new(text.Vi, text.En);

    public static LocalizedText ToText(Localized? text) => text is null ? LocalizedText.Empty : new LocalizedText(text.Vi, text.En);

    private static string Name(LanguageVisibility state) => state == LanguageVisibility.Published ? "published" : "draft";

    private static string Month(DateOnly month) => month.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
