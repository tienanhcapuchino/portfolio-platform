using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;
using Portfolio.Application.Media;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Content.Admin;

/// <summary>The write transaction every admin scope shares: commit, and the slug race mapped to <see cref="SlugTakenException"/>.</summary>
internal abstract class ScopeBase<T>(PortfolioDbContext context, IDbContextTransaction transaction) : IContentScope<T>
    where T : ContentEntity
{
    private static readonly string[] SlugIndexes = ["ix_projects_slug", "ix_site_pages_slug"];

    protected PortfolioDbContext Context => context;

    public T? Entity { get; protected set; }

    public void Add(T entity)
    {
        context.Add(entity);
        Entity = entity;
    }

    public async Task CommitAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } violation
                                                   && SlugIndexes.Contains(violation.ConstraintName))
        {
            throw new SlugTakenException();
        }

        await transaction.CommitAsync(cancellationToken);
    }

    public ValueTask DisposeAsync() => transaction.DisposeAsync();
}

/// <summary>Reads and writes of projects for the admin screens: the list, and a locked scope for a write (contract C5).</summary>
public sealed class ProjectAdminRepository(PortfolioDbContext context, IMediaUsageRegistrar registrar) : IProjectAdminRepository
{
    public const int PageSize = 20;

    public async Task<AdminPage<ProjectListItem>> ListAsync(bool trash, int page, CancellationToken cancellationToken)
    {
        var query = context.Projects.IgnoreQueryFilters().AsNoTracking()
            .Where(project => trash ? project.DeletedAt != null : project.DeletedAt == null);
        var total = await query.LongCountAsync(cancellationToken);
        var rows = await query
            .OrderByDescending(project => project.UpdatedAt).ThenByDescending(project => project.Id)
            .Skip((page - 1) * PageSize).Take(PageSize)
            .Select(project => new
            {
                project.Id,
                project.Slug,
                TitleVi = project.Title.Vi,
                TitleEn = project.Title.En,
                project.Publication.ViVisible,
                project.Publication.EnVisible,
                project.Publication.ViFirstPublishedAt,
                project.Publication.EnFirstPublishedAt,
                project.DeletedAt,
                project.Version,
            })
            .ToListAsync(cancellationToken);
        var items = rows.Select(row => new ProjectListItem(
            row.Id,
            row.Slug,
            row.TitleVi ?? row.TitleEn ?? row.Slug,
            AdminContentMapper.ToDto(new PublicationByLanguage
            {
                ViVisible = row.ViVisible,
                EnVisible = row.EnVisible,
                ViFirstPublishedAt = row.ViFirstPublishedAt,
                EnFirstPublishedAt = row.EnFirstPublishedAt,
            }),
            row.DeletedAt,
            row.Version,
            row.TitleVi,
            row.TitleEn)).ToList();
        return new AdminPage<ProjectListItem>(items, page, PageSize, total);
    }

    public Task<Project?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        context.Projects.IgnoreQueryFilters().AsNoTracking().SingleOrDefaultAsync(project => project.Id == id, cancellationToken);

    public async Task<IProjectScope> OpenAsync(Guid id, CancellationToken cancellationToken)
    {
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        // The row is locked with its own statement, then read with a normal query ("SELECT *" cannot be mapped to Project).
        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT 1 FROM projects WHERE id = {id} FOR UPDATE", cancellationToken);
        var project = await context.Projects.IgnoreQueryFilters().AsTracking()
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        return new ProjectScope(context, transaction, registrar, project);
    }

    public async Task<IProjectScope> OpenNewAsync(CancellationToken cancellationToken) =>
        new ProjectScope(context, await context.Database.BeginTransactionAsync(cancellationToken), registrar, null);

    private sealed class ProjectScope : ScopeBase<Project>, IProjectScope
    {
        private readonly IMediaUsageRegistrar registrar;

        public ProjectScope(PortfolioDbContext context, IDbContextTransaction transaction, IMediaUsageRegistrar registrar, Project? entity)
            : base(context, transaction)
        {
            this.registrar = registrar;
            Entity = entity;
        }

        public async Task<SlugConflict?> FindSlugConflictAsync(string slug, CancellationToken cancellationToken)
        {
            var self = Entity?.Id ?? Guid.Empty;
            var row = await Context.Projects.IgnoreQueryFilters().AsNoTracking()
                .Where(project => project.Slug == slug && project.Id != self)
                .Select(project => new { project.Id, TitleVi = project.Title.Vi, TitleEn = project.Title.En, project.Slug, project.DeletedAt })
                .FirstOrDefaultAsync(cancellationToken);
            return row is null
                ? null
                : new SlugConflict("project", row.Id, row.TitleVi ?? row.TitleEn ?? row.Slug, row.DeletedAt is null ? "list" : "trash");
        }

        public Task<IReadOnlyList<Guid>> MissingMediaAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken) =>
            registrar.MissingAsync(mediaIds, cancellationToken);

        public Task<bool> SetCoverAsync(Guid? mediaId, CancellationToken cancellationToken) =>
            ProjectCoverWriter.ApplyAsync(Context, Entity!, mediaId, cancellationToken);

        public Task SetBodyUsagesAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken) =>
            registrar.RegisterAsync(mediaIds, MediaUsageKinds.Project, Entity!.Id, MediaUsageRoles.Body, cancellationToken);

        public async Task ErasePermanentlyAsync(CancellationToken cancellationToken)
        {
            var id = Entity!.Id;
            Context.Entry(Entity).State = EntityState.Detached;
            await Context.MediaUsages
                .Where(usage => usage.UsedByKind == MediaUsageKinds.Project && usage.UsedById == id)
                .ExecuteDeleteAsync(cancellationToken);
            // The cover column has a key to the image: it goes with the row.
            await Context.Projects.IgnoreQueryFilters().Where(project => project.Id == id).ExecuteDeleteAsync(cancellationToken);
        }
    }
}
