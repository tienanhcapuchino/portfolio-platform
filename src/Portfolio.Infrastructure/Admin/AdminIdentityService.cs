using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Npgsql;
using Portfolio.Application.Admin.Audit;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Application.Admin.TwoFactor;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Admin;

/// <summary>
/// Login of the one account: the password step (BR2.1, BR2.2), the ticket (BR11), the second step (BR12,
/// BR13) and the setup (BR14). An email that does not exist still costs one hashing round, so the time
/// does not tell which emails exist.
/// </summary>
/// <remarks>
/// Every step that ends in a session is one short transaction on the context of the request, which the
/// session store shares: it starts with the conditional update of the account row (counter to 0, only
/// while the account is not locked), then deletes the ticket (the one-time gate), then spends the code with
/// a conditional update, then inserts the session. A gate that finds no row rolls the transaction back.
/// A wrong code is counted afterwards, in a transaction of its own (see <see cref="LoginAttemptGuard"/>).
/// <c>ExecuteUpdate</c> and <c>ExecuteDelete</c> do not pass the auditing interceptor, so every update
/// sets <c>updated_at</c> itself. Provider errors are never logged with their message.
/// </remarks>
public sealed partial class AdminIdentityService(
    PortfolioDbContext db,
    PasswordHasher hasher,
    SecretProtector protector,
    RecoveryCodeHasher codeHasher,
    TotpGenerator totp,
    IAdminSessions sessions,
    LoginAttemptGuard guard,
    TimeProvider clock,
    ILogger<AdminIdentityService> logger) : IAdminIdentity
{
    /// <summary>How many expired tickets one login removes (BR11.4).</summary>
    public const int TicketCleanUpBatch = 100;

    public const string PendingAccountConstraint = "ix_pending_logins_account_id";

    public const string PendingTokenConstraint = "ix_pending_logins_token_hash";
    public const string CredentialAccountConstraint = "ix_totp_credentials_account_id";

    private const int MaxBeginPendingAttempts = 8;
    private const string UniqueViolation = "23505";

    public async Task<AdminLogin?> LoginAsync(string email, string password, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(email);
        ArgumentNullException.ThrowIfNull(password);

        // The lock gate comes first and does not look at the email: a locked account answers every login the
        // same way, before any hashing (BR21.1, NFR1.26).
        var state = await guard.ReadStateAsync(cancellationToken);
        if (LoginAttemptGuard.LockedUntilAt(state, clock.GetUtcNow()) is { } lockedUntil)
        {
            throw new AccountLockedException(lockedUntil);
        }

        AdminAccount? account = null;
        if (AdminAccount.TryNormalizeEmail(email, out var normalized))
        {
            account = await db.AdminAccounts
                .AsNoTracking()
                .SingleOrDefaultAsync(item => item.Email == normalized, cancellationToken);
        }

        if (account is null)
        {
            hasher.SpendVerificationTime(password);
            // An unknown email counts against the one counter of the account; with no account there is nothing to count (BR21.2).
            return state is null ? null : await CountWrongPasswordAsync(state.AccountId);
        }

        switch (hasher.Verify(password, account.PasswordHash))
        {
            case PasswordCheck.Match:
                return new AdminLogin(account.Id, account.Email);
            case PasswordCheck.Malformed:
                // A system error: the stored hash is not one this code wrote. The hash is not logged.
                LogMalformedHash();
                return null;
            default:
                return await CountWrongPasswordAsync(account.Id);
        }
    }

    public async Task<DateTimeOffset?> GetLockedUntilAsync(CancellationToken cancellationToken) =>
        await guard.GetLockedUntilAsync(cancellationToken);

    /// <summary>Counts a wrong password; throws when that locks the account, else the answer is the usual null.</summary>
    private async Task<AdminLogin?> CountWrongPasswordAsync(Guid accountId)
    {
        var lockedUntil = await guard.RecordFailureAsync(accountId);
        return lockedUntil is { } until ? throw new AccountLockedException(until) : null;
    }

    public async Task<PendingTicket> BeginPendingAsync(Guid accountId, CancellationToken cancellationToken)
    {
        PendingTicket ticket;
        var deadlockRetried = false;
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                ticket = await TryBeginPendingAsync(accountId, cancellationToken);
                break;
            }
            catch (Exception exception) when (!deadlockRetried && LoginAttemptGuard.IsDeadlock(exception))
            {
                // Chosen as the victim of a deadlock: one more try (NFR8.17).
                deadlockRetried = true;
                db.ChangeTracker.Clear();
                attempt--;
            }
            catch (DbUpdateException exception) when (attempt < MaxBeginPendingAttempts - 1 && IsUniqueViolation(exception, PendingAccountConstraint, PendingTokenConstraint))
            {
                // Another login of the same account stored its ticket first; replace that one (BR11.1). Each lost
                // round means another login won, so the number of rounds is bounded by the logins that run together.
                db.ChangeTracker.Clear();
            }
        }

        await CleanUpTicketsAsync(cancellationToken);
        return ticket;
    }

    public async Task<SessionOutcome> VerifySecondFactorAsync(
        string ticketToken,
        SecondFactorKind kind,
        string code,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(code);

        var ticket = await FindTicketAsync(ticketToken, PendingPurpose.Verify, cancellationToken);
        if (ticket is null)
        {
            return await ExpiredOrLockedAsync(cancellationToken);
        }

        var outcome = kind == SecondFactorKind.Totp
            ? await WithDeadlockRetryAsync(() => VerifyTotpAsync(ticket, code, cancellationToken))
            : await WithDeadlockRetryAsync(() => VerifyRecoveryAsync(ticket, code, cancellationToken));

        // The transaction of the step is closed here. A wrong code is counted in a transaction of its own (BR21.5).
        return outcome.Failure == TwoFactorFailure.InvalidCode
            ? await CountWrongCodeAsync(ticket.AccountId, outcome)
            : outcome;
    }

    /// <summary>
    /// No usable ticket: a lockout deletes the ticket in flight (BR20.7), so a request that passed the lock gate
    /// just before the lockout must answer 423 and never <c>session_expired</c> (BR21.3, BR21.6).
    /// </summary>
    private async Task<SessionOutcome> ExpiredOrLockedAsync(CancellationToken cancellationToken) =>
        await guard.GetLockedUntilAsync(cancellationToken) is { } until
            ? SessionOutcome.Locked(until)
            : SessionOutcome.Failed(TwoFactorFailure.SessionExpired);

    private async Task<SessionOutcome> CountWrongCodeAsync(Guid accountId, SessionOutcome wrong)
    {
        var lockedUntil = await guard.RecordFailureAsync(accountId);
        return lockedUntil is { } until ? SessionOutcome.Locked(until) : wrong;
    }

    /// <summary>Runs a transaction of a step once more when PostgreSQL chose it as a deadlock victim (NFR8.17).</summary>
    private async Task<SessionOutcome> WithDeadlockRetryAsync(Func<Task<SessionOutcome>> step)
    {
        try
        {
            return await step();
        }
        catch (Exception exception) when (LoginAttemptGuard.IsDeadlock(exception))
        {
            db.ChangeTracker.Clear();
            return await step();
        }
    }

    public async Task<SetupStartResult> StartSetupAsync(string ticketToken, CancellationToken cancellationToken)
    {
        var ticket = await FindTicketAsync(ticketToken, PendingPurpose.Setup, cancellationToken);
        if (ticket is null)
        {
            return new SetupStartResult(null, await guard.GetLockedUntilAsync(cancellationToken));
        }

        var accountId = ticket.AccountId;
        var email = await db.AdminAccounts
            .AsNoTracking()
            .Where(item => item.Id == accountId)
            .Select(item => item.Email)
            .SingleOrDefaultAsync(cancellationToken);
        if (email is null)
        {
            return new SetupStartResult(null);
        }

        var key = TotpGenerator.NewKey();
        var encrypted = protector.Protect(key, accountId);
        var now = clock.GetUtcNow();
        var ticketId = ticket.Id;

        // One statement: it replaces every pending column, so a confirmation of an older key cannot survive (BR14.1).
        var written = await db.PendingLogins
            .Where(item => item.Id == ticketId && item.ExpiresAt > now && item.Purpose == PendingPurpose.Setup)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(item => item.PendingTotpSecret, encrypted)
                    .SetProperty(item => item.PendingRecoveryCodeHashes, (string?)null)
                    .SetProperty(item => item.ConfirmedStep, (long?)null)
                    .SetProperty(item => item.UpdatedAt, now),
                cancellationToken);
        if (written != 1)
        {
            return new SetupStartResult(null);
        }

        var secret = Base32.Encode(key);
        return new SetupStartResult(new SetupKey(secret, OtpauthUri.Build(email, secret), ticket.ExpiresAt));
    }

    public async Task<SetupConfirmResult> ConfirmSetupAsync(string ticketToken, string code, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(code);

        var ticket = await FindTicketAsync(ticketToken, PendingPurpose.Setup, cancellationToken);
        if (ticket is null)
        {
            var outcome = await ExpiredOrLockedAsync(cancellationToken);
            return new SetupConfirmResult(null, outcome.Failure, outcome.LockedUntil);
        }

        if (ticket.PendingTotpSecret is null || ticket.IsConfirmed)
        {
            return new SetupConfirmResult(null, TwoFactorFailure.NotAllowed);
        }

        var key = protector.Unprotect(ticket.PendingTotpSecret, ticket.AccountId);
        // No replay rule here: the code only proves the app holds the key (BR14.2).
        var step = totp.Validate(key, code, lastUsedStep: null);
        if (step is null)
        {
            // No transaction is open here, so the count runs in its own (BR21.4, BR21.5).
            var lockedUntil = await guard.RecordFailureAsync(ticket.AccountId);
            return lockedUntil is { } until
                ? new SetupConfirmResult(null, TwoFactorFailure.AccountLocked, until)
                : new SetupConfirmResult(null, TwoFactorFailure.InvalidCode);
        }

        var codes = RecoveryCodeGenerator.NewSet(RecoveryCode.CountPerSetup);
        var hashes = codes.Select(item => codeHasher.Hash(RecoveryCodeHasher.Normalize(item)!)).ToArray();
        var now = clock.GetUtcNow();
        var ticketId = ticket.Id;
        var pendingSecret = ticket.PendingTotpSecret;
        var json = JsonSerializer.Serialize(hashes);
        var matched = step.Value;

        // Conditional on the key that was read and on "not confirmed yet": of two confirms that run
        // together only one writes its hashes and returns its codes (BR14.2).
        var written = await db.PendingLogins
            .Where(item => item.Id == ticketId
                && item.ExpiresAt > now
                && item.Purpose == PendingPurpose.Setup
                && item.PendingTotpSecret == pendingSecret
                && item.PendingRecoveryCodeHashes == null)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(item => item.PendingRecoveryCodeHashes, json)
                    .SetProperty(item => item.ConfirmedStep, matched)
                    .SetProperty(item => item.UpdatedAt, now),
                cancellationToken);

        if (written == 1)
        {
            return new SetupConfirmResult(codes, TwoFactorFailure.None);
        }

        // The ticket may have just been deleted by a lockout: that is a 423, not "not allowed" (BR21.3).
        var lockedAfter = await guard.GetLockedUntilAsync(cancellationToken);
        return lockedAfter is { } endOfLock
            ? new SetupConfirmResult(null, TwoFactorFailure.AccountLocked, endOfLock)
            : new SetupConfirmResult(null, TwoFactorFailure.NotAllowed);
    }

    public async Task<SessionOutcome> CompleteSetupAsync(string ticketToken, CancellationToken cancellationToken)
    {
        var ticket = await FindTicketAsync(ticketToken, PendingPurpose.Setup, cancellationToken);
        if (ticket is null)
        {
            return await ExpiredOrLockedAsync(cancellationToken);
        }

        if (!ticket.IsConfirmed || ticket.PendingTotpSecret is null)
        {
            return SessionOutcome.Failed(TwoFactorFailure.NotAllowed);
        }

        var hashes = JsonSerializer.Deserialize<string[]>(ticket.PendingRecoveryCodeHashes!)!;
        try
        {
            return await WithDeadlockRetryAsync(() => TryCompleteSetupAsync(ticket, hashes, cancellationToken));
        }
        catch (DbUpdateException exception) when (IsUniqueViolation(exception, CredentialAccountConstraint, PendingAccountConstraint))
        {
            // Two completions ran together and the other one won (BR11.4): this one is a spent ticket.
            db.ChangeTracker.Clear();
            return SessionOutcome.Failed(TwoFactorFailure.SessionExpired);
        }
    }

    public async Task<SecurityStatus> GetSecurityStatusAsync(Guid accountId, CancellationToken cancellationToken)
    {
        var enabled = await db.TotpCredentials.AsNoTracking().AnyAsync(item => item.AccountId == accountId, cancellationToken);
        var remaining = await db.RecoveryCodes.AsNoTracking()
            .CountAsync(item => item.AccountId == accountId && item.UsedAt == null, cancellationToken);
        return new SecurityStatus(enabled, remaining);
    }

    public async Task CancelPendingAsync(string ticketToken, CancellationToken cancellationToken)
    {
        if (!PendingTicketCodec.IsWellFormed(ticketToken))
        {
            return;
        }

        var hash = PendingTicketCodec.Hash(ticketToken);
        await db.PendingLogins.Where(item => item.TokenHash == hash).ExecuteDeleteAsync(cancellationToken);
    }

    private async Task<PendingTicket> TryBeginPendingAsync(Guid accountId, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var enabled = await db.TotpCredentials.AsNoTracking().AnyAsync(item => item.AccountId == accountId, cancellationToken);
        var purpose = enabled ? PendingPurpose.Verify : PendingPurpose.Setup;
        var token = PendingTicketCodec.NewToken();
        var ticket = PendingLogin.Start(accountId, PendingTicketCodec.Hash(token), purpose, now);

        // The account row first (BR21.8): a lockout that committed after the password was checked leaves no ticket.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await guard.EnterAsync(accountId, cancellationToken))
        {
            throw new AccountLockedException(await guard.LockedUntilAfterRefusalAsync(cancellationToken));
        }

        await db.PendingLogins.Where(item => item.AccountId == accountId).ExecuteDeleteAsync(cancellationToken);
        db.PendingLogins.Add(ticket);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return new PendingTicket(token, ticket.ExpiresAt, enabled ? LoginNext.Verify : LoginNext.Setup);
    }

    private async Task<SessionOutcome> VerifyTotpAsync(PendingLogin ticket, string code, CancellationToken cancellationToken)
    {
        var accountId = ticket.AccountId;
        var now = clock.GetUtcNow();

        // The account row first (counter to 0, only while not locked; BR21.8), then the ticket is spent, then the
        // credential is read: a request that comes late finds the ticket gone (session_expired, BR11.4) instead of
        // a step that the winner already recorded. A wrong code or a key that cannot be read (a system error,
        // BR17.3) leaves the transaction without a commit, which gives back the ticket and the counter (BR11.3).
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await guard.EnterAndResetAsync(accountId, cancellationToken))
        {
            return SessionOutcome.Locked(await guard.LockedUntilAfterRefusalAsync(cancellationToken));
        }

        if (!await SpendTicketAsync(ticket.Id, now, cancellationToken))
        {
            return SessionOutcome.Failed(TwoFactorFailure.SessionExpired);
        }

        var credential = await db.TotpCredentials.AsNoTracking()
            .SingleOrDefaultAsync(item => item.AccountId == accountId, cancellationToken);
        if (credential is null)
        {
            return SessionOutcome.Failed(TwoFactorFailure.SessionExpired);
        }

        var key = protector.Unprotect(credential.EncryptedSecret, accountId);
        var step = totp.Validate(key, code, credential.LastUsedStep);
        if (step is null)
        {
            return SessionOutcome.Failed(TwoFactorFailure.InvalidCode);
        }

        var matched = step.Value;
        var recorded = await db.TotpCredentials
            .Where(item => item.AccountId == accountId && item.LastUsedStep < matched)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(item => item.LastUsedStep, matched)
                    .SetProperty(item => item.UpdatedAt, now),
                cancellationToken);
        if (recorded != 1)
        {
            // Another request used this step first (BR12.2).
            return SessionOutcome.Failed(TwoFactorFailure.InvalidCode);
        }

        var session = await sessions.CreateAsync(accountId, usedRecoveryCode: false, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return SessionOutcome.Opened(session);
    }

    private async Task<SessionOutcome> VerifyRecoveryAsync(PendingLogin ticket, string code, CancellationToken cancellationToken)
    {
        var normalized = RecoveryCodeHasher.Normalize(code);
        if (normalized is null)
        {
            // A code that cannot exist is refused without a query (BR13.2).
            return SessionOutcome.Failed(TwoFactorFailure.InvalidCode);
        }

        var accountId = ticket.AccountId;
        var hash = codeHasher.Hash(normalized);
        var now = clock.GetUtcNow();

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await guard.EnterAndResetAsync(accountId, cancellationToken))
        {
            return SessionOutcome.Locked(await guard.LockedUntilAfterRefusalAsync(cancellationToken));
        }

        if (!await SpendTicketAsync(ticket.Id, now, cancellationToken))
        {
            return SessionOutcome.Failed(TwoFactorFailure.SessionExpired);
        }

        var spent = await db.RecoveryCodes
            .Where(item => item.CodeHash == hash && item.AccountId == accountId && item.UsedAt == null)
            .ExecuteUpdateAsync(
                set => set
                    .SetProperty(item => item.UsedAt, now)
                    .SetProperty(item => item.UpdatedAt, now),
                cancellationToken);
        if (spent != 1)
        {
            // Unknown, wrong or used: the same answer, and the rollback keeps the ticket (BR13.4, BR11.3).
            return SessionOutcome.Failed(TwoFactorFailure.InvalidCode);
        }

        var session = await sessions.CreateAsync(accountId, usedRecoveryCode: true, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return SessionOutcome.Opened(session);
    }

    private async Task<SessionOutcome> TryCompleteSetupAsync(PendingLogin ticket, string[] hashes, CancellationToken cancellationToken)
    {
        var accountId = ticket.AccountId;
        var now = clock.GetUtcNow();

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        if (!await guard.EnterAndResetAsync(accountId, cancellationToken))
        {
            return SessionOutcome.Locked(await guard.LockedUntilAfterRefusalAsync(cancellationToken));
        }

        if (!await SpendTicketAsync(ticket.Id, now, cancellationToken))
        {
            return SessionOutcome.Failed(TwoFactorFailure.SessionExpired);
        }

        db.TotpCredentials.Add(TotpCredential.Create(accountId, ticket.PendingTotpSecret!, now, ticket.ConfirmedStep!.Value));
        foreach (var hash in hashes)
        {
            db.RecoveryCodes.Add(RecoveryCode.Create(accountId, hash));
        }

        await db.SaveChangesAsync(cancellationToken);
        var session = await sessions.CreateAsync(accountId, usedRecoveryCode: false, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return SessionOutcome.Opened(session);
    }

    /// <summary>
    /// The one-time gate: deletes the ticket if it is still there and not over. Of two requests with the
    /// same ticket only one deletes a row (BR11.4).
    /// </summary>
    private async Task<bool> SpendTicketAsync(Guid ticketId, DateTimeOffset now, CancellationToken cancellationToken) =>
        await db.PendingLogins
            .Where(item => item.Id == ticketId && item.ExpiresAt > now)
            .ExecuteDeleteAsync(cancellationToken) == 1;

    private async Task<PendingLogin?> FindTicketAsync(string? token, PendingPurpose purpose, CancellationToken cancellationToken)
    {
        // A value of the wrong shape cannot be a ticket: no query (NFR1.16).
        if (!PendingTicketCodec.IsWellFormed(token))
        {
            return null;
        }

        var hash = PendingTicketCodec.Hash(token!);
        var ticket = await db.PendingLogins.AsNoTracking()
            .SingleOrDefaultAsync(item => item.TokenHash == hash, cancellationToken);
        return ticket is not null && ticket.IsValid(clock.GetUtcNow(), purpose) ? ticket : null;
    }

    /// <summary>A separate statement after the ticket is stored: a failure here never fails the login.</summary>
    private async Task CleanUpTicketsAsync(CancellationToken cancellationToken)
    {
        try
        {
            var now = clock.GetUtcNow();
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"""
                DELETE FROM pending_logins WHERE id IN (
                  SELECT id FROM pending_logins WHERE expires_at <= {now} LIMIT {TicketCleanUpBatch})
                """,
                cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The message of a provider error can name the database host; only the type is logged.
            LogTicketCleanUpFailed(exception.GetType().Name);
        }
    }

    private static bool IsUniqueViolation(DbUpdateException exception, params string[] constraints) =>
        exception.InnerException is PostgresException { SqlState: UniqueViolation } postgres
        && postgres.ConstraintName is { } name
        && constraints.Contains(name, StringComparer.Ordinal);

    [LoggerMessage(Level = LogLevel.Error, Message = "The stored admin password hash is not valid; every login is refused until seed-admin runs again")]
    private partial void LogMalformedHash();

    [LoggerMessage(Level = LogLevel.Warning, Message = "Removing expired pending logins failed with {ErrorType}")]
    private partial void LogTicketCleanUpFailed(string errorType);
}

