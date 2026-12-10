using System.Security.Cryptography;
using System.Text;

namespace Portfolio.Application.Admin.TwoFactor;

/// <summary>
/// Thrown when a stored key cannot be decrypted: the wrong encryption key, other associated data, an
/// unknown prefix or changed data. The message is fixed and never carries a key, a ciphertext or an
/// account id, and no inner exception is kept (BR17.3, NFR2.4).
/// </summary>
public sealed class SecretProtectionException() : Exception("The stored secret could not be decrypted.");

/// <summary>
/// Encrypts the TOTP key with AES-256-GCM (BR17.1). The stored form is
/// <c>v1.&lt;base64(nonce 12 bytes | cipher text | tag 16 bytes)&gt;</c>; the associated data is
/// <c>totp-secret:&lt;accountId&gt;</c>, so a value cannot be moved to another account.
/// </summary>
public sealed class SecretProtector
{
    public const string Prefix = "v1.";

    private const int NonceBytes = 12;
    private const int TagBytes = 16;

    private readonly byte[] _key;

    public SecretProtector(byte[] key)
    {
        ArgumentNullException.ThrowIfNull(key);
        if (key.Length != AdminAuthSettings.EncryptionKeyBytes)
        {
            throw new ArgumentException("The encryption key must be 32 bytes.", nameof(key));
        }

        _key = (byte[])key.Clone();
    }

    public string Protect(ReadOnlySpan<byte> plain, Guid accountId)
    {
        var nonce = RandomNumberGenerator.GetBytes(NonceBytes);
        var cipher = new byte[plain.Length];
        var tag = new byte[TagBytes];

        using var aes = new AesGcm(_key, TagBytes);
        aes.Encrypt(nonce, plain, cipher, tag, AssociatedData(accountId));

        var packed = new byte[NonceBytes + cipher.Length + TagBytes];
        nonce.CopyTo(packed, 0);
        cipher.CopyTo(packed, NonceBytes);
        tag.CopyTo(packed, NonceBytes + cipher.Length);
        return Prefix + Convert.ToBase64String(packed);
    }

    /// <exception cref="SecretProtectionException">For any value this instance did not write for that account.</exception>
    public byte[] Unprotect(string stored, Guid accountId)
    {
        ArgumentNullException.ThrowIfNull(stored);
        if (!stored.StartsWith(Prefix, StringComparison.Ordinal))
        {
            throw new SecretProtectionException();
        }

        byte[] packed;
        try
        {
            packed = Convert.FromBase64String(stored[Prefix.Length..]);
        }
        catch (FormatException)
        {
            throw new SecretProtectionException();
        }

        if (packed.Length < NonceBytes + TagBytes)
        {
            throw new SecretProtectionException();
        }

        var nonce = packed.AsSpan(0, NonceBytes);
        var cipher = packed.AsSpan(NonceBytes, packed.Length - NonceBytes - TagBytes);
        var tag = packed.AsSpan(packed.Length - TagBytes, TagBytes);
        var plain = new byte[cipher.Length];

        try
        {
            using var aes = new AesGcm(_key, TagBytes);
            aes.Decrypt(nonce, cipher, tag, plain, AssociatedData(accountId));
        }
        catch (CryptographicException)
        {
            throw new SecretProtectionException();
        }

        return plain;
    }

    private static byte[] AssociatedData(Guid accountId) =>
        Encoding.UTF8.GetBytes($"totp-secret:{accountId:D}");
}
