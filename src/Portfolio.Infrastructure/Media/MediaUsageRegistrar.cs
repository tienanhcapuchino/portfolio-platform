using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// Contract C9 on the context of the caller: Content uses it inside its own save transaction, so a usage and the change that
/// needs it are saved or lost together (ADR-002). The methods do not open a transaction of their own. A write replaces only the rows
/// of its own role (cover, body, avatar, and for the branding settings logo and favicon) and never those of another (BR10.1, BR22.5).
/// </summary>
public sealed class MediaUsageRegistrar(PortfolioDbContext context) : IMediaUsageRegistrar
{
    public Task RegisterAsync(IReadOnlyCollection<Guid> mediaIds, string usedByKind, Guid usedById, CancellationToken cancellationToken) =>
        RegisterAsync(mediaIds, usedByKind, usedById, MediaUsageRoles.Cover, cancellationToken);

    public async Task RegisterAsync(IReadOnlyCollection<Guid> mediaIds, string usedByKind, Guid usedById, string role, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(mediaIds);
        ArgumentException.ThrowIfNullOrWhiteSpace(usedByKind);
        ArgumentException.ThrowIfNullOrWhiteSpace(role);

        // Replace the whole list of this role, so calling it twice leaves the same rows (idempotent).
        await context.MediaUsages
            .Where(usage => usage.UsedByKind == usedByKind && usage.UsedById == usedById && usage.Role == role)
            .ExecuteDeleteAsync(cancellationToken);

        // ExecuteDelete does not tell the change tracker: forget the rows of an earlier call on this same context.
        foreach (var entry in context.ChangeTracker.Entries<MediaUsage>()
                     .Where(entry => entry.Entity.UsedByKind == usedByKind && entry.Entity.UsedById == usedById && entry.Entity.Role == role)
                     .ToList())
        {
            entry.State = EntityState.Detached;
        }

        foreach (var mediaId in mediaIds.Distinct())
        {
            context.MediaUsages.Add(MediaUsage.Create(mediaId, usedByKind, usedById, role));
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    public async Task UnregisterAsync(string usedByKind, Guid usedById, CancellationToken cancellationToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(usedByKind);
        await context.MediaUsages
            .Where(usage => usage.UsedByKind == usedByKind && usage.UsedById == usedById)
            .ExecuteDeleteAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Guid>> MissingAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(mediaIds);
        var found = await context.MediaAssets.AsNoTracking()
            .Where(asset => mediaIds.Contains(asset.Id))
            .Select(asset => asset.Id)
            .ToListAsync(cancellationToken);
        return mediaIds.Distinct().Except(found).ToList();
    }

    public Task<IReadOnlyList<MediaUsageItem>> ListUsagesAsync(Guid mediaId, CancellationToken cancellationToken) =>
        MediaQueries.UsagesOfAsync(context, mediaId, cancellationToken);

    public async Task<IReadOnlyList<MediaDimensions>> GetDimensionsAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(mediaIds);
        if (mediaIds.Count == 0)
        {
            return [];
        }

        // One WHERE id IN query whatever the number of images; the public path is derived from the id, not stored (BR2.1).
        var rows = await context.MediaAssets.AsNoTracking()
            .Where(asset => mediaIds.Contains(asset.Id))
            .Select(asset => new { asset.Id, asset.Width, asset.Height, asset.AltVi, asset.AltEn })
            .ToListAsync(cancellationToken);
        return rows
            .Select(row => new MediaDimensions(row.Id, MediaAsset.PublicPathOf(row.Id), row.Width, row.Height, row.AltVi, row.AltEn))
            .ToList();
    }
}
