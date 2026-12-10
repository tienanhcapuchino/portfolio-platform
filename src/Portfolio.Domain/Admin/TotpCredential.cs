using Portfolio.Domain.Common;

namespace Portfolio.Domain.Admin;

/// <summary>
/// The TOTP key of the account, which exists only after the setup finished: its existence is "two
/// factor is on" (BR14.3). The key is stored only encrypted (BR17.1). The secret is never updated in
/// place: a new key needs a reset and a new setup.
/// </summary>
public sealed class TotpCredential : Entity, IAuditable
{
    private TotpCredential()
    {
    }

    private TotpCredential(Guid accountId, string encryptedSecret, DateTimeOffset enabledAt, long lastUsedStep)
    {
        AccountId = accountId;
        EncryptedSecret = encryptedSecret;
        EnabledAt = enabledAt;
        LastUsedStep = lastUsedStep;
    }

    public Guid AccountId { get; private set; }

    /// <summary><c>v1.</c> followed by the AES-256-GCM output; never the plain key.</summary>
    public string EncryptedSecret { get; private set; } = string.Empty;

    public DateTimeOffset EnabledAt { get; private set; }

    /// <summary>The highest time step already accepted; a code is valid only for a higher step (BR12.2).</summary>
    public long LastUsedStep { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public static TotpCredential Create(Guid accountId, string encryptedSecret, DateTimeOffset enabledAt, long lastUsedStep)
    {
        if (string.IsNullOrEmpty(encryptedSecret))
        {
            throw new ArgumentException("The encrypted secret must not be empty.", nameof(encryptedSecret));
        }

        return new TotpCredential(accountId, encryptedSecret, enabledAt, lastUsedStep);
    }
}
