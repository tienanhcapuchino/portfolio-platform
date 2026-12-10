using Portfolio.Domain.Common;

namespace Portfolio.Domain.Admin;

/// <summary>What a pending login is for (BR11.1).</summary>
public enum PendingPurpose
{
    /// <summary>The account has two factor on; the second step is a code.</summary>
    Verify,

    /// <summary>The account has no two factor yet; the admin sets it up.</summary>
    Setup,
}

/// <summary>
/// The ticket between the password step and the second step or the setup (BR11). The cookie holds a
/// random value; this row holds only its SHA-256. A ticket never lives longer than its absolute end
/// and one account has at most one.
/// </summary>
public sealed class PendingLogin : Entity, IAuditable
{
    public static readonly TimeSpan VerifyLifetime = TimeSpan.FromMinutes(5);

    public static readonly TimeSpan SetupLifetime = TimeSpan.FromMinutes(15);

    private PendingLogin()
    {
    }

    private PendingLogin(Guid accountId, string tokenHash, PendingPurpose purpose, DateTimeOffset now)
    {
        AccountId = accountId;
        TokenHash = tokenHash;
        Purpose = purpose;
        ExpiresAt = now + (purpose == PendingPurpose.Verify ? VerifyLifetime : SetupLifetime);
    }

    public Guid AccountId { get; private set; }

    public string TokenHash { get; private set; } = string.Empty;

    public PendingPurpose Purpose { get; private set; }

    /// <summary>The encrypted key of a setup that was started and not yet completed.</summary>
    public string? PendingTotpSecret { get; private set; }

    /// <summary>The ten code hashes (a JSON array); set once the setup was confirmed (BR14.2).</summary>
    public string? PendingRecoveryCodeHashes { get; private set; }

    /// <summary>The time step of the confirming code; it becomes the last used step on completion.</summary>
    public long? ConfirmedStep { get; private set; }

    public DateTimeOffset ExpiresAt { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public static PendingLogin Start(Guid accountId, string tokenHash, PendingPurpose purpose, DateTimeOffset now)
    {
        if (string.IsNullOrEmpty(tokenHash))
        {
            throw new ArgumentException("The token hash must not be empty.", nameof(tokenHash));
        }

        return new PendingLogin(accountId, tokenHash, purpose, now);
    }

    /// <summary>Valid before its absolute end and for the purpose the endpoint needs (BR11.2).</summary>
    public bool IsValid(DateTimeOffset now, PendingPurpose purpose) => Purpose == purpose && now < ExpiresAt;

    /// <summary>
    /// Stores a new unconfirmed key and forgets any earlier confirmation (BR14.1). Persistence writes
    /// the same change in one statement, so a start that runs beside a confirm leaves nothing behind.
    /// </summary>
    public void StartSetup(string encryptedSecret)
    {
        if (Purpose != PendingPurpose.Setup)
        {
            throw new InvalidOperationException("Only a setup ticket can start a setup.");
        }

        if (string.IsNullOrEmpty(encryptedSecret))
        {
            throw new ArgumentException("The encrypted secret must not be empty.", nameof(encryptedSecret));
        }

        PendingTotpSecret = encryptedSecret;
        PendingRecoveryCodeHashes = null;
        ConfirmedStep = null;
    }

    /// <summary>Stores the hashes of the ten codes and the step of the confirming code (BR14.2).</summary>
    public void Confirm(string recoveryCodeHashes, long step)
    {
        if (PendingTotpSecret is null || IsConfirmed)
        {
            throw new InvalidOperationException("The setup must be started and not yet confirmed.");
        }

        PendingRecoveryCodeHashes = recoveryCodeHashes;
        ConfirmedStep = step;
    }

    /// <summary>The setup was confirmed: the ten hashes and the step were stored.</summary>
    public bool IsConfirmed => PendingRecoveryCodeHashes is not null && ConfirmedStep is not null;
}
