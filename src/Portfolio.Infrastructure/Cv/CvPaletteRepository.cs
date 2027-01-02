using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Cv;

/// <summary>The colour sets of the CV. A write takes a transaction lock first, as a layout does.</summary>
public sealed class CvPaletteRepository(PortfolioDbContext context, ReadRetryPolicy retry) : ICvPaletteRepository
{
    private const string LockSql = "SELECT pg_advisory_xact_lock(2027010113)";

    public async Task<IReadOnlyList<CvPalette>> ListAsync(CancellationToken cancellationToken) =>
        await retry.ExecuteReadAsync(
            token => context.CvPalettes.AsNoTracking().OrderBy(item => item.CreatedAt).ThenBy(item => item.Id).ToListAsync(token),
            cancellationToken);

    public async Task<ICvPaletteScope> OpenAsync(CancellationToken cancellationToken)
    {
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        await context.Database.ExecuteSqlRawAsync(LockSql, cancellationToken);
        var palettes = await context.CvPalettes.AsTracking().ToListAsync(cancellationToken);
        return new Scope(context, transaction, palettes);
    }

    private sealed class Scope(PortfolioDbContext context, IDbContextTransaction transaction, IReadOnlyList<CvPalette> palettes) : ICvPaletteScope
    {
        public IReadOnlyList<CvPalette> Palettes { get; } = palettes;

        public void Add(CvPalette palette) => context.Add(palette);

        public void Remove(CvPalette palette) => context.Remove(palette);

        public async Task CommitAsync(CancellationToken cancellationToken)
        {
            await context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }

        public ValueTask DisposeAsync() => transaction.DisposeAsync();
    }
}
