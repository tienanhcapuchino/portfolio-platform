using Portfolio.Application.Errors;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content.Admin;

/// <summary>
/// One write in one transaction. The row of the item is locked when the scope opens (a project before its images, ADR-002), so
/// two saves of one item run one after the other and the version check is exact. Nothing is stored until
/// <see cref="CommitAsync"/>; disposing the scope without it undoes everything.
/// </summary>
public interface IContentScope<T> : IAsyncDisposable
    where T : ContentEntity
{
    /// <summary>The locked item, or null when it does not exist.</summary>
    T? Entity { get; }

    void Add(T entity);

    Task CommitAsync(CancellationToken cancellationToken);
}

/// <summary>A save of an item hit the unique index of its slug (a race with another save).</summary>
public sealed class SlugTakenException() : Exception("The slug was taken by another save.");

public interface IProjectScope : IContentScope<Project>
{
    /// <summary>Who holds the slug other than this item, also in the trash (BR1.6).</summary>
    Task<SlugConflict?> FindSlugConflictAsync(string slug, CancellationToken cancellationToken);

    /// <summary>The ids, of those given, that are not images of the library (BR4.7).</summary>
    Task<IReadOnlyList<Guid>> MissingMediaAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);

    /// <summary>Sets or clears the cover and its usage row, the same code as the cover endpoint of the library (BR10.3). False when the image is gone.</summary>
    Task<bool> SetCoverAsync(Guid? mediaId, CancellationToken cancellationToken);

    /// <summary>Replaces the usage rows of the images inside the text (role body) and no others (BR10.1).</summary>
    Task SetBodyUsagesAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);

    /// <summary>Erases the project and every usage row of it (BR3.4).</summary>
    Task ErasePermanentlyAsync(CancellationToken cancellationToken);
}

public interface IProjectAdminRepository
{
    Task<AdminPage<ProjectListItem>> ListAsync(bool trash, int page, CancellationToken cancellationToken);

    /// <summary>Also a project in the trash; null when it does not exist.</summary>
    Task<Project?> FindAsync(Guid id, CancellationToken cancellationToken);

    Task<IProjectScope> OpenAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>A scope without an item, for a create.</summary>
    Task<IProjectScope> OpenNewAsync(CancellationToken cancellationToken);
}

public interface ISitePageScope : IContentScope<SitePage>
{
    Task<IReadOnlyList<Guid>> MissingMediaAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);

    Task SetBodyUsagesAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);
}

public interface ISitePageAdminRepository
{
    Task<IReadOnlyList<SitePageListItem>> ListAsync(CancellationToken cancellationToken);

    Task<SitePage?> FindAsync(Guid id, CancellationToken cancellationToken);

    Task<ISitePageScope> OpenAsync(Guid id, CancellationToken cancellationToken);
}

public interface IProfileScope : IContentScope<Profile>
{
    Task<IReadOnlyList<Guid>> MissingMediaAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);

    /// <summary>Replaces the usage row with role avatar (BR5.4).</summary>
    Task SetAvatarUsageAsync(Guid? mediaId, CancellationToken cancellationToken);
}

public interface IProfileAdminRepository
{
    /// <summary>The one profile, or null before it is created.</summary>
    Task<Profile?> GetAsync(CancellationToken cancellationToken);

    Task<IProfileScope> OpenAsync(CancellationToken cancellationToken);
}

public interface IExperienceScope : IContentScope<Experience>
{
    /// <summary>Every experience, locked, in display order; for the reorder (BR6.4).</summary>
    IReadOnlyList<Experience> All { get; }

    /// <summary>The position after the last one, read under the lock of the list (BR6.1).</summary>
    int NextDisplayOrder { get; }

    void Remove(Experience entity);
}

public interface IExperienceAdminRepository
{
    Task<IReadOnlyList<Experience>> ListAsync(CancellationToken cancellationToken);

    Task<Experience?> FindAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Locks the item (<paramref name="id"/>) or the whole list (null), which a create and a reorder need.</summary>
    Task<IExperienceScope> OpenAsync(Guid? id, bool lockList, CancellationToken cancellationToken);
}

public interface ISkillScope : IContentScope<Skill>
{
    int NextDisplayOrder { get; }

    void Remove(Skill entity);
}

public interface ISkillAdminRepository
{
    Task<AdminPage<Skill>> ListAsync(int page, CancellationToken cancellationToken);

    Task<Skill?> FindAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Locks the item, or the list for a create (null id), so two creates never share a position.</summary>
    Task<ISkillScope> OpenAsync(Guid? id, CancellationToken cancellationToken);
}
