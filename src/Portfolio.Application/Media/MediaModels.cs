namespace Portfolio.Application.Media;

/// <summary>
/// An image of the library as the admin API returns it (schema <c>MediaAsset</c>, contract C6). <c>Usages</c> names each place
/// that uses it once (a project, a policy page or the profile), so the library can link to them; <c>UsageCount</c> counts the usage rows.
/// </summary>
public sealed record MediaItem(
    Guid Id,
    string FileName,
    string PublicPath,
    string ContentType,
    long SizeBytes,
    int Width,
    int Height,
    string AltVi,
    string AltEn,
    DateTimeOffset UploadedAt,
    int UsageCount,
    IReadOnlyList<MediaUsageItem> Usages);

/// <summary>One page of the library, newest first (BR2.2).</summary>
public sealed record MediaPage(IReadOnlyList<MediaItem> Items, int Page, int PageSize, int Total);

/// <summary>A place that uses an image: <c>{ kind, id, title, deleted }</c> (contract C6, C9).</summary>
public sealed record MediaUsageItem(string Kind, Guid Id, string Title, bool Deleted);

/// <summary>
/// What a consumer in the process needs to show an image without loading the record (contract C9b): the public path, the size and the
/// alt text of each language. Empty alt text is an empty string, as the library stores it.
/// </summary>
public sealed record MediaDimensions(Guid Id, string PublicPath, int Width, int Height, string AltVi, string AltEn);

/// <summary>A project that can get a cover: <c>{ id, title, coverMediaId }</c> (contract C5c).</summary>
public sealed record ProjectOption(Guid Id, string Title, Guid? CoverMediaId);

/// <summary>The body of <c>PUT /api/admin/projects/{id}/cover</c>.</summary>
public sealed record SetCoverRequest(Guid? MediaId);

/// <summary>The answer of <c>PUT /api/admin/projects/{id}/cover</c>.</summary>
public sealed record CoverResponse(Guid ProjectId, Guid CoverMediaId);

/// <summary>The body of <c>PUT /api/admin/media/{id}/alt</c> (BR7.1).</summary>
public sealed record SetAltRequest(string? AltVi, string? AltEn);

public enum MediaDeleteStatus
{
    Deleted,
    NotFound,
    InUse,
}

/// <summary>The result of deleting an image inside one transaction (BR3.4).</summary>
public sealed record MediaDeleteResult(MediaDeleteStatus Status, string? StorageKey, IReadOnlyList<MediaUsageItem> Usages);

public enum CoverStatus
{
    Changed,
    Unchanged,
    ProjectNotFound,
    ProjectDeleted,
    MediaNotFound,
}

/// <summary>The result of setting or removing a cover (BR4, BR5).</summary>
public sealed record CoverChange(CoverStatus Status, string? ProjectSlug, Guid? PreviousMediaId);

/// <summary>The totals behind the 2 GB ceiling and the metrics (NFR13.4, NFR13.11).</summary>
public sealed record MediaStats(int Count, long TotalBytes);
