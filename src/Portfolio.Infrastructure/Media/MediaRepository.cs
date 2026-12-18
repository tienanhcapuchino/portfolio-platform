using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// The records of the library through EF Core (BR2, BR3). A delete runs in one transaction that first locks the image row,
/// so an image that gets a usage at the same moment is never deleted (ADR-002, BR3.4).
/// </summary>
public sealed class MediaRepository(PortfolioDbContext context) : IMediaRepository
{
    public async Task<MediaPage> ListAsync(int page, int pageSize, CancellationToken cancellationToken)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(page, 1);
        ArgumentOutOfRangeException.ThrowIfLessThan(pageSize, 1);

        // The total, the page, the counts and the places are one snapshot: a save at the same moment cannot make them disagree.
        await using var snapshot = await BeginSnapshotAsync(cancellationToken);
        var total = await context.MediaAssets.CountAsync(cancellationToken);
        // The usage count of each image is a subquery of this one statement, not a query per image (NFR13.5).
        var rows = await context.MediaAssets.AsNoTracking()
            .OrderByDescending(asset => asset.UploadedAt).ThenByDescending(asset => asset.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(asset => new { Asset = asset, Usages = context.MediaUsages.Count(usage => usage.MediaId == asset.Id) })
            .ToListAsync(cancellationToken);
        // The places of the whole page come from one query for each kind of place, not from one query per image (NFR13.5).
        var places = await MediaQueries.UsagesOfAsync(context, rows.Select(row => row.Asset.Id).ToList(), cancellationToken);
        return new MediaPage(rows.Select(row => ToItem(row.Asset, row.Usages, PlacesOf(places, row.Asset.Id))).ToList(), page, pageSize, total);
    }

    /// <summary>A read-only snapshot for several reads; null (nothing to dispose) when the caller already holds a transaction.</summary>
    private async Task<IAsyncDisposable?> BeginSnapshotAsync(CancellationToken cancellationToken) =>
        context.Database.CurrentTransaction is null
            ? await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, cancellationToken)
            : null;

    public async Task<MediaStats> StatsAsync(CancellationToken cancellationToken)
    {
        var count = await context.MediaAssets.CountAsync(cancellationToken);
        var bytes = await context.MediaAssets.SumAsync(asset => (long?)asset.SizeBytes, cancellationToken) ?? 0;
        return new MediaStats(count, bytes);
    }

    public async Task<MediaItem> AddAsync(MediaAsset asset, CancellationToken cancellationToken)
    {
        context.MediaAssets.Add(asset);
        await context.SaveChangesAsync(cancellationToken);
        context.Entry(asset).State = EntityState.Detached;
        return ToItem(asset, 0, []);
    }

    public async Task<MediaItem?> FindAsync(Guid id, CancellationToken cancellationToken)
    {
        await using var snapshot = await BeginSnapshotAsync(cancellationToken);
        var row = await context.MediaAssets.AsNoTracking()
            .Where(asset => asset.Id == id)
            .Select(asset => new { Asset = asset, Usages = context.MediaUsages.Count(usage => usage.MediaId == asset.Id) })
            .SingleOrDefaultAsync(cancellationToken);
        if (row is null)
        {
            return null;
        }

        var places = await MediaQueries.UsagesOfAsync(context, [id], cancellationToken);
        return ToItem(row.Asset, row.Usages, PlacesOf(places, id));
    }

    public Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken) =>
        context.MediaAssets.AnyAsync(asset => asset.Id == id, cancellationToken);

    public async Task<MediaDeleteResult> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var asset = await context.MediaAssets
            .FromSqlInterpolated($"SELECT * FROM media WHERE id = {id} FOR UPDATE")
            .AsTracking()
            .SingleOrDefaultAsync(cancellationToken);
        if (asset is null)
        {
            return new MediaDeleteResult(MediaDeleteStatus.NotFound, null, []);
        }

        var inUse = await context.MediaUsages.AnyAsync(usage => usage.MediaId == id, cancellationToken)
            || await context.Projects.IgnoreQueryFilters().AnyAsync(project => project.CoverMediaId == id, cancellationToken);
        if (inUse)
        {
            return new MediaDeleteResult(MediaDeleteStatus.InUse, null, await MediaQueries.UsagesOfAsync(context, id, cancellationToken));
        }

        try
        {
            context.MediaAssets.Remove(asset);
            await context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation })
        {
            // The database refuses a delete of a used image even if a code path missed the check above (BR3.2).
            context.ChangeTracker.Clear();
            return new MediaDeleteResult(MediaDeleteStatus.InUse, null, await MediaQueries.UsagesOfAsync(context, id, cancellationToken));
        }

        return new MediaDeleteResult(MediaDeleteStatus.Deleted, asset.StorageKey, []);
    }

    public async Task<IReadOnlyList<MediaUsageItem>?> ListUsagesAsync(Guid id, CancellationToken cancellationToken) =>
        await ExistsAsync(id, cancellationToken) ? await MediaQueries.UsagesOfAsync(context, id, cancellationToken) : null;

    public async Task<MediaItem?> UpdateAltAsync(Guid id, string? altVi, string? altEn, CancellationToken cancellationToken)
    {
        var asset = await context.MediaAssets.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (asset is null)
        {
            return null;
        }

        asset.SetAlt(altVi, altEn);
        await context.SaveChangesAsync(cancellationToken);
        context.Entry(asset).State = EntityState.Detached;
        return await FindAsync(id, cancellationToken);
    }

    public async Task<IReadOnlySet<string>> KnownKeysAsync(IReadOnlyCollection<string> keys, CancellationToken cancellationToken)
    {
        var known = await context.MediaAssets.AsNoTracking()
            .Where(asset => keys.Contains(asset.StorageKey))
            .Select(asset => asset.StorageKey)
            .ToListAsync(cancellationToken);
        return known.ToHashSet(StringComparer.Ordinal);
    }

    private static IReadOnlyList<MediaUsageItem> PlacesOf(IReadOnlyDictionary<Guid, IReadOnlyList<MediaUsageItem>> places, Guid id) =>
        places.TryGetValue(id, out var found) ? found : [];

    private static MediaItem ToItem(MediaAsset asset, int usageCount, IReadOnlyList<MediaUsageItem> usages) =>
        new(
            asset.Id,
            asset.FileName,
            asset.PublicPath,
            asset.ContentType,
            asset.SizeBytes,
            asset.Width,
            asset.Height,
            asset.AltVi,
            asset.AltEn,
            asset.UploadedAt,
            usageCount,
            usages);
}

