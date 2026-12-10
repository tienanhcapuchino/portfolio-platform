using Portfolio.Domain.Common;

namespace Portfolio.Domain.Admin;

/// <summary>
/// The one account of the site owner, created or updated by the <c>seed-admin</c> command. The
/// password is only ever held as a self describing hash (BR1.1); there is at most one row, which
/// the persistence layer enforces with a constant unique key.
/// </summary>
public sealed class AdminAccount : Entity, IAuditable
{
    public const int EmailMaxLength = 254;

    private AdminAccount()
    {
    }

    private AdminAccount(string email, string passwordHash)
    {
        Email = NormalizeEmail(email);
        PasswordHash = RequiredHash(passwordHash);
    }

    /// <summary>Trimmed and lower case; every comparison of an email uses this form (BR1.1, BR2.2).</summary>
    public string Email { get; private set; } = string.Empty;

    public string PasswordHash { get; private set; } = string.Empty;

    /// <summary>
    /// Consecutive wrong second step answers since the last success or lockout; never above
    /// <see cref="MaxFailedAttemptsLimit"/> (BR20.2, BR20.3).
    /// </summary>
    public int FailedAttempts { get; private set; }

    /// <summary>The instant the lockout ends; null when the account is not locked (BR20.1).</summary>
    public DateTimeOffset? LockedUntil { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    /// <summary>The highest value the failed attempt counter can hold (and the highest configurable threshold).</summary>
    public const int MaxFailedAttemptsLimit = 20;

    public static AdminAccount Create(string email, string passwordHash) => new(email, passwordHash);

    /// <summary>The form an email is stored and compared in: no surrounding blanks, lower case.</summary>
    public static string NormalizeEmail(string? email) =>
        TryNormalizeEmail(email, out var normalized)
            ? normalized
            : throw new ArgumentException(
                $"The email must have 1 to {EmailMaxLength} characters.",
                nameof(email));

    /// <summary>False for an email that is empty or longer than the limit; a login with it never matches.</summary>
    public static bool TryNormalizeEmail(string? email, out string normalized)
    {
        normalized = (email ?? string.Empty).Trim().ToLowerInvariant();
        return normalized.Length is > 0 and <= EmailMaxLength;
    }

    /// <summary>Replaces the hash; the other state of the account stays as it is (BR1.2).</summary>
    public void ChangePassword(string passwordHash) => PasswordHash = RequiredHash(passwordHash);

    /// <summary>True while the lockout has not yet ended at <paramref name="now"/> (BR20.1).</summary>
    public bool IsLocked(DateTimeOffset now) => LockedUntil is { } until && until > now;

    /// <summary>Clears the counter and the lockout; used by <c>seed-admin</c> (BR25.3).</summary>
    public void ClearLockout()
    {
        FailedAttempts = 0;
        LockedUntil = null;
    }

    private static string RequiredHash(string? passwordHash) =>
        string.IsNullOrEmpty(passwordHash)
            ? throw new ArgumentException("The password hash must not be empty.", nameof(passwordHash))
            : passwordHash;
}
