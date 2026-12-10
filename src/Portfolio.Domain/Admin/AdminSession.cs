using Portfolio.Domain.Common;

namespace Portfolio.Domain.Admin;

/// <summary>
/// A full login session, stored on the server. The cookie holds a random token; this row holds only
/// the SHA-256 of it (BR3.1). It is valid while it is not revoked, before its absolute end and while
/// it was seen within the idle time (BR3.2).
/// </summary>
public sealed class AdminSession : Entity
{
    public static readonly TimeSpan AbsoluteLifetime = TimeSpan.FromDays(7);

    public static readonly TimeSpan IdleTimeout = TimeSpan.FromHours(8);

    /// <summary>A busy session does not write the database on every request.</summary>
    public static readonly TimeSpan TouchInterval = TimeSpan.FromMinutes(1);

    private AdminSession()
    {
    }

    private AdminSession(Guid accountId, string tokenHash, DateTimeOffset now, bool usedRecoveryCode)
    {
        AccountId = accountId;
        TokenHash = tokenHash;
        CreatedAt = now;
        LastSeenAt = now;
        ExpiresAt = now + AbsoluteLifetime;
        UsedRecoveryCode = usedRecoveryCode;
    }

    public Guid AccountId { get; private set; }

    /// <summary>True when the session was opened with a recovery code instead of an app code (BR13.5).</summary>
    public bool UsedRecoveryCode { get; private set; }

    /// <summary>Lower case hexadecimal SHA-256 of the token; the token itself is never stored.</summary>
    public string TokenHash { get; private set; } = string.Empty;

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset LastSeenAt { get; private set; }

    /// <summary>Created plus seven days; it never changes.</summary>
    public DateTimeOffset ExpiresAt { get; private set; }

    public DateTimeOffset? RevokedAt { get; private set; }

    public static AdminSession Start(Guid accountId, string tokenHash, DateTimeOffset now, bool usedRecoveryCode = false)
    {
        if (string.IsNullOrEmpty(tokenHash))
        {
            throw new ArgumentException("The token hash must not be empty.", nameof(tokenHash));
        }

        return new AdminSession(accountId, tokenHash, now, usedRecoveryCode);
    }

    /// <summary>
    /// A clock that jumped back gives a negative idle time, which does not end the session; the
    /// absolute end still does.
    /// </summary>
    public bool IsValid(DateTimeOffset now) =>
        RevokedAt is null && now < ExpiresAt && now - LastSeenAt < IdleTimeout;

    public bool IsDueForTouch(DateTimeOffset now) => now - LastSeenAt >= TouchInterval;

    /// <summary>Extends the idle time. It does nothing and returns false when a write is not due yet.</summary>
    public bool Touch(DateTimeOffset now)
    {
        if (!IsDueForTouch(now))
        {
            return false;
        }

        LastSeenAt = now;
        return true;
    }

    /// <summary>Ends the session; a second call keeps the first instant.</summary>
    public void Revoke(DateTimeOffset now) => RevokedAt ??= now;

    /// <summary>True for a row the clean up may delete (BR3.6): over, idle too long or revoked.</summary>
    public bool IsDisposable(DateTimeOffset now) =>
        RevokedAt is not null || now >= ExpiresAt || now - LastSeenAt >= IdleTimeout;
}