internal static class MediaQueries
{
    /// <summary>
    /// Where an image is used, each place once even when it uses the image in more than one role (BR10.4). The project of a usage is
    /// read with soft deleted ones too (BR3.3); pages and the profile are listed as well (U6).
    /// </summary>
    public static async Task<IReadOnlyList<MediaUsageItem>> UsagesOfAsync(PortfolioDbContext context, Guid mediaId, CancellationToken cancellationToken)
    {
        var places = await UsagesOfAsync(context, [mediaId], cancellationToken);
        return places.TryGetValue(mediaId, out var found) ? found : [];
    }

    /// <summary>
    /// The same for several images at once (a page of the library): one query for the projects, one for the pages, one for the
    /// profile and one for the branding settings, whatever the number of images. An image with no place is not in the result.
    /// </summary>
    public static async Task<IReadOnlyDictionary<Guid, IReadOnlyList<MediaUsageItem>>> UsagesOfAsync(
        PortfolioDbContext context,
        IReadOnlyCollection<Guid> mediaIds,
        CancellationToken cancellationToken)
    {
        if (mediaIds.Count == 0)
        {
            return new Dictionary<Guid, IReadOnlyList<MediaUsageItem>>();
        }

        var projects = await (
            from usage in context.MediaUsages.AsNoTracking()
            where mediaIds.Contains(usage.MediaId) && usage.UsedByKind == MediaUsageKinds.Project
            join project in context.Projects.IgnoreQueryFilters().AsNoTracking() on usage.UsedById equals project.Id
            select new { usage.MediaId, project.Id, Title = project.Title.Vi ?? project.Title.En ?? project.Slug, Deleted = project.DeletedAt != null })
            .Distinct()
            .ToListAsync(cancellationToken);
        var pages = await (
            from usage in context.MediaUsages.AsNoTracking()
            where mediaIds.Contains(usage.MediaId) && usage.UsedByKind == MediaUsageKinds.SitePage
            join page in context.SitePages.AsNoTracking() on usage.UsedById equals page.Id
            select new { usage.MediaId, page.Id, Title = page.Title.Vi ?? page.Title.En ?? page.Slug })
            .Distinct()
            .ToListAsync(cancellationToken);
        var profiles = await (
            from usage in context.MediaUsages.AsNoTracking()
            where mediaIds.Contains(usage.MediaId) && usage.UsedByKind == MediaUsageKinds.Profile
            join profile in context.Profiles.AsNoTracking() on usage.UsedById equals profile.Id
            select new { usage.MediaId, profile.Id, Title = profile.FullName.Vi ?? profile.FullName.En ?? "Profile" })
            .Distinct()
            .ToListAsync(cancellationToken);
        // The branding settings (U11): one place whose row is the usage row itself, so the list agrees with what blocks the delete.
        var settingsRows = await context.MediaUsages.AsNoTracking()
            .Where(usage => mediaIds.Contains(usage.MediaId) && usage.UsedByKind == MediaUsageKinds.SiteSettings)
            .Select(usage => new { usage.MediaId, usage.UsedById, usage.Role })
            .ToListAsync(cancellationToken);

        return mediaIds.Distinct().ToDictionary(
            mediaId => mediaId,
            mediaId => (IReadOnlyList<MediaUsageItem>)projects.Where(row => row.MediaId == mediaId)
                .OrderBy(row => row.Title, StringComparer.Ordinal).ThenBy(row => row.Id)
                .Select(row => new MediaUsageItem(MediaUsageKinds.Project, row.Id, row.Title, row.Deleted))
                .Concat(pages.Where(row => row.MediaId == mediaId)
                    .OrderBy(row => row.Title, StringComparer.Ordinal)
                    .Select(row => new MediaUsageItem(MediaUsageKinds.SitePage, row.Id, row.Title, false)))
                .Concat(profiles.Where(row => row.MediaId == mediaId)
                    .Select(row => new MediaUsageItem(MediaUsageKinds.Profile, row.Id, row.Title, false)))
                .Concat(SettingsPlaces(settingsRows.Where(row => row.MediaId == mediaId).Select(row => (row.UsedById, row.Role))))
                .ToList());
    }

    /// <summary>
    /// The place of an image in the branding settings: one item for the settings, whose title names the roles (logo, favicon) the
    /// image has there, so the library can say "Cài đặt giao diện" and the role (BR22.5).
    /// </summary>
    private static IEnumerable<MediaUsageItem> SettingsPlaces(IEnumerable<(Guid UsedById, string Role)> rows) =>
        rows.GroupBy(row => row.UsedById)
            .OrderBy(group => group.Key)
            .Select(group => new MediaUsageItem(
                MediaUsageKinds.SiteSettings,
                group.Key,
                string.Join(", ", group.Select(row => row.Role).Distinct(StringComparer.Ordinal).OrderBy(role => role, StringComparer.Ordinal)),
                false));
}
