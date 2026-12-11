using System.Security.Cryptography;
using System.Text;

namespace Portfolio.Application.Contact;

/// <summary>The salted hash of an address and the salt that made it; the address itself is not part of it.</summary>
public sealed record HashedAddress(string Hash, byte[] Salt);

/// <summary>
/// Makes the value stored in place of the sender's address (BR6.1): SHA-256 of a random salt of this message
/// followed by the normalised address, as lowercase hexadecimal. Two messages from one address have different
/// hashes. The salt is stored next to the hash, so this only guarantees that the address is not stored as text;
/// it does not stop someone with the database from trying every address (accepted at Functional Design).
/// </summary>
public static class IpHasher
{
    public static HashedAddress Create(string normalisedAddress)
    {
        var salt = RandomNumberGenerator.GetBytes(Portfolio.Domain.Contact.ContactMessage.IpSaltBytes);
        return new HashedAddress(Compute(salt, normalisedAddress), salt);
    }

    public static string Compute(byte[] salt, string normalisedAddress)
    {
        ArgumentNullException.ThrowIfNull(salt);
        ArgumentNullException.ThrowIfNull(normalisedAddress);

        var address = Encoding.UTF8.GetBytes(normalisedAddress);
        var input = new byte[salt.Length + address.Length];
        salt.CopyTo(input, 0);
        address.CopyTo(input, salt.Length);
        return Convert.ToHexStringLower(SHA256.HashData(input));
    }
}
