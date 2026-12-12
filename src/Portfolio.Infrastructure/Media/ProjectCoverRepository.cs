using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Media;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// The cover of a project and its usage row, changed in one transaction (BR4.1, BR5.1). The image row is locked before the
/// project row, in every path that locks both, so two requests can never wait for each other (ADR-002). Removing a cover locks only
/// the project row.
/// </summary>
public sealed class ProjectCoverRepository(PortfolioDbContext context) : IProjectCoverRepository
{
    public async Task<IReadOnlyList<ProjectOption>> ListOptionsAsync(CancellationToken cancellationToken) =>
        await context.Projects.AsNoTracking()
            .OrderBy(project => project.Title.Vi ?? project.Title.En ?? project.Slug).ThenBy(project => project.Id)
            .Select(project => new ProjectOption(project.Id, project.Title.Vi ?? project.Title.En ?? project.Slug, project.CoverMediaId))
            .ToListAsync(cancellationToken);

    public async Task<CoverChange> SetCoverAsync(Guid projectId, Guid mediaId, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);

        // The image first, then the project (ADR-002).
        var media = await context.MediaAssets
            .FromSqlInterpolated($"SELECT * FROM media WHERE id = {mediaId} FOR UPDATE")
            .AsNoTracking()
            .SingleOrDefaultAsync(cancellationToken);
        var project = await LockProjectAsync(projectId, cancellationToken);

        // The project is checked before the image (contract C5c).
        if (project is null)
        {
            return new CoverChange(CoverStatus.ProjectNotFound, null, null);
        }

        if (project.DeletedAt is not null)
        {
            return new CoverChange(CoverStatus.ProjectDeleted, project.Slug, null);
        }

        if (media is null)
        {
            return new CoverChange(CoverStatus.MediaNotFound, project.Slug, null);
        }

        if (project.CoverMediaId == mediaId)
        {
            // Setting the same image again changes nothing and keeps the usage count (BR4.1).
            return new CoverChange(CoverStatus.Unchanged, project.Slug, mediaId);
        }

        var previous = project.CoverMediaId;
        project.SetCover(mediaId);
        await context.MediaUsages
            .Where(usage => usage.UsedByKind == MediaUsageKinds.Project && usage.UsedById == projectId)
            .ExecuteDeleteAsync(cancellationToken);
        context.MediaUsages.Add(MediaUsage.Create(mediaId, MediaUsageKinds.Project, projectId));
        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new CoverChange(CoverStatus.Changed, project.Slug, previous);
    }

    public async Task<CoverChange> RemoveCoverAsync(Guid projectId, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var project = await LockProjectAsync(projectId, cancellationToken);
        if (project is null)
        {
            return new CoverChange(CoverStatus.ProjectNotFound, null, null);
        }

        // A soft deleted project can lose its cover too: it is the only way to free the image before the project is erased (BR5.3).
        var previous = project.CoverMediaId;
        project.SetCover(null);
        var removedUsages = await context.MediaUsages
            .Where(usage => usage.UsedByKind == MediaUsageKinds.Project && usage.UsedById == projectId)
            .ExecuteDeleteAsync(cancellationToken);
        if (previous is null && removedUsages == 0)
        {
            return new CoverChange(CoverStatus.Unchanged, project.Slug, null);
        }

        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new CoverChange(CoverStatus.Changed, project.Slug, previous);
    }

    private async Task<Project?> LockProjectAsync(Guid projectId, CancellationToken cancellationToken)
    {
        // Lock the row with its own statement, then read the entity with a normal query: "SELECT *" cannot be mapped to Project,
        // whose table has columns the entity does not carry.
        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT 1 FROM projects WHERE id = {projectId} FOR UPDATE", cancellationToken);
        return await context.Projects
            .IgnoreQueryFilters()
            .AsTracking()
            .SingleOrDefaultAsync(project => project.Id == projectId, cancellationToken);
    }
}
