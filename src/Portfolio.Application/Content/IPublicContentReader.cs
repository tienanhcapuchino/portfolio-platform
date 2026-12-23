using Portfolio.Domain.Content;

namespace Portfolio.Application.Content;

/// <summary>
/// The read side of the public API. Every method reads only what is public at <c>now</c> (BR1.1,
/// BR1.3), in the order of BR4.1 and BR4.3, with the same <c>now</c> for one request. A failure of
/// the database is an exception, never an empty result.
/// </summary>
public interface IPublicContentReader
{
    Task<ProfileData> GetProfileAsync(CancellationToken cancellationToken);

    Task<IReadOnlyList<ProjectListRow>> ListProjectsAsync(DateTimeOffset now, CancellationToken cancellationToken);

    Task<IReadOnlyList<PostListRow>> ListPostsAsync(DateTimeOffset now, CancellationToken cancellationToken);

    /// <summary>Null when no public project has the slug, whatever the reason.</summary>
    Task<Project?> FindProjectAsync(string slug, DateTimeOffset now, CancellationToken cancellationToken);

    /// <summary>The alt text of a cover image; null when the image does not exist (U5).</summary>
    Task<CoverAlt?> FindCoverAltAsync(Guid mediaId, CancellationToken cancellationToken);

    /// <summary>Null when no public post has the slug, whatever the reason.</summary>
    Task<Post?> FindPostAsync(string slug, DateTimeOffset now, CancellationToken cancellationToken);

    /// <summary>Null when no public page has the slug, whatever the reason.</summary>
    Task<SitePage?> FindPageAsync(string slug, DateTimeOffset now, CancellationToken cancellationToken);
}

/// <summary>The profile, if there is one, with all experiences and skills in display order.</summary>
public sealed record ProfileData(
    Profile? Profile,
    IReadOnlyList<Experience> Experiences,
    IReadOnlyList<Skill> Skills);

/// <summary>
/// A row of the project list. It carries which languages exist (BR2.1) instead of the body, so the
/// list never loads the body column.
/// </summary>
public sealed record ProjectListRow(
    string Slug,
    DateTimeOffset PublishedAt,
    LocalizedText Title,
    LocalizedText Summary,
    IReadOnlyList<Tag> Tags,
    IReadOnlyList<ProjectMetric> Metrics,
    bool Featured,
    Guid? CoverMediaId,
    bool HasVietnamese,
    bool HasEnglish,
    string? CoverAltVi = null,
    string? CoverAltEn = null,
    LocalizedText? CaseTitle = null,
    LocalizedText? CaseLead = null,
    LocalizedText? Place = null,
    DateOnly? StartMonth = null,
    DateOnly? EndMonth = null,
    FlowScenario? FlowScenario = null,
    ProjectShowcase? Showcase = null);

/// <summary>The description of a cover image in both languages (empty when the owner wrote none, BR6.3).</summary>
public sealed record CoverAlt(string Vi, string En)
{
    public static CoverAlt Empty { get; } = new(string.Empty, string.Empty);
}

/// <summary>A row of the post list; see <see cref="ProjectListRow"/>.</summary>
public sealed record PostListRow(
    string Slug,
    DateTimeOffset PublishedAt,
    LocalizedText Title,
    LocalizedText Excerpt,
    IReadOnlyList<Tag> Tags,
    Guid? CoverMediaId,
    bool HasVietnamese,
    bool HasEnglish);
