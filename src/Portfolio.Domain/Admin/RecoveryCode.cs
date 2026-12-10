using Portfolio.Domain.Common;

namespace Portfolio.Domain.Admin;

/// <summary>One single use recovery code; only its HMAC is stored (BR13.2, BR13.3).</summary>
public sealed class RecoveryCode : Entity, IAuditable
{
    /// <summary>How many codes one setup creates (BR13.1).</summary>
    public const int CountPerSetup = 10;

    private RecoveryCode()
    {
    }

    private RecoveryCode(Guid accountId, string codeHash)
    {
        AccountId = accountId;
        CodeHash = codeHash;
    }

    public Guid AccountId { get; private set; }

    /// <summary>Lower case hexadecimal HMAC-SHA256 of the normalized code.</summary>
    public string CodeHash { get; private set; } = string.Empty;

    /// <summary>Set when the code is used; null means it can still be used.</summary>
    public DateTimeOffset? UsedAt { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public static RecoveryCode Create(Guid accountId, string codeHash)
    {
        if (string.IsNullOrEmpty(codeHash))
        {
            throw new ArgumentException("The code hash must not be empty.", nameof(codeHash));
        }

        return new RecoveryCode(accountId, codeHash);
    }
}
