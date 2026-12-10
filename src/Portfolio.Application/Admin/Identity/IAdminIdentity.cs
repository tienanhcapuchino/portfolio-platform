using Portfolio.Application.Admin.Sessions;

namespace Portfolio.Application.Admin.Identity;

/// <summary>The account that passed the password step; the password hash never leaves the identity service.</summary>
public sealed record AdminLogin(Guid AccountId, string Email);

/// <summary>What the admin has to do after the password step (BR11.1).</summary>
public enum LoginNext
{
    /// <summary>Two factor is on: enter a code.</summary>
    Verify,

    /// <summary>Two factor is not on yet: set it up.</summary>
    Setup,
}

/// <summary>A new ticket: the token goes into the <c>pf_pending</c> cookie once and is never stored.</summary>
public sealed record PendingTicket(string Token, DateTimeOffset ExpiresAt, LoginNext Next);

/// <summary>Which kind of code the second step carries (BR12.3).</summary>
public enum SecondFactorKind
{
    Totp,
    Recovery,
}

/// <summary>Why a second step or a setup step did not go through (BR11.2, BR12.3, BR14).</summary>
public enum TwoFactorFailure
{
    /// <summary>Not an error.</summary>
    None,

    /// <summary>A code that is not accepted for any reason: wrong, used, replayed, wrongly shaped (BR13.4).</summary>
    InvalidCode,

    /// <summary>The ticket is missing, unknown, over, for another purpose or already spent (BR11.2, BR11.4).</summary>
    SessionExpired,

    /// <summary>The step is not allowed in the state of the setup (BR14.2, BR14.3).</summary>
    NotAllowed,

    /// <summary>The account is locked: an answer with <c>LockedUntil</c> set, whatever the code was (BR20.4, BR21.6).</summary>
    AccountLocked,
}

/// <summary>
/// The account is locked at the moment of a password step: thrown by <c>LoginAsync</c> and
/// <c>BeginPendingAsync</c> (BR21.1, BR21.8). It carries the end of the lockout and nothing else.
/// </summary>
public sealed class AccountLockedException(DateTimeOffset lockedUntil) : Exception("The admin account is locked.")
{
    public DateTimeOffset LockedUntil { get; } = lockedUntil;
}

/// <summary>The answer of a step that can end in a session: the session when it worked, else the reason.</summary>
public sealed record SessionOutcome(IssuedSession? Session, TwoFactorFailure Failure, DateTimeOffset? LockedUntil = null)
{
    public static SessionOutcome Opened(IssuedSession session) => new(session, TwoFactorFailure.None);

    public static SessionOutcome Failed(TwoFactorFailure failure) => new(null, failure);

    public static SessionOutcome Locked(DateTimeOffset lockedUntil) => new(null, TwoFactorFailure.AccountLocked, lockedUntil);
}

/// <summary>The key of a started setup, for the app and for typing by hand (BR14.1).</summary>
public sealed record SetupKey(string Secret, string OtpauthUri, DateTimeOffset ExpiresAt);

/// <summary>The answer of <c>setup/start</c>; null key means the ticket is not valid.</summary>
public sealed record SetupStartResult(SetupKey? Key, DateTimeOffset? LockedUntil = null);

/// <summary>The answer of <c>setup/confirm</c>: the ten codes in plain text, once, when it worked.</summary>
public sealed record SetupConfirmResult(IReadOnlyList<string>? RecoveryCodes, TwoFactorFailure Failure, DateTimeOffset? LockedUntil = null);

/// <summary>What the session endpoint reports about two factor (BR15.1).</summary>
public sealed record SecurityStatus(bool TwoFactorEnabled, int RecoveryCodesRemaining);

/// <summary>Login of the one admin account: the password step, the second step and the setup (BR2, BR11 to BR15).</summary>
public interface IAdminIdentity
{
    /// <summary>
    /// The end of the lockout when the account is locked now, else null: the lock gate at the start of
    /// every step (BR21.1). One read of the one account row; no account means not locked.
    /// </summary>
    Task<DateTimeOffset?> GetLockedUntilAsync(CancellationToken cancellationToken);

    /// <summary>
    /// The account when the email and password match; null for an unknown email and for a wrong
    /// password alike, after the same amount of hashing work. It never opens a session (BR19.1). A
    /// wrong password counts as a failed attempt of the account; an unknown email does not (BR21.2).
    /// </summary>
    /// <exception cref="AccountLockedException">The account is locked, or this attempt locked it (BR20.3).</exception>
    Task<AdminLogin?> LoginAsync(string email, string password, CancellationToken cancellationToken);

    /// <summary>
    /// Replaces the ticket of the account with a new one: <c>verify</c> when two factor is on, else
    /// <c>setup</c> (BR11.1). Up to 100 expired tickets are removed afterwards.
    /// </summary>
    /// <exception cref="AccountLockedException">A lockout committed since the password was checked (BR21.8).</exception>
    Task<PendingTicket> BeginPendingAsync(Guid accountId, CancellationToken cancellationToken);

    /// <summary>
    /// The second step: a TOTP code or a recovery code. On success the code is spent, the ticket is
    /// deleted and the session is stored in one transaction (BR12.4, BR13.5).
    /// </summary>
    /// <exception cref="TwoFactor.SecretProtectionException">The stored key cannot be decrypted (BR17.3).</exception>
    Task<SessionOutcome> VerifySecondFactorAsync(string ticketToken, SecondFactorKind kind, string code, CancellationToken cancellationToken);

    /// <summary>Makes a new key for the setup of the ticket and stores it, encrypted, in the ticket (BR14.1).</summary>
    Task<SetupStartResult> StartSetupAsync(string ticketToken, CancellationToken cancellationToken);

    /// <summary>Checks a code against the new key and, when right, makes the ten recovery codes (BR14.2).</summary>
    Task<SetupConfirmResult> ConfirmSetupAsync(string ticketToken, string code, CancellationToken cancellationToken);

    /// <summary>Turns two factor on and opens the session in one transaction (BR14.3).</summary>
    Task<SessionOutcome> CompleteSetupAsync(string ticketToken, CancellationToken cancellationToken);

    Task<SecurityStatus> GetSecurityStatusAsync(Guid accountId, CancellationToken cancellationToken);

    /// <summary>Deletes the ticket of the token if there is one: logout and "back" (BR11.5).</summary>
    Task CancelPendingAsync(string ticketToken, CancellationToken cancellationToken);
}

/// <summary>What the <c>reset-admin-2fa</c> command did (BR16).</summary>
public enum ResetTwoFactorOutcome
{
    Reset,
    NotEnabled,
    NoAccount,
}

/// <summary>Turns two factor off for the one account and ends its sessions (BR16.1, BR16.2).</summary>
public interface IResetAdminTwoFactor
{
    Task<ResetTwoFactorOutcome> ResetAsync(CancellationToken cancellationToken);
}

/// <summary>What the <c>seed-admin</c> command did (BR1.1, BR1.2, BR1.4).</summary>
public enum SeedAdminOutcome
{
    Created,
    PasswordChanged,

    /// <summary>An account with another email exists; nothing was written.</summary>
    OtherAccountExists,
}

/// <summary>Creates the admin account or changes its password.</summary>
public interface ISeedAdmin
{
    Task<SeedAdminOutcome> SeedAsync(string email, string password, CancellationToken cancellationToken);
}
