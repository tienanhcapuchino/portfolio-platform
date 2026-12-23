using System.Globalization;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content;

/// <summary>
/// Turns stored content into public responses. A language that does not exist for an item (BR2.1)
/// is null in every bilingual field of it, the summary, the running-system block and the metric
/// labels included, and the other language keeps exactly what is stored (BR2.2). The API never
/// puts one language in place of the other.
/// </summary>
public static class PublicContentMapper
{
    public static ProfilePageResponse ToResponse(ProfileData data)
    {
        ArgumentNullException.ThrowIfNull(data);
        return new ProfilePageResponse(
            data.Profile is { } profile ? ToResponse(profile) : null,
            data.Experiences.Select(ToResponse).ToList(),
            data.Skills.Select(skill => new SkillResponse(Stored(skill.Name), Stored(skill.Group))).ToList());
    }

    public static ProjectSummary ToSummary(ProjectListRow row)
    {
        ArgumentNullException.ThrowIfNull(row);
        var languages = new Languages(row.HasVietnamese, row.HasEnglish);
        return new ProjectSummary(
            row.Slug,
            row.PublishedAt,
            languages.Pick(row.Title),
            languages.Pick(row.Summary),
            TagNames(row.Tags),
            Metrics(row.Metrics, languages),
            row.Featured,
            Image(row.CoverMediaId, row.CoverAltVi, row.CoverAltEn),
            languages.Available(),
            languages.Pick(row.CaseTitle ?? LocalizedText.Empty),
            languages.Pick(row.CaseLead ?? LocalizedText.Empty),
            languages.Pick(row.Place ?? LocalizedText.Empty),
            PeriodOf(row.StartMonth, row.EndMonth),
            row.Featured ? row.FlowScenario?.ForLanguages(languages.Vietnamese, languages.English) : null,
            row.Showcase?.ForLanguages(languages.Vietnamese, languages.English));
    }

    /// <param name="coverAlt">The alt text of the cover image, when the project has one.</param>
    /// <param name="now">The time of the request: a scheduled item whose time has come is shown in the languages it has.</param>
    public static ProjectDetail ToDetail(Project project, CoverAlt? coverAlt = null, DateTimeOffset? now = null)
    {
        ArgumentNullException.ThrowIfNull(project);
        var languages = new Languages(project.IsShownIn(ContentLanguage.Vi, now), project.IsShownIn(ContentLanguage.En, now));
        var block = project.ProductionSystem;
        return new ProjectDetail(
            project.Slug,
            PublishedAt(project),
            languages.Pick(project.Title),
            languages.Pick(project.Summary),
            TagNames(project.Tags),
            Metrics(project.Metrics, languages),
            project.Featured,
            Image(project.CoverMediaId, coverAlt?.Vi, coverAlt?.En),
            languages.Pick(project.Body),
            new ProductionSystemResponse(
                languages.Pick(block.Scale),
                languages.Pick(block.Architecture),
                languages.Pick(block.TradeOffs),
                languages.Pick(block.MeasuredResults)),
            project.RepositoryUrl,
            project.DemoUrl,
            languages.Available(),
            languages.Pick(project.Place),
            PeriodOf(project.StartMonth, project.EndMonth),
            project.FlowScenario?.ForLanguages(languages.Vietnamese, languages.English),
            project.Showcase?.ForLanguages(languages.Vietnamese, languages.English));
    }

    public static PostSummary ToSummary(PostListRow row)
    {
        ArgumentNullException.ThrowIfNull(row);
        var languages = new Languages(row.HasVietnamese, row.HasEnglish);
        return new PostSummary(
            row.Slug,
            row.PublishedAt,
            languages.Pick(row.Title),
            languages.Pick(row.Excerpt),
            TagNames(row.Tags),
            NoImage);
    }

    public static PostDetail ToDetail(Post post)
    {
        ArgumentNullException.ThrowIfNull(post);
        var languages = new Languages(post.HasVietnamese, post.HasEnglish);
        return new PostDetail(
            post.Slug,
            PublishedAt(post),
            languages.Pick(post.Title),
            languages.Pick(post.Excerpt),
            TagNames(post.Tags),
            NoImage,
            languages.Pick(post.Body));
    }

