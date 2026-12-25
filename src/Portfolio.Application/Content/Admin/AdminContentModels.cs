using Portfolio.Application.Errors;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content.Admin;

// The bodies of the admin write API (contract C5). Text in two languages is the object { vi, en } of the public API (schema Localized).

/// <summary>The state of each language of a project or a page: <c>draft</c> or <c>published</c>, and when it was first published.</summary>
public sealed record PublicationDto(string Vi, string En, DateTimeOffset? ViFirstPublishedAt, DateTimeOffset? EnFirstPublishedAt);

/// <summary>A figure of a project: a label in both languages, a value and its place in the list.</summary>
public sealed record ProjectMetricDto(Localized? Label, string? Value, int DisplayOrder);

/// <summary>The "running system" block of a case study; each part is Markdown in both languages.</summary>
public sealed record ProductionSystemDto(Localized? Scale, Localized? Architecture, Localized? TradeOffs, Localized? MeasuredResults);

public sealed record ProjectDto(
    Guid Id,
    string Slug,
    Localized Title,
    Localized Summary,
    Localized Body,
    PublicationDto Publication,
    Guid? CoverMediaId,
    DateTimeOffset? DeletedAt,
    int Version,
    DateTimeOffset UpdatedAt,
    bool Featured,
    string? RepositoryUrl,
    string? DemoUrl,
    IReadOnlyList<ProjectMetricDto> Metrics,
    IReadOnlyList<string> Tags,
    ProductionSystemDto ProductionSystem,
    Localized? CaseTitle = null,
    Localized? CaseLead = null,
    Localized? Place = null,
    PeriodDto? Period = null,
    FlowScenario? FlowScenario = null,
    ProjectShowcase? Showcase = null);

/// <summary>When a project was done: the first and the last month as <c>yyyy-MM</c>; no end means it goes on, no start means no period.</summary>
public sealed record PeriodDto(string? Start, string? End);

public sealed record ProjectListItem(
    Guid Id,
    string Slug,
    string Title,
    PublicationDto Publication,
    DateTimeOffset? DeletedAt,
    int Version,
    string? TitleVi = null,
    string? TitleEn = null);

/// <summary>A page of a list: a fixed 20 rows, in the order of the list (BR13.1).</summary>
public sealed record AdminPage<T>(IReadOnlyList<T> Items, int Page, int PageSize, long Total);

public sealed record SitePageDto(
    Guid Id,
    string Slug,
    Localized Title,
    Localized Body,
    PublicationDto Publication,
    int Version,
    DateTimeOffset UpdatedAt);

public sealed record SitePageListItem(Guid Id, string Slug, string Title, PublicationDto Publication, int Version);

public sealed record ProfileLinkDto(string Kind, string? Label, string Url, int DisplayOrder);

/// <summary>A hobby: an icon code of the closed list, a short sentence in both languages and its place.</summary>
public sealed record ProfileHobbyDto(string? Icon, Localized? Text, int DisplayOrder);

public sealed record ProfileDto(
    Guid Id,
    Localized FullName,
    Localized Headline,
    Localized Summary,
    IReadOnlyList<ProfileLinkDto> Links,
    Guid? AvatarMediaId,
    int Version,
    Localized? Statement = null,
    IReadOnlyList<ProfileHobbyDto>? Hobbies = null,
    ProfileShowcase? Showcase = null);

public sealed record ExperienceDto(
    Guid Id,
    string Kind,
    Localized Organization,
    Localized Role,
    string StartMonth,
    string? EndMonth,
    Localized Description,
    IReadOnlyList<Localized> Achievements,
    bool HideDates,
    int DisplayOrder,
    int Version);

public sealed record SkillDto(Guid Id, Localized Name, Localized Group, int DisplayOrder, int Version);

// Requests. Every field is nullable so a missing one is a validation error with a name, not a failed model binding.

/// <summary>
/// A save of a project. From <c>Featured</c> on, a field that is missing leaves what is stored as it is; an empty list or an empty
/// link clears it, so an older form that does not know these fields never wipes them.
/// </summary>
public sealed record ProjectRequest(
    string? Slug,
    Localized? Title,
    Localized? Summary,
    Localized? Body,
    Guid? CoverMediaId,
    bool? Featured = null,
    string? RepositoryUrl = null,
    string? DemoUrl = null,
    IReadOnlyList<ProjectMetricDto>? Metrics = null,
    IReadOnlyList<string>? Tags = null,
    ProductionSystemDto? ProductionSystem = null,
    Localized? CaseTitle = null,
    Localized? CaseLead = null,
    Localized? Place = null,
    PeriodDto? Period = null,
    FlowScenario? FlowScenario = null,
    bool? ClearFlowScenario = null,
    ProjectShowcase? Showcase = null);

public sealed record SitePageRequest(Localized? Title, Localized? Body);

public sealed record PublishRequest(IReadOnlyList<string>? Languages);

public sealed record ProfileRequest(
    Localized? FullName,
    Localized? Headline,
    Localized? Summary,
    IReadOnlyList<ProfileLinkDto>? Links,
    Guid? AvatarMediaId,
    Localized? Statement = null,
    IReadOnlyList<ProfileHobbyDto>? Hobbies = null,
    ProfileShowcase? Showcase = null);

public sealed record ExperienceRequest(
    string? Kind,
    Localized? Organization,
    Localized? Role,
    string? StartMonth,
    string? EndMonth,
    Localized? Description,
    IReadOnlyList<Localized>? Achievements,
    bool? HideDates = null);

public sealed record SkillRequest(Localized? Name, Localized? Group);

public sealed record OrderItem(Guid Id, int Version);

public sealed record OrderRequest(IReadOnlyList<OrderItem>? Items);

public sealed record PreviewRequest(string? Markdown);

public sealed record PreviewError(string Code, int Line, int Column, string? Component);

public sealed record PreviewResponse(string Html, IReadOnlyList<PreviewError> Errors);

/// <summary>What a write ended with; the API turns it into a status (contract C5, BR9).</summary>
public enum WriteStatus
{
    Ok,
    Created,
    Deleted,
    NotFound,
    MediaNotFound,
    VersionConflict,
    ProjectDeleted,
    ProjectNotDeleted,
    SlugTaken,
    Invalid,
}

/// <summary>
/// The outcome of a write: the item (<see cref="Value"/>), or what went wrong: the stored item for a version conflict
/// (<see cref="Current"/>), the errors of a validation, who holds the slug, or the languages still missing as warnings.
/// </summary>
public sealed record WriteResult<T>(
    WriteStatus Status,
    T? Value = default,
    object? Current = null,
    IReadOnlyList<FieldError>? Errors = null,
    SlugConflict? Conflict = null,
    IReadOnlyList<string>? Warnings = null)
{
    public bool Succeeded => Status is WriteStatus.Ok or WriteStatus.Created or WriteStatus.Deleted;
}

/// <summary>A project that is public in the answer of a write: the item and the warnings (a language still missing).</summary>
public sealed record PublishedResponse<T>(T Item, IReadOnlyList<string> Warnings);
