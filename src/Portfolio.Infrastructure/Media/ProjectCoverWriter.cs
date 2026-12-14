using Microsoft.EntityFrameworkCore;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// The one piece of code that sets or clears the cover of a project: the cover endpoint of the library (U5) and the save of the
/// project form (U6) both call it, inside their own transaction, with the project row already locked. So both paths take locks in
/// the same order, the project first and then the image (ADR-002), and <c>cover_media_id</c> always matches the usage row of role
/// cover (BR10.3). It does not save: the caller does, together with its own change.
/// </summary>
internal static class ProjectCoverWriter
{
    /// <returns>False when the image is not in the library (nothing was changed).</returns>
    public static async Task<bool> ApplyAsync(PortfolioDbContext context, Project project, Guid? mediaId, CancellationToken cancellationToken)
    {
        if (mediaId is { } id)
        {
            // A shared lock keeps the image from being deleted until this transaction ends.
            var media = await context.MediaAssets
                .FromSqlInterpolated($"SELECT * FROM media WHERE id = {id} FOR SHARE")
                .AsNoTracking()
                .SingleOrDefaultAsync(cancellationToken);
            if (media is null)
            {
                return false;
            }
        }

        project.SetCover(mediaId);
        await context.MediaUsages
            .Where(usage => usage.UsedByKind == MediaUsageKinds.Project && usage.UsedById == project.Id && usage.Role == MediaUsageRoles.Cover)
            .ExecuteDeleteAsync(cancellationToken);
        // ExecuteDelete does not tell the change tracker: forget the cover rows of an earlier call on this context.
        foreach (var entry in context.ChangeTracker.Entries<MediaUsage>()
                     .Where(entry => entry.Entity.UsedByKind == MediaUsageKinds.Project && entry.Entity.UsedById == project.Id && entry.Entity.Role == MediaUsageRoles.Cover)
                     .ToList())
        {
            entry.State = EntityState.Detached;
        }

        if (mediaId is { } cover)
        {
            context.MediaUsages.Add(MediaUsage.Create(cover, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Cover));
        }

        return true;
    }
}
