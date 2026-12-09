using System.Net.Mail;

namespace Portfolio.Application.Admin.Identity;

/// <summary>
/// The one definition of a usable email for the admin: the seed command and the login use it so an
/// email the owner could not log in with is never seeded (BR1.5, BR2.3).
/// </summary>
public static class EmailAddressRule
{
    public const int PasswordMaxLength = 1024;

    /// <summary>True for a bare address of at most 254 characters: no display name, no comment, no blanks.</summary>
    public static bool IsValid(string? email)
    {
        var trimmed = email?.Trim();
        if (string.IsNullOrEmpty(trimmed) || trimmed.Length > Portfolio.Domain.Admin.AdminAccount.EmailMaxLength)
        {
            return false;
        }

        return MailAddress.TryCreate(trimmed, out var address)
            && string.Equals(address.Address, trimmed, StringComparison.Ordinal)
            && trimmed.Count(character => character == '@') == 1
            && address.Host.Contains('.', StringComparison.Ordinal);
    }
}
