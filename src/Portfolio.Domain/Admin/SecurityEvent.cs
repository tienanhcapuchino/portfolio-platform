using Portfolio.Domain.Common;

namespace Portfolio.Domain.Admin;

/// <summary>The kinds of security event; the stored value is exactly one of these (BR24.1).</summary>
public static class SecurityEventTypes
{
    public const string AccountLocked = "account_locked";
    public const string AdminSeeded = "admin_seeded";
    public const string TwoFactorReset = "two_factor_reset";

    public static IReadOnlyList<string> All { get; } = [AccountLocked, AdminSeeded, TwoFactorReset];

    public static bool IsKnown(string? type) => type is not null && All.Contains(type, StringComparer.Ordinal);
}

/// <summary>
/// A row of the security trail: what happened, when and to which account. It has no free text, so no
/// password, code, ticket, cookie, email or address can end up in it (BR24.2, NFR1.27).
/// </summary>
public sealed class SecurityEvent : Entity, IAuditable
{
    private SecurityEvent()
    {
    }

    private SecurityEvent(string type, DateTimeOffset occurredAt, Guid accountId)
    {
        Type = type;
        OccurredAt = occurredAt;
        AccountId = accountId;
    }

    public string Type { get; private set; } = string.Empty;

    public DateTimeOffset OccurredAt { get; private set; }

    public Guid AccountId { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public static SecurityEvent Create(string type, DateTimeOffset occurredAt, Guid accountId) =>
        SecurityEventTypes.IsKnown(type)
            ? new SecurityEvent(type, occurredAt, accountId)
            : throw new ArgumentException("The security event type is not one of the known types.", nameof(type));
}
