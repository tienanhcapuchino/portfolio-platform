using System.Security.Cryptography;
using System.Text;

namespace Portfolio.Application.Admin.TwoFactor;

/// <summary>
/// The value of the <c>pf_pending</c> cookie: 32 random bytes in base64url. Only its SHA-256 (lower
/// case hexadecimal) is stored (NFR1.16).
/// </summary>
public static class PendingTicketCodec
{
    private const int TokenBytes = 32;

    /// <summary>43 characters: 32 bytes of base64url without padding.</summary>
    public const int TokenLength = 43;

    public static string NewToken() => Base64Url(RandomNumberGenerator.GetBytes(TokenBytes));

    public static string Hash(string token)
    {
        ArgumentNullException.ThrowIfNull(token);
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    }

    /// <summary>True for a value of the right shape; anything else cannot be a ticket and needs no query.</summary>
    public static bool IsWellFormed(string? token) =>
        token is { Length: TokenLength }
        && token.All(character => char.IsAsciiLetterOrDigit(character) || character is '-' or '_');

    private static string Base64Url(byte[] data) =>
        Convert.ToBase64String(data).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
