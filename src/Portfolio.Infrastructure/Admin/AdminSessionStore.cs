using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Admin;

/// <summary>The sessions of the admin in PostgreSQL (BR3.1 to BR3.6).</summary>
public sealed partial class AdminSessionStore(PortfolioDbContext db, TimeProvider clock, ILogger<AdminSessionStore> logger)
    : IAdminSessions
{
    /// <summary>How many finished sessions one login removes (BR3.6).</summary>
    public const int CleanUpBatch = 100;

    public async Task<IssuedSession> CreateAsync(Guid accountId, bool usedRecoveryCode, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var token = SessionToken.Generate();
        var session = AdminSession.Start(accountId, SessionToken.Hash(token), now, usedRecoveryCode);

        // Only the insert: the caller may hold a transaction on the same context (NFR8.8).
        db.AdminSessions.Add(session);
        await db.SaveChangesAsync(cancellationToken);
        return new IssuedSession(token, session.ExpiresAt);
    }

    public Task PurgeExpiredAsync(CancellationToken cancellationToken) =>
        CleanUpAsync(clock.GetUtcNow(), cancellationToken);

    public async Task<AdminSessionInfo?> ValidateAsync(string token, CancellationToken cancellationToken)
    {
        if (!SessionToken.IsWellFormed(token))
        {
            return null;
        }

        var hash = SessionToken.Hash(token);
        var row = await (
            from session in db.AdminSessions.AsNoTracking()
            where session.TokenHash == hash
            join account in db.AdminAccounts.AsNoTracking() on session.AccountId equals account.Id
            select new { Session = session, account.Email })
            .SingleOrDefaultAsync(cancellationToken);

        var now = clock.GetUtcNow();
        if (row is null || !row.Session.IsValid(now))
        {
            return null;
        }

        if (row.Session.IsDueForTouch(now))
        {
            // Conditional, so two requests that run together write once and a revoked row stays revoked.
            var due = now - AdminSession.TouchInterval;
            var id = row.Session.Id;
            await db.AdminSessions
                .Where(session => session.Id == id && session.RevokedAt == null && session.LastSeenAt <= due)
                .ExecuteUpdateAsync(set => set.SetProperty(session => session.LastSeenAt, now), cancellationToken);
        }

        return new AdminSessionInfo(
            row.Session.Id,
            row.Session.AccountId,
            row.Email,
            row.Session.ExpiresAt,
            row.Session.UsedRecoveryCode);
    }

    public async Task RevokeAsync(string token, CancellationToken cancellationToken)
    {
        if (!SessionToken.IsWellFormed(token))
        {
            return;
        }

        var hash = SessionToken.Hash(token);
        var now = clock.GetUtcNow();
        await db.AdminSessions
            .Where(session => session.TokenHash == hash && session.RevokedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(session => session.RevokedAt, now), cancellationToken);
    }

    public Task<int> RevokeAllAsync(Guid accountId, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        return db.AdminSessions
            .Where(session => session.AccountId == accountId && session.RevokedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(session => session.RevokedAt, now), cancellationToken);
    }

    /// <summary>A separate statement after the new session is stored: a failure here never fails the login.</summary>
    private async Task CleanUpAsync(DateTimeOffset now, CancellationToken cancellationToken)
    {
        try
        {
            var idleBefore = now - AdminSession.IdleTimeout;
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"""
                DELETE FROM admin_session WHERE id IN (
                  SELECT id FROM admin_session
                  WHERE revoked_at IS NOT NULL OR expires_at <= {now} OR last_seen_at <= {idleBefore}
                  LIMIT {CleanUpBatch})
                """,
                cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The message of a provider error can name the database host; only the type is logged.
            LogCleanUpFailed(exception.GetType().Name);
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "Removing finished admin sessions failed with {ErrorType}")]
    private partial void LogCleanUpFailed(string errorType);
}
