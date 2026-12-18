using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using Portfolio.Application.Branding;
using Portfolio.Application.Media;
using Portfolio.Domain.Branding;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Branding;

/// <summary>
/// The one branding record and the reads around it. A save runs in one transaction that first takes a transaction lock, so two saves
/// run one after the other and the version check is exact, also when there is no row yet: two first saves cannot both see "no row"
/// (BR21.1). The usage rows of the images are written on the same context, so they are saved or lost with the record (BR22.5).
/// </summary>
public sealed class BrandingRepository(PortfolioDbContext context, IMediaUsageRegistrar registrar) : IBrandingRepository
{
    /// <summary>One lock for the whole record; it is released when the transaction ends.</summary>
    private const string LockSql = "SELECT pg_advisory_xact_lock(2026121511)";

    public Task<SiteSettings?> GetAsync(CancellationToken cancellationToken) =>
        context.SiteSettings.AsNoTracking().FirstOrDefaultAsync(cancellationToken);

    public async Task<IBrandingScope> OpenAsync(CancellationToken cancellationToken)
    {
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        await context.Database.ExecuteSqlRawAsync(LockSql, cancellationToken);
        var settings = await context.SiteSettings.AsTracking().FirstOrDefaultAsync(cancellationToken);
        return new BrandingScope(context, transaction, registrar, settings);
    }

    public Task<IReadOnlyList<MediaDimensions>> GetDimensionsAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken) =>
        registrar.GetDimensionsAsync(mediaIds, cancellationToken);

    public async Task<string?> GetProfileNameAsync(string lang, CancellationToken cancellationToken)
    {
        var names = await context.Profiles.AsNoTracking()
            .OrderBy(profile => profile.Id)
            .Select(profile => new { profile.FullName.Vi, profile.FullName.En })
            .FirstOrDefaultAsync(cancellationToken);
        return names is null ? null : lang == "vi" ? names.Vi : names.En;
    }

    private sealed class BrandingScope(
        PortfolioDbContext context,
        IDbContextTransaction transaction,
        IMediaUsageRegistrar registrar,
        SiteSettings? entity) : IBrandingScope
    {
        public SiteSettings? Entity { get; private set; } = entity;

        public void Add(SiteSettings settings)
        {
            context.Add(settings);
            Entity = settings;
        }

        public async Task SetImageUsagesAsync(IReadOnlyCollection<Guid> logoMediaIds, Guid? faviconMediaId, CancellationToken cancellationToken)
        {
            try
            {
                // Each call replaces only the rows of its own role, so the usage rows of the content stay as they are (BR22.5).
                await registrar.RegisterAsync(logoMediaIds, MediaUsageKinds.SiteSettings, SiteSettings.SingletonId, MediaUsageRoles.Logo, cancellationToken);
                await registrar.RegisterAsync(
                    faviconMediaId is { } favicon ? new[] { favicon } : Array.Empty<Guid>(),
                    MediaUsageKinds.SiteSettings,
                    SiteSettings.SingletonId,
                    MediaUsageRoles.Favicon,
                    cancellationToken);
            }
            catch (DbUpdateException exception) when (IsMissingImage(exception))
            {
                throw new BrandingMediaMissingException();
            }
        }

        public async Task CommitAsync(CancellationToken cancellationToken)
        {
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException exception) when (IsMissingImage(exception))
            {
                throw new BrandingMediaMissingException();
            }

            await transaction.CommitAsync(cancellationToken);
        }

        public ValueTask DisposeAsync() => transaction.DisposeAsync();

        /// <summary>An image was deleted since it was checked: a key from the record or from a usage row found no image (BR22.6).</summary>
        private static bool IsMissingImage(DbUpdateException exception) =>
            exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation };
    }
}
