using Portfolio.Domain.Common;

namespace Portfolio.Domain.Contact;

/// <summary>
/// A message a visitor sent through the contact form, stored once every check passed (BR6.1). The address of
/// the sender is never kept: only <see cref="IpHash"/> and the <see cref="IpSalt"/> of this message. Reading,
/// marking and deleting by the owner belong to a later Unit; this Unit creates messages and purges old ones.
/// Lengths count Unicode code points, as the browser and the API do (BR4.1).
/// </summary>
public sealed class ContactMessage : Entity, IAuditable
{
    public const int NameMaxLength = 100;
    public const int EmailMaxLength = 254;
    public const int BodyMinLength = 10;
    public const int BodyMaxLength = 5000;

    /// <summary>SHA-256 as hexadecimal text.</summary>
    public const int IpHashLength = 64;

    public const int IpSaltBytes = 16;

    private ContactMessage()
    {
    }

    private ContactMessage(string name, string email, string body, string ipHash, byte[] ipSalt, DateTimeOffset receivedAt)
    {
        Name = name;
        Email = email;
        Body = body;
        IpHash = ipHash;
        IpSalt = ipSalt;
        ReceivedAt = receivedAt;
    }

    public string Name { get; private set; } = string.Empty;

    public string Email { get; private set; } = string.Empty;

    public string Body { get; private set; } = string.Empty;

    public string IpHash { get; private set; } = string.Empty;

    public byte[] IpSalt { get; private set; } = [];

    public DateTimeOffset ReceivedAt { get; private set; }

    /// <summary>Empty while the message is unread; the owner's inbox (a later Unit) sets it.</summary>
    public DateTimeOffset? ReadAt { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    /// <summary>The number of Unicode code points in the text, the unit of every length rule of the form.</summary>
    public static int LengthOf(string text)
    {
        ArgumentNullException.ThrowIfNull(text);
        return text.EnumerateRunes().Count();
    }

    /// <summary>
    /// Makes an unread message. The text fields are trimmed and must meet the length rules; the email format is
    /// the rule of the Application layer (BR4.2) and is not repeated here.
    /// </summary>
    public static ContactMessage Create(
        string name,
        string email,
        string body,
        string ipHash,
        byte[] ipSalt,
        DateTimeOffset receivedAt)
    {
        var trimmedName = Trimmed(name, nameof(name), 1, NameMaxLength);
        var trimmedEmail = Trimmed(email, nameof(email), 1, EmailMaxLength);
        var trimmedBody = Trimmed(body, nameof(body), BodyMinLength, BodyMaxLength);

        ArgumentNullException.ThrowIfNull(ipHash);
        ArgumentNullException.ThrowIfNull(ipSalt);
        if (ipHash.Length != IpHashLength || !ipHash.All(Uri.IsHexDigit))
        {
            throw new ArgumentException("The address hash must be a SHA-256 value in hexadecimal.", nameof(ipHash));
        }

        if (ipSalt.Length == 0)
        {
            throw new ArgumentException("The address salt must not be empty.", nameof(ipSalt));
        }

        return new ContactMessage(trimmedName, trimmedEmail, trimmedBody, ipHash, ipSalt, receivedAt);
    }

    private static string Trimmed(string value, string parameter, int min, int max)
    {
        ArgumentNullException.ThrowIfNull(value, parameter);
        var trimmed = value.Trim();
        var length = LengthOf(trimmed);
        if (length < min || length > max)
        {
            throw new ArgumentException($"The text must have from {min} to {max} characters.", parameter);
        }

        return trimmed;
    }
}
