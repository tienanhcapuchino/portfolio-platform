using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Media;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Content.Admin;

/// <summary>The static pages for the admin screens: a fixed set, so no paging (BR8.1).</summary>
public sealed class SitePageAdminRepository(PortfolioDbContext context, IMediaUsageRegistrar registrar) : ISitePageAdminRepository
{
    public async Task<IReadOnlyList<SitePageListItem>> ListAsync(CancellationToken cancellationToken)
    {
        var rows = await context.SitePages.AsNoTracking()
            .OrderBy(page => page.Slug)
            .Select(page => new
            {
                page.Id,
                page.Slug,
                TitleVi = page.Title.Vi,
                TitleEn = page.Title.En,
                page.Publication.ViVisible,
                page.Publication.EnVisible,
                page.Publication.ViFirstPublishedAt,
                page.Publication.EnFirstPublishedAt,
                page.Version,
            })
            .ToListAsync(cancellationToken);
        return rows.Select(row => new SitePageListItem(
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
            row.Version)).ToList();
    }

    public Task<SitePage?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        context.SitePages.AsNoTracking().SingleOrDefaultAsync(page => page.Id == id, cancellationToken);

    public async Task<ISitePageScope> OpenAsync(Guid id, CancellationToken cancellationToken)
    {
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT 1 FROM site_pages WHERE id = {id} FOR UPDATE", cancellationToken);
        var page = await context.SitePages.AsTracking().SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        return new PageScope(context, transaction, registrar, page);
    }

    private sealed class PageScope : ScopeBase<SitePage>, ISitePageScope
    {
        private readonly IMediaUsageRegistrar registrar;

        public PageScope(PortfolioDbContext context, IDbContextTransaction transaction, IMediaUsageRegistrar registrar, SitePage? entity)
            : base(context, transaction)
        {
            this.registrar = registrar;
            Entity = entity;
        }

        public Task<IReadOnlyList<Guid>> MissingMediaAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken) =>
            registrar.MissingAsync(mediaIds, cancellationToken);

        public Task SetBodyUsagesAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken) =>
            registrar.RegisterAsync(mediaIds, MediaUsageKinds.SitePage, Entity!.Id, MediaUsageRoles.Body, cancellationToken);
    }
}

/// <summary>The one profile for the admin screen (BR5.1).</summary>
public sealed class ProfileAdminRepository(PortfolioDbContext context, IMediaUsageRegistrar registrar) : IProfileAdminRepository
{
    public Task<Profile?> GetAsync(CancellationToken cancellationToken) =>
        context.Profiles.AsNoTracking().OrderBy(profile => profile.Id).FirstOrDefaultAsync(cancellationToken);

    public async Task<IProfileScope> OpenAsync(CancellationToken cancellationToken)
    {
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        await context.Database.ExecuteSqlRawAsync("SELECT 1 FROM profile FOR UPDATE", cancellationToken);
        var profile = await context.Profiles.AsTracking().OrderBy(item => item.Id).FirstOrDefaultAsync(cancellationToken);
        return new ProfileScope(context, transaction, registrar, profile);
    }

    private sealed class ProfileScope : ScopeBase<Profile>, IProfileScope
    {
        private readonly IMediaUsageRegistrar registrar;

        public ProfileScope(PortfolioDbContext context, IDbContextTransaction transaction, IMediaUsageRegistrar registrar, Profile? entity)
            : base(context, transaction)
        {
            this.registrar = registrar;
            Entity = entity;
        }

        public Task<IReadOnlyList<Guid>> MissingMediaAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken) =>
            registrar.MissingAsync(mediaIds, cancellationToken);

        public Task SetAvatarUsageAsync(Guid? mediaId, CancellationToken cancellationToken) =>
            registrar.RegisterAsync(mediaId is { } id ? [id] : [], MediaUsageKinds.Profile, Entity!.Id, MediaUsageRoles.Avatar, cancellationToken);
    }
}
