using System.Security.Cryptography;
using System.Text;

namespace Portfolio.Application.Admin.TwoFactor;

/// <summary>Makes recovery codes: 10 characters of a 31 character alphabet, shown as <c>XXXXX-XXXXX</c> (BR13.1).</summary>
public static class RecoveryCodeGenerator
{
    /// <summary>No 0, 1, I, L or O, which are easy to confuse.</summary>
    public const string Alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

    public const int Length = 10;

    /// <summary>The codes of one setup, all different, in the display form.</summary>
    public static IReadOnlyList<string> NewSet(int count)
    {
        var codes = new List<string>(count);
        var seen = new HashSet<string>(StringComparer.Ordinal);
        while (codes.Count < count)
        {
            var raw = NewRaw();
            if (seen.Add(raw))
            {
                codes.Add(Format(raw));
            }
        }

        return codes;
    }

    private static string NewRaw()
    {
        var raw = new StringBuilder(Length);
        for (var index = 0; index < Length; index++)
        {
            // GetInt32 has no modulo bias.
            raw.Append(Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)]);
        }

        return raw.ToString();
    }

    private static string Format(string raw) => $"{raw[..5]}-{raw[5..]}";
}

/// <summary>
/// Normalizes and hashes recovery codes. The hash is an HMAC-SHA256 with a key derived by HKDF from the
/// encryption key, so a leaked copy of the database is not enough to guess the codes offline (BR13.2, BR17.1).
/// </summary>
public sealed class RecoveryCodeHasher
{
    public const string KeyInfo = "portfolio-admin/recovery-code/v1";

    private readonly byte[] _key;

    public RecoveryCodeHasher(byte[] encryptionKey)
    {
        ArgumentNullException.ThrowIfNull(encryptionKey);
        _key = HKDF.DeriveKey(HashAlgorithmName.SHA256, encryptionKey, 32, salt: [], info: Encoding.UTF8.GetBytes(KeyInfo));
    }

    /// <summary>
    /// Removes blanks and dashes and turns letters to upper case. Null when the result is not
    /// exactly 10 characters of the alphabet: such a code can be refused without a database query.
    /// </summary>
    public static string? Normalize(string? input)
    {
        if (input is null)
        {
            return null;
        }

        var builder = new StringBuilder(input.Length);
        foreach (var character in input)
        {
            if (character == '-' || char.IsWhiteSpace(character))
            {
                continue;
            }

            builder.Append(char.ToUpperInvariant(character));
        }

        var normalized = builder.ToString();
        return normalized.Length == RecoveryCodeGenerator.Length
            && normalized.All(character => RecoveryCodeGenerator.Alphabet.Contains(character, StringComparison.Ordinal))
            ? normalized
            : null;
    }

    /// <summary>Lower case hexadecimal HMAC-SHA256 of a normalized code.</summary>
    public string Hash(string normalized)
    {
        ArgumentNullException.ThrowIfNull(normalized);
        return Convert.ToHexStringLower(HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(normalized)));
    }
}
