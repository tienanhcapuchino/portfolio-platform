using Portfolio.Domain.Media;

namespace Portfolio.Application.Media;

/// <summary>The records of the library in PostgreSQL (BR2, BR3). The files are in <see cref="IMediaStore"/>.</summary>
public interface IMediaRepository
{
    /// <summary>Newest first, with the usage count of every image from one grouped query (BR2.2, NFR13.5).</summary>
    Task<MediaPage> ListAsync(int page, int pageSize, CancellationToken cancellationToken);

    Task<MediaStats> StatsAsync(CancellationToken cancellationToken);

    Task<MediaItem> AddAsync(MediaAsset asset, CancellationToken cancellationToken);

    Task<MediaItem?> FindAsync(Guid id, CancellationToken cancellationToken);

    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// One transaction: lock the image row, count its usages, delete the record when there are none (BR3.4). The file
    /// is not touched here; the caller deletes it after this method returned.
    /// </summary>
    Task<MediaDeleteResult> DeleteAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Null when the image does not exist. Soft deleted projects are listed too, marked deleted (BR3.3).</summary>
    Task<IReadOnlyList<MediaUsageItem>?> ListUsagesAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Null when the image does not exist.</summary>
    Task<MediaItem?> UpdateAltAsync(Guid id, string? altVi, string? altEn, CancellationToken cancellationToken);

    /// <summary>The keys, of those given, that have a record (the orphan sweep keeps these, BR3.5).</summary>
    Task<IReadOnlySet<string>> KnownKeysAsync(IReadOnlyCollection<string> keys, CancellationToken cancellationToken);
}

/// <summary>The cover of a project, changed together with its usage row in one transaction (BR4, BR5).</summary>
public interface IProjectCoverRepository
{
    /// <summary>Projects that are not soft deleted (BR4.1, mockup A3a).</summary>
    Task<IReadOnlyList<ProjectOption>> ListOptionsAsync(CancellationToken cancellationToken);

    /// <summary>Locks the image, then the project (ADR-002). Checks the project before the image (contract C5c).</summary>
    Task<CoverChange> SetCoverAsync(Guid projectId, Guid mediaId, CancellationToken cancellationToken);

    /// <summary>Works for a soft deleted project too (BR5.3); NotFound only when the project does not exist.</summary>
    Task<CoverChange> RemoveCoverAsync(Guid projectId, CancellationToken cancellationToken);
}

/// <summary>
/// Contract C9: how Content tells the library where an image is used. The methods join the transaction that is open on
/// the same database context, so Content saves its own change and the usage together (ADR-002); a failure fails the save.
/// </summary>
public interface IMediaUsageRegistrar
{
    /// <summary>Replaces the list of images this item uses as its cover; calling it again is safe.</summary>
    Task RegisterAsync(IReadOnlyCollection<Guid> mediaIds, string usedByKind, Guid usedById, CancellationToken cancellationToken);

    /// <summary>Replaces the images this item uses in one role (cover, body or avatar) and no other role (BR10.1).</summary>
    Task RegisterAsync(IReadOnlyCollection<Guid> mediaIds, string usedByKind, Guid usedById, string role, CancellationToken cancellationToken);

    /// <summary>Removes every usage of this item (also when the item is deleted for good).</summary>
    Task UnregisterAsync(string usedByKind, Guid usedById, CancellationToken cancellationToken);

    /// <summary>The ids, of those given, that are not images of the library.</summary>
    Task<IReadOnlyList<Guid>> MissingAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);

    Task<IReadOnlyList<MediaUsageItem>> ListUsagesAsync(Guid mediaId, CancellationToken cancellationToken);

    /// <summary>
    /// Contract C9b: the public path, size and alt texts of the images given, in one query. An image that is not in the library is
    /// not in the result (U11: the favicon check and the size of a logo).
    /// </summary>
    Task<IReadOnlyList<MediaDimensions>> GetDimensionsAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);
}
