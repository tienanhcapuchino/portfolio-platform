using Microsoft.EntityFrameworkCore;
using Npgsql;
using Portfolio.Application.Admin.Audit;
using Portfolio.Application.Admin.Identity;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Admin;

/// <summary>
/// Creates the admin account or changes its password in one transaction (BR1.1 to BR1.4). The unique
/// key of the table decides a race: the command that loses reads the account of the winner and
/// applies the rule for an existing account.
/// </summary>
public sealed class SeedAdminService(PortfolioDbContext db, PasswordHasher hasher, TimeProvider clock, ISecurityAudit audit) : ISeedAdmin
{
    private const string UniqueViolation = "23505";

    public async Task<SeedAdminOutcome> SeedAsync(string email, string password, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(password);

        var normalized = AdminAccount.NormalizeEmail(email);
        // Hashed before the transaction opens, so the transaction stays short.
        var hash = hasher.Hash(password);

        for (var attempt = 0; ; attempt++)
        {
            try
            {
                return await TrySeedAsync(normalized, hash, cancellationToken);
            }
            catch (DbUpdateException exception) when (attempt == 0 && IsUniqueViolation(exception))
            {
                // Someone else created the account first; read it and decide again.
                db.ChangeTracker.Clear();
            }
        }
    }

    private async Task<SeedAdminOutcome> TrySeedAsync(string email, string hash, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var existing = await db.AdminAccounts.SingleOrDefaultAsync(cancellationToken);
        if (existing is null)
        {
            var created = AdminAccount.Create(email, hash);
            db.AdminAccounts.Add(created);
            await db.SaveChangesAsync(cancellationToken);
            await audit.RecordAsync(SecurityEventTypes.AdminSeeded, created.Id, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            audit.Committed(SecurityEventTypes.AdminSeeded, created.Id);
            return SeedAdminOutcome.Created;
        }

        if (!string.Equals(existing.Email, email, StringComparison.Ordinal))
        {
            return SeedAdminOutcome.OtherAccountExists;
        }

        // The account row is written first, and the counter and the lockout are cleared with the password:
        // running seed-admin is how a locked account is opened (BR25.3).
        existing.ChangePassword(hash);
        existing.ClearLockout();
        await db.SaveChangesAsync(cancellationToken);

        // A new password ends every session that was opened with the old one (BR1.3).
        var now = clock.GetUtcNow();
        var accountId = existing.Id;
        await db.AdminSessions
            .Where(session => session.AccountId == accountId && session.RevokedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(session => session.RevokedAt, now), cancellationToken);

        await audit.RecordAsync(SecurityEventTypes.AdminSeeded, accountId, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        audit.Committed(SecurityEventTypes.AdminSeeded, accountId);
        return SeedAdminOutcome.PasswordChanged;
    }

    private static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: UniqueViolation };
}
