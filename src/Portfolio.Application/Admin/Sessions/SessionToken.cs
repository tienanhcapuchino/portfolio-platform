using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;

namespace Portfolio.Application.Admin.Sessions;

/// <summary>
/// The random token of a session (BR3.1). It is 32 random bytes, base64url in the cookie; only its
/// SHA-256 is stored, and the token alone is enough entropy that no slow hash is needed (NFR1.3).
/// </summary>
public static class SessionToken
{
    public const int ByteLength = 32;

    /// <summary>The length of a token in base64url without padding. A cookie longer than this is never a token.</summary>
    public const int TextLength = 43;

    public static string Generate() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(ByteLength));

    /// <summary>Lower case hexadecimal SHA-256 of the token text.</summary>
    public static string Hash(string token)
    {
        ArgumentNullException.ThrowIfNull(token);
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    }

    /// <summary>
    /// Whether a cookie value can be a token at all; anything else is answered as an unknown
    /// session without a database query.
    /// </summary>
    public static bool IsWellFormed(string? value) =>
        value is { Length: TextLength } && Base64Url.IsValid(value);
}
