using System.Security.Cryptography;
using System.Text;

namespace Portfolio.Application.Revalidation;

/// <summary>
/// The signature of C8 (NFR6.28): lower case hex of HMAC-SHA256 over <c>"&lt;X-Timestamp&gt;.&lt;body&gt;"</c>.
/// The timestamp is inside the signed text, so a recorded call cannot be replayed with a new time.
/// </summary>
public static class RevalidationSignature
{
    public const string SignatureHeader = "X-Signature";
    public const string TimestampHeader = "X-Timestamp";

    /// <summary>Shortest secret accepted in production.</summary>
    public const int MinimumSecretLength = 32;

    public static string Sign(string secret, string timestamp, string body)
    {
        ArgumentException.ThrowIfNullOrEmpty(secret);
        ArgumentNullException.ThrowIfNull(timestamp);
        ArgumentNullException.ThrowIfNull(body);
        var hash = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{timestamp}.{body}"));
        return Convert.ToHexStringLower(hash);
    }
}
