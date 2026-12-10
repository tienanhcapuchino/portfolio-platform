using System.Buffers.Binary;
using System.Globalization;
using System.Security.Cryptography;

namespace Portfolio.Application.Admin.TwoFactor;

/// <summary>
/// Time based one time codes of RFC 6238: HMAC-SHA1, 6 digits, 30 second steps, so that every common
/// authenticator app accepts the key (BR12.1). The check tries the steps T-1, T and T+1, compares
/// each in constant time and does not stop at the first match.
/// </summary>
public sealed class TotpGenerator(TimeProvider clock)
{
    public const int StepSeconds = 30;

    public const int Digits = 6;

    public const int KeyBytes = 20;

    private const int Modulus = 1_000_000;

    /// <summary>The step that holds an instant: Unix seconds divided by 30.</summary>
    public static long StepOf(DateTimeOffset instant) => instant.ToUnixTimeSeconds() / StepSeconds;

    public long CurrentStep() => StepOf(clock.GetUtcNow());

    /// <summary>A new random key of 20 bytes (160 bit).</summary>
    public static byte[] NewKey() => RandomNumberGenerator.GetBytes(KeyBytes);

    /// <summary>The six digit code of a key for a step.</summary>
    public static string Compute(ReadOnlySpan<byte> key, long step)
    {
        Span<byte> counter = stackalloc byte[8];
        BinaryPrimitives.WriteInt64BigEndian(counter, step);

        Span<byte> hash = stackalloc byte[HMACSHA1.HashSizeInBytes];
        HMACSHA1.HashData(key, counter, hash);

        var offset = hash[^1] & 0x0F;
        var binary = ((hash[offset] & 0x7F) << 24)
            | (hash[offset + 1] << 16)
            | (hash[offset + 2] << 8)
            | hash[offset + 3];
        return (binary % Modulus).ToString("D6", CultureInfo.InvariantCulture);
    }

    /// <summary>
    /// The step the code matches, or null. When <paramref name="lastUsedStep"/> is given only a higher
    /// step is accepted (replay protection, BR12.2); null skips that rule (the confirm of a setup).
    /// </summary>
    public long? Validate(ReadOnlySpan<byte> key, string code, long? lastUsedStep)
    {
        ArgumentNullException.ThrowIfNull(code);

        var current = CurrentStep();
        var candidate = System.Text.Encoding.ASCII.GetBytes(code);
        long? match = null;

        // All three steps are always computed and compared, so the time does not tell which matched.
        for (var step = current - 1; step <= current + 1; step++)
        {
            var expected = System.Text.Encoding.ASCII.GetBytes(Compute(key, step));
            var equal = candidate.Length == expected.Length && CryptographicOperations.FixedTimeEquals(candidate, expected);
            if (equal && (lastUsedStep is null || step > lastUsedStep) && match is null)
            {
                match = step;
            }
        }

        return match;
    }
}
