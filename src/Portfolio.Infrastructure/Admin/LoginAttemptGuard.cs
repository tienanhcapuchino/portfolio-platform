using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Audit;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Admin;

/// <summary>What the lock gate reads: the one account and the end of its lockout, if it has one (BR21.1).</summary>
internal sealed record AccountLockState(Guid AccountId, DateTimeOffset? LockedUntil);

/// <summary>
/// The failed attempt counter and the lockout of the one account (BR20, BR21). Every change is one
/// conditional statement on the account row, so two attempts that run together cannot both count the
/// same value, and a lockout that has committed cannot be undone by a later success (NFR1.21, NFR1.22).
/// </summary>
/// <remarks>
/// Lock order of every transaction that touches several tables: <c>admin_account</c> first, then
/// <c>pending_logins</c>, <c>totp_credentials</c> and <c>recovery_codes</c> (BR21.8). A failed attempt
/// always runs in its own transaction, after the transaction of the step has been rolled back and
/// closed on the same context; it never reuses a transaction that is still open.
/// </remarks>
public sealed class LoginAttemptGuard(
    PortfolioDbContext db,
    AdminAuthSettings settings,
    TimeProvider clock,
    ISecurityAudit audit)
{
    private const string DeadlockDetected = "40P01";

    /// <summary>
    /// <c>next</c> is written twice because the right side of an <c>UPDATE</c> reads the old row: a lockout
    /// that has ended starts counting again from 1; an open lockout is never changed (no row matches).
    /// </summary>
    private const string CountFailureSql = """
        UPDATE admin_account
        SET failed_attempts = LEAST(@max, CASE WHEN locked_until IS NOT NULL AND locked_until <= @now THEN 1 ELSE failed_attempts + 1 END),
            locked_until = CASE WHEN (CASE WHEN locked_until IS NOT NULL AND locked_until <= @now THEN 1 ELSE failed_attempts + 1 END) >= @max THEN @until END,
            updated_at = @now
        WHERE id = @id AND (locked_until IS NULL OR locked_until <= @now)
        RETURNING failed_attempts, locked_until
        """;

    /// <summary>True for a deadlock of PostgreSQL, however deep the exception is wrapped (NFR8.17).</summary>
    public static bool IsDeadlock(Exception exception)
    {
        for (var current = exception; current is not null; current = current.InnerException)
        {
            if (current is PostgresException { SqlState: DeadlockDetected })
            {
                return true;
            }
        }

        return false;
    }

    /// <summary>The lock gate: one read of the one account row, without tracking and without a filter (BR21.1).</summary>
    internal async Task<AccountLockState?> ReadStateAsync(CancellationToken cancellationToken)
    {
        var row = await db.AdminAccounts
            .AsNoTracking()
            .Select(item => new { item.Id, item.LockedUntil })
            .SingleOrDefaultAsync(cancellationToken);
        return row is null ? null : new AccountLockState(row.Id, row.LockedUntil);
    }

    /// <summary>The end of the lockout when the account is locked now, else null.</summary>
    internal async Task<DateTimeOffset?> GetLockedUntilAsync(CancellationToken cancellationToken)
    {
        var state = await ReadStateAsync(cancellationToken);
        return LockedUntilAt(state, clock.GetUtcNow());
    }

    internal static DateTimeOffset? LockedUntilAt(AccountLockState? state, DateTimeOffset now) =>
        state?.LockedUntil is { } until && until > now ? until : null;

    /// <summary>
    /// First statement of a transaction that ends in a session: sets the counter to 0 and clears the
    /// lockout, but only while the account is not locked. False means a lockout is in force, and the
    /// transaction must end with a 423 (BR20.5, BR21.8).
    /// </summary>
    internal async Task<bool> EnterAndResetAsync(Guid accountId, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        return await db.AdminAccounts
            .Where(item => item.Id == accountId && (item.LockedUntil == null || item.LockedUntil <= now))
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(item => item.FailedAttempts, 0)
                    .SetProperty(item => item.LockedUntil, (DateTimeOffset?)null)
                    .SetProperty(item => item.UpdatedAt, now),
                cancellationToken) == 1;
    }

    /// <summary>
    /// First statement of a transaction that does not change the counter (the ticket of a right password,
    /// the reset of two factor): it takes the row lock of the account and checks the lockout. False means locked.
    /// </summary>
    internal async Task<bool> EnterAsync(Guid accountId, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        return await db.AdminAccounts
            .Where(item => item.Id == accountId && (item.LockedUntil == null || item.LockedUntil <= now))
            .ExecuteUpdateAsync(set => set.SetProperty(item => item.UpdatedAt, now), cancellationToken) == 1;
    }

    /// <summary>The end of the lockout that made <see cref="EnterAsync"/> or <see cref="EnterAndResetAsync"/> refuse.</summary>
    internal async Task<DateTimeOffset> LockedUntilAfterRefusalAsync(CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        return await GetLockedUntilAsync(cancellationToken) ?? now.AddSeconds(1);
    }

    /// <summary>
    /// Counts one wrong answer in a transaction of its own and commits it before the caller answers. Returns
    /// the end of the lockout when the account is locked afterwards (this attempt locked it, or it was locked
    /// already), else null. It runs with no cancellation token on purpose: a client that goes away must not
    /// undo a count (BR21.5). A deadlock is retried once (NFR8.17).
    /// </summary>
    internal async Task<DateTimeOffset?> RecordFailureAsync(Guid accountId)
    {
        for (var attempt = 0; ; attempt++)
        {
            db.ChangeTracker.Clear();
            try
            {
                return await TryRecordFailureAsync(accountId);
            }
            catch (Exception exception) when (attempt == 0 && IsDeadlock(exception))
            {
                // The other transaction has been chosen to finish; the count starts again from nothing.
            }
        }
    }

    private async Task<DateTimeOffset?> TryRecordFailureAsync(Guid accountId)
    {
        var token = CancellationToken.None;
        var now = clock.GetUtcNow();

        await using var transaction = await db.Database.BeginTransactionAsync(token);
        var lockedUntil = await CountAsync(accountId, now, token);
        if (lockedUntil is null)
        {
            // No row matched: either the account is locked already (nothing changes), or there is no account.
            var state = await ReadStateAsync(token);
            return LockedUntilAt(state, now);
        }

        if (lockedUntil == DateTimeOffset.MinValue)
        {
            // Counted, and the account is not locked yet.
            await transaction.CommitAsync(token);
            return null;
        }

        // This attempt locked the account: the ticket in flight is deleted and the event is written in the
        // same transaction (BR20.7, BR24.1).
        await db.PendingLogins.Where(item => item.AccountId == accountId).ExecuteDeleteAsync(token);
        await audit.RecordAsync(SecurityEventTypes.AccountLocked, accountId, token);
        await transaction.CommitAsync(token);
        audit.Committed(SecurityEventTypes.AccountLocked, accountId);
        return lockedUntil;
    }

    /// <summary>
    /// Runs the counter statement. Null: no row matched. <see cref="DateTimeOffset.MinValue"/>: counted, not
    /// locked. Else: counted and locked until the value. Run as a command on the open transaction because
    /// <c>Database.SqlQuery</c> would wrap an <c>UPDATE ... RETURNING</c> into a sub query, which PostgreSQL refuses.
    /// </summary>
    private async Task<DateTimeOffset?> CountAsync(Guid accountId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var connection = (NpgsqlConnection)db.Database.GetDbConnection();
        await using var command = connection.CreateCommand();
        command.Transaction = (NpgsqlTransaction)db.Database.CurrentTransaction!.GetDbTransaction();
        command.CommandText = CountFailureSql;
        command.Parameters.AddWithValue("id", accountId);
        command.Parameters.AddWithValue("now", now);
        command.Parameters.AddWithValue("until", now + settings.LockDuration);
        command.Parameters.AddWithValue("max", settings.MaxFailedAttempts);

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
        {
            return null;
        }

        return reader.IsDBNull(1) ? DateTimeOffset.MinValue : reader.GetFieldValue<DateTimeOffset>(1);
    }
}
