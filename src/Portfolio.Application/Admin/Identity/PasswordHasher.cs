using System.Globalization;
using System.Security.Cryptography;

namespace Portfolio.Application.Admin.Identity;

/// <summary>What <see cref="PasswordHasher.Verify"/> found.</summary>
public enum PasswordCheck
{
    Match,
    Mismatch,

    /// <summary>The stored text is not a hash this code wrote, or its rounds are out of range (BR1.1).</summary>
    Malformed,
}

/// <summary>
/// PBKDF2-HMAC-SHA512 with a random 16 byte salt (BR1.1, NFR1.2). A hash describes itself as
/// <c>v1.&lt;rounds&gt;.&lt;salt&gt;.&lt;hash&gt;</c> (base64), so the number of rounds can be raised later
/// without breaking the stored one. Hashes are compared in constant time.
/// </summary>
public sealed class PasswordHasher
{
    public const string Version = "v1";

    private const int SaltLength = 16;
    private const int HashLength = 64;

    // A fixed password and salt for the work done when the email is unknown (BR2.2).
    private static readonly byte[] DummySalt = Convert.FromHexString("00112233445566778899aabbccddeeff");

    private readonly int _iterations;

    public PasswordHasher(int iterations)
    {
        if (!InRange(iterations))
        {
            throw new ArgumentOutOfRangeException(
                nameof(iterations),
                $"The rounds must be from {AdminAuthSettings.MinPasswordIterations} to {AdminAuthSettings.MaxPasswordIterations}.");
        }

        _iterations = iterations;
    }

    public string Hash(string password)
    {
        ArgumentNullException.ThrowIfNull(password);

        var salt = RandomNumberGenerator.GetBytes(SaltLength);
        var hash = Derive(password, salt, _iterations);
        return string.Join(
            '.',
            Version,
            _iterations.ToString(CultureInfo.InvariantCulture),
            Convert.ToBase64String(salt),
            Convert.ToBase64String(hash));
    }

    public PasswordCheck Verify(string password, string? stored)
    {
        ArgumentNullException.ThrowIfNull(password);

        if (!TryParse(stored, out var iterations, out var salt, out var expected))
        {
            return PasswordCheck.Malformed;
        }

        var actual = Derive(password, salt, iterations);
        return CryptographicOperations.FixedTimeEquals(actual, expected) ? PasswordCheck.Match : PasswordCheck.Mismatch;
    }

    /// <summary>The same work as a check, at the configured rounds, for an email nobody has (BR2.2).</summary>
    public void SpendVerificationTime(string password)
    {
        ArgumentNullException.ThrowIfNull(password);
        _ = Derive(password, DummySalt, _iterations);
    }

    private static bool InRange(int iterations) =>
        iterations is >= AdminAuthSettings.MinPasswordIterations and <= AdminAuthSettings.MaxPasswordIterations;

    private static byte[] Derive(string password, byte[] salt, int iterations) =>
        Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA512, HashLength);

    private static bool TryParse(string? stored, out int iterations, out byte[] salt, out byte[] hash)
    {
        iterations = 0;
        salt = [];
        hash = [];

        var parts = stored?.Split('.');
        if (parts is not { Length: 4 }
            || !string.Equals(parts[0], Version, StringComparison.Ordinal)
            || !int.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out iterations)
            || !InRange(iterations))
        {
            return false;
        }

        try
        {
            salt = Convert.FromBase64String(parts[2]);
            hash = Convert.FromBase64String(parts[3]);
        }
        catch (FormatException)
        {
            return false;
        }

        return salt.Length == SaltLength && hash.Length == HashLength;
    }
}
