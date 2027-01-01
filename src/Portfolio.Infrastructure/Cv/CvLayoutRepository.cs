using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Cv;

/// <summary>
/// The CV layouts. A write takes a transaction lock first, as the branding settings do, so two first saves cannot both see
/// "no row".
/// </summary>
public sealed partial class CvLayoutRepository(
    PortfolioDbContext context,
    ReadRetryPolicy retry,
    ILogger<CvLayoutRepository> logger) : ICvLayoutRepository
{
    /// <summary>One lock for the table; it is released when the transaction ends.</summary>
    private const string LockSql = "SELECT pg_advisory_xact_lock(2027010112)";

    public Task<CvLayoutRecord?> GetAsync(CvLanguage language, CancellationToken cancellationToken)
    {
        var code = CvLanguages.Code(language);
        return retry.ExecuteReadAsync(
            token => context.Set<CvLayoutRecord>().AsNoTracking().FirstOrDefaultAsync(item => item.Language == code, token),
            cancellationToken);
    }

    public async Task<CvLayout> GetPublishedAsync(CvLanguage language, CancellationToken cancellationToken)
    {
        var code = CvLanguages.Code(language);
        var published = await retry.ExecuteReadAsync(
            token => context.Set<CvLayoutRecord>().AsNoTracking()
                .Where(item => item.Language == code)
                .Select(item => item.Published)
                .FirstOrDefaultAsync(token),
            cancellationToken);
        if (published is null)
        {
            return CvLayout.Default;
        }

        if (published.Validate().Count == 0)
        {
            return published;
        }

        // Written by a later release or by hand: the visitor still gets a CV.
        LogUnusable(code);
        return CvLayout.Default;
    }

    public async Task<ICvLayoutScope> OpenAsync(CvLanguage language, CancellationToken cancellationToken)
    {
        var code = CvLanguages.Code(language);
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        await context.Database.ExecuteSqlRawAsync(LockSql, cancellationToken);
        var record = await context.Set<CvLayoutRecord>().AsTracking().FirstOrDefaultAsync(item => item.Language == code, cancellationToken);
        return new Scope(context, transaction, record);
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The published CV layout in {Language} cannot be used; the default is drawn")]
    private partial void LogUnusable(string language);

    private sealed class Scope(PortfolioDbContext context, IDbContextTransaction transaction, CvLayoutRecord? record) : ICvLayoutScope
    {
        public CvLayoutRecord? Record { get; private set; } = record;

        public void Add(CvLayoutRecord added)
        {
            context.Add(added);
            Record = added;
        }

        public async Task CommitAsync(CancellationToken cancellationToken)
        {
            await context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }

        public ValueTask DisposeAsync() => transaction.DisposeAsync();
    }
}