    public static SitePageDetail ToDetail(SitePage page, DateTimeOffset? now = null)
    {
        ArgumentNullException.ThrowIfNull(page);
        var languages = new Languages(page.IsShownIn(ContentLanguage.Vi, now), page.IsShownIn(ContentLanguage.En, now));
        return new SitePageDetail(
            page.Slug,
            PublishedAt(page),
            page.UpdatedAt,
            languages.Pick(page.Title),
            languages.Pick(page.Body),
            languages.Available());
    }

    private static ProfileResponse ToResponse(Profile profile) =>
        new(
            Stored(profile.FullName),
            Stored(profile.Headline),
            Stored(profile.Summary),
            profile.Links
                .OrderBy(link => link.DisplayOrder)
                .Select(link => new LinkResponse(KindName(link.Kind), link.Label, link.Url))
                .ToList(),
            Image(profile.AvatarMediaId, profile.FullName.Vi, profile.FullName.En),
            Stored(profile.Statement),
            profile.Hobbies
                .OrderBy(hobby => hobby.DisplayOrder)
                .Select(hobby => new HobbyResponse(hobby.Icon, Stored(hobby.Text)))
                .ToList(),
            profile.Showcase?.Normalized());

    private static ExperienceResponse ToResponse(Experience experience) =>
        new(
            experience.Kind.ToString().ToLowerInvariant(),
            Stored(experience.Organization),
            Stored(experience.Role),
            Month(experience.StartMonth),
            experience.EndMonth is { } end ? Month(end) : null,
            Stored(experience.Description),
            experience.Achievements.Select(Stored).ToList(),
            experience.HideDates);

    private static PeriodResponse? PeriodOf(DateOnly? start, DateOnly? end) =>
        start is { } first ? new PeriodResponse(Month(first), end is { } last ? Month(last) : null) : null;

    private static string KindName(ProfileLinkKind kind) => kind.ToString().ToLowerInvariant();

    private static string Month(DateOnly month) => month.ToString("yyyy-MM", CultureInfo.InvariantCulture);

    private static Localized Stored(LocalizedText text) => new(text.Vi, text.En);

    private static DateTimeOffset PublishedAt(PublishableContent item) =>
        item.EffectiveDate() ?? throw new InvalidOperationException("A public item has a publication date.");

    private static List<string> TagNames(IReadOnlyList<Tag> tags) =>
        tags.OrderBy(tag => tag.DisplayOrder).Select(tag => tag.Name).ToList();

    private static List<MetricResponse> Metrics(IReadOnlyList<ProjectMetric> metrics, Languages languages) =>
        metrics
            .OrderBy(metric => metric.DisplayOrder)
            .Select(metric => new MetricResponse(languages.Pick(metric.Label), metric.Value))
            .ToList();

    // Posts get their images in a later Unit (U7); a project has a cover and the profile has an avatar.
    private static ImageResponse? NoImage => null;

    /// <summary>
    /// The public image of a project cover or of the profile avatar (BR6.3): the path comes from the image id, the alt text is always an object with both
    /// languages and is empty when none was written, so the web falls back to the project name.
    /// </summary>
    private static ImageResponse? Image(Guid? mediaId, string? altVi, string? altEn) =>
        mediaId is { } id
            ? new ImageResponse(Portfolio.Domain.Media.MediaAsset.PublicPathOf(id), new Localized(altVi ?? string.Empty, altEn ?? string.Empty))
            : null;

    private readonly record struct Languages(bool Vietnamese, bool English)
    {
        public Localized Pick(LocalizedText text) =>
            new(Vietnamese ? text.Vi : null, English ? text.En : null);

        /// <summary>The languages that are shown, in the order vi, en (contract C1u); the public read never returns an item with none.</summary>
        public IReadOnlyList<string> Available() =>
            new[] { Vietnamese ? "vi" : null, English ? "en" : null }.OfType<string>().ToList();
    }
}
