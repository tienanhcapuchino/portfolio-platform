using Portfolio.Domain.Content;

namespace Portfolio.Application.Content;

// The bodies of the public API (BR4.4). Every key always exists: a missing value is null, an empty
// list is an empty array. Nothing here carries an identifier, a version, a status or an audit time.

/// <summary>A text in both languages; each is a string or null. The schema <c>Localized</c>.</summary>
public sealed record Localized(string? Vi, string? En)
{
    public static Localized None { get; } = new(null, null);
}

/// <summary>An image of the media library: the public path and the alt text in both languages (only the project cover has one so far).</summary>
public sealed record ImageResponse(string PublicPath, Localized Alt);

public sealed record LinkResponse(string Kind, string? Label, string Url);

public sealed record ExperienceResponse(
    string Kind,
    Localized Organization,
    Localized Role,
    string StartMonth,
    string? EndMonth,
    Localized Description,
    IReadOnlyList<Localized> Achievements,
    bool HideDates);

public sealed record SkillResponse(Localized Name, Localized Group);

public sealed record ProfileResponse(
    Localized FullName,
    Localized Headline,
    Localized Summary,
    IReadOnlyList<LinkResponse> Links,
    ImageResponse? Avatar,
    Localized? Statement = null,
    IReadOnlyList<HobbyResponse>? Hobbies = null,
    ProfileShowcase? Showcase = null);

/// <summary>A hobby of the "outside work" section: an icon code of the closed list and a sentence.</summary>
public sealed record HobbyResponse(string Icon, Localized Text);

/// <summary>When a project was done: months as <c>yyyy-MM</c>; no end means it goes on.</summary>
public sealed record PeriodResponse(string Start, string? End);

/// <summary>The profile page: the profile (null before the owner has made one), experiences and skills.</summary>
public sealed record ProfilePageResponse(
    ProfileResponse? Profile,
    IReadOnlyList<ExperienceResponse> Experiences,
    IReadOnlyList<SkillResponse> Skills);

public sealed record MetricResponse(Localized Label, string Value);

public sealed record ProjectSummary(
    string Slug,
    DateTimeOffset PublishedAt,
    Localized Title,
    Localized Summary,
    IReadOnlyList<string> Tags,
    IReadOnlyList<MetricResponse> Metrics,
    bool Featured,
    ImageResponse? Cover,
    IReadOnlyList<string> AvailableLanguages,
    Localized? CaseTitle = null,
    Localized? CaseLead = null,
    Localized? Place = null,
    PeriodResponse? Period = null,
    FlowScenario? Flow = null,
    ProjectShowcase? Showcase = null);

/// <summary>The "running system" block of a case study.</summary>
public sealed record ProductionSystemResponse(
    Localized Scale,
    Localized Architecture,
    Localized TradeOffs,
    Localized MeasuredResults);

public sealed record ProjectDetail(
    string Slug,
    DateTimeOffset PublishedAt,
    Localized Title,
    Localized Summary,
    IReadOnlyList<string> Tags,
    IReadOnlyList<MetricResponse> Metrics,
    bool Featured,
    ImageResponse? Cover,
    Localized Body,
    ProductionSystemResponse ProductionSystemBlock,
    string? RepositoryUrl,
    string? DemoUrl,
    IReadOnlyList<string> AvailableLanguages,
    Localized? Place = null,
    PeriodResponse? Period = null,
    FlowScenario? Flow = null,
    ProjectShowcase? Showcase = null);

public sealed record PostSummary(
    string Slug,
    DateTimeOffset PublishedAt,
    Localized Title,
    Localized Excerpt,
    IReadOnlyList<string> Tags,
    ImageResponse? Cover);

public sealed record PostDetail(
    string Slug,
    DateTimeOffset PublishedAt,
    Localized Title,
    Localized Excerpt,
    IReadOnlyList<string> Tags,
    ImageResponse? Cover,
    Localized Body);

/// <summary>A static page such as the privacy policy.</summary>
public sealed record SitePageDetail(
    string Slug,
    DateTimeOffset PublishedAt,
    DateTimeOffset UpdatedAt,
    Localized Title,
    Localized Body,
    IReadOnlyList<string> AvailableLanguages);
