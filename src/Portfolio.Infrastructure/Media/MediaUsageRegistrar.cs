using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// Contract C9 on the context of the caller: Content uses it inside its own save transaction, so a usage and the change that
/// needs it are saved or lost together (ADR-002). The methods do not open a transaction of their own.
/// </summary>
public sealed class MediaUsageRegistrar(PortfolioDbContext context) : IMediaUsageRegistrar
{
    public async Task RegisterAsync(IReadOnlyCollection<Guid> mediaIds, string usedByKind, Guid usedById, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(mediaIds);
        ArgumentException.ThrowIfNullOrWhiteSpace(usedByKind);

        // Replace the whole list, so calling it twice leaves the same rows (idempotent).
        await context.MediaUsages
            .Where(usage => usage.UsedByKind == usedByKind && usage.UsedById == usedById)
            .ExecuteDeleteAsync(cancellationToken);

        // ExecuteDelete does not tell the change tracker: forget the rows of an earlier call on this same context.
        foreach (var entry in context.ChangeTracker.Entries<MediaUsage>()
                     .Where(entry => entry.Entity.UsedByKind == usedByKind && entry.Entity.UsedById == usedById)
                     .ToList())
        {
            entry.State = EntityState.Detached;
        }

        foreach (var mediaId in mediaIds.Distinct())
        {
            context.MediaUsages.Add(MediaUsage.Create(mediaId, usedByKind, usedById));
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
}