/// <summary>
/// Turns two factor off and ends the sessions in one transaction (BR16.1). It needs no encryption
/// key, so it runs on a server where the login is not enabled.
/// </summary>
public sealed class ResetAdminTwoFactorService(PortfolioDbContext db, TimeProvider clock, ISecurityAudit audit) : IResetAdminTwoFactor
{
    public async Task<ResetTwoFactorOutcome> ResetAsync(CancellationToken cancellationToken)
    {
        var accountId = await db.AdminAccounts.AsNoTracking().Select(item => (Guid?)item.Id).SingleOrDefaultAsync(cancellationToken);
        if (accountId is not { } id)
        {
            return ResetTwoFactorOutcome.NoAccount;
        }

        var enabled = await db.TotpCredentials.AsNoTracking().AnyAsync(item => item.AccountId == id, cancellationToken);

        var now = clock.GetUtcNow();
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        // The account row first, so this transaction queues behind a login in flight instead of crossing it (BR21.8).
        // A lockout does not stop the reset: it is an operator command and does not change the lockout.
        await db.AdminAccounts
            .Where(item => item.Id == id)
            .ExecuteUpdateAsync(set => set.SetProperty(item => item.UpdatedAt, now), cancellationToken);
        await db.TotpCredentials.Where(item => item.AccountId == id).ExecuteDeleteAsync(cancellationToken);
        await db.RecoveryCodes.Where(item => item.AccountId == id).ExecuteDeleteAsync(cancellationToken);
        await db.PendingLogins.Where(item => item.AccountId == id).ExecuteDeleteAsync(cancellationToken);
        if (enabled)
        {
            // With two factor off there is nothing to undo and no session ends (BR16.2); the event is still written (BR25.2).
            await db.AdminSessions
                .Where(item => item.AccountId == id && item.RevokedAt == null)
                .ExecuteUpdateAsync(set => set.SetProperty(item => item.RevokedAt, now), cancellationToken);
        }

        await audit.RecordAsync(SecurityEventTypes.TwoFactorReset, id, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        audit.Committed(SecurityEventTypes.TwoFactorReset, id);
        return enabled ? ResetTwoFactorOutcome.Reset : ResetTwoFactorOutcome.NotEnabled;
    }
}
