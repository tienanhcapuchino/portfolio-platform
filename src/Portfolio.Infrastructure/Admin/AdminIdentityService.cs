using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Npgsql;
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
/// session store shares: it deletes the ticket first (the one-time gate), then spends the code with a
/// conditional update, then inserts the session. A gate that finds no row rolls the transaction back.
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
            return null;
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
                return null;
        }
    }

    public async Task<PendingTicket> BeginPendingAsync(Guid accountId, CancellationToken cancellationToken)
    {
        PendingTicket ticket;
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                ticket = await TryBeginPendingAsync(accountId, cancellationToken);
                break;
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
            return SessionOutcome.Failed(TwoFactorFailure.SessionExpired);
        }

        return kind == SecondFactorKind.Totp
            ? await VerifyTotpAsync(ticket, code, cancellationToken)
            : await VerifyRecoveryAsync(ticket, code, cancellationToken);
    }

    public async Task<SetupStartResult> StartSetupAsync(string ticketToken, CancellationToken cancellationToken)
    {
        var ticket = await FindTicketAsync(ticketToken, PendingPurpose.Setup, cancellationToken);
        if (ticket is null)
        {
            return new SetupStartResult(null);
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
            return new SetupConfirmResult(null, TwoFactorFailure.SessionExpired);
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
            return new SetupConfirmResult(null, TwoFactorFailure.InvalidCode);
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

        return written == 1
            ? new SetupConfirmResult(codes, TwoFactorFailure.None)
            : new SetupConfirmResult(null, TwoFactorFailure.NotAllowed);
    }

    public async Task<SessionOutcome> CompleteSetupAsync(string ticketToken, CancellationToken cancellationToken)
    {
        var ticket = await FindTicketAsync(ticketToken, PendingPurpose.Setup, cancellationToken);
        if (ticket is null)
        {
            return SessionOutcome.Failed(TwoFactorFailure.SessionExpired);
        }

        if (!ticket.IsConfirmed || ticket.PendingTotpSecret is null)
        {
            return SessionOutcome.Failed(TwoFactorFailure.NotAllowed);
        }

        var hashes = JsonSerializer.Deserialize<string[]>(ticket.PendingRecoveryCodeHashes!)!;
        try
        {
            return await TryCompleteSetupAsync(ticket, hashes, cancellationToken);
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

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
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

        // The ticket is spent first, then the credential is read: a request that comes late finds the ticket
        // gone (session_expired, BR11.4) instead of a step that the winner already recorded. A wrong code or a
        // key that cannot be read (a system error, BR17.3) leaves the transaction without a commit, which
        // gives the ticket back (BR11.3).
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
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
public sealed class ResetAdminTwoFactorService(PortfolioDbContext db, TimeProvider clock) : IResetAdminTwoFactor
{
    public async Task<ResetTwoFactorOutcome> ResetAsync(CancellationToken cancellationToken)
    {
        var accountId = await db.AdminAccounts.AsNoTracking().Select(item => (Guid?)item.Id).SingleOrDefaultAsync(cancellationToken);
        if (accountId is not { } id)
        {
            return ResetTwoFactorOutcome.NoAccount;
        }

        if (!await db.TotpCredentials.AsNoTracking().AnyAsync(item => item.AccountId == id, cancellationToken))
        {
            // Nothing to reset: nothing is written and no session ends (BR16.2).
            return ResetTwoFactorOutcome.NotEnabled;
        }

        var now = clock.GetUtcNow();
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.TotpCredentials.Where(item => item.AccountId == id).ExecuteDeleteAsync(cancellationToken);
        await db.RecoveryCodes.Where(item => item.AccountId == id).ExecuteDeleteAsync(cancellationToken);
        await db.PendingLogins.Where(item => item.AccountId == id).ExecuteDeleteAsync(cancellationToken);
        await db.AdminSessions
            .Where(item => item.AccountId == id && item.RevokedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(item => item.RevokedAt, now), cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return ResetTwoFactorOutcome.Reset;
    }
}
