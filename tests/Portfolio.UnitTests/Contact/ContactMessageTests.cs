using Portfolio.Domain.Contact;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class ContactMessageTests
{
    private static readonly DateTimeOffset Received = new(2026, 12, 11, 9, 0, 0, TimeSpan.Zero);
    private static readonly string Hash = new('a', ContactMessage.IpHashLength);
    private static readonly byte[] Salt = [1, 2, 3, 4];

    private static ContactMessage Make(
        string name = "test-name-1",
        string email = "visitor@example.test",
        string body = "A message of enough length.",
        string? hash = null,
        byte[]? salt = null) =>
        ContactMessage.Create(name, email, body, hash ?? Hash, salt ?? Salt, Received);

    [Fact]
    public void A_valid_message_is_unread_and_keeps_the_hash_and_the_salt_and_never_an_address()
    {
        var message = Make();

        Assert.Equal(7, message.Id.Version);
        Assert.Equal("test-name-1", message.Name);
        Assert.Equal("visitor@example.test", message.Email);
        Assert.Equal(Received, message.ReceivedAt);
        Assert.Null(message.ReadAt);
        Assert.Equal(Hash, message.IpHash);
        Assert.Equal(Salt, message.IpSalt);
        Assert.DoesNotContain(
            typeof(ContactMessage).GetProperties().Select(property => property.Name),
            name => name is "Ip" or "IpAddress" or "RemoteIp");
    }

    [Fact]
    public void The_text_fields_are_trimmed()
    {
        var message = Make(name: "  test-name-2  ", email: " visitor@example.test ", body: "   A message of enough length.  ");

        Assert.Equal("test-name-2", message.Name);
        Assert.Equal("visitor@example.test", message.Email);
        Assert.Equal("A message of enough length.", message.Body);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void A_name_that_is_empty_after_trimming_is_refused(string name) =>
        Assert.Throws<ArgumentException>(() => Make(name: name));

    [Fact]
    public void A_name_of_100_characters_is_kept_and_101_is_refused()
    {
        Assert.Equal(100, Make(name: new string('n', 100)).Name.Length);

        Assert.Throws<ArgumentException>(() => Make(name: new string('n', 101)));
    }

    [Fact]
    public void Lengths_count_unicode_code_points_not_utf16_units()
    {
        // 100 emoji are 200 UTF-16 units but 100 code points; Vietnamese letters with marks are single points.
        var emoji = string.Concat(Enumerable.Repeat("😀", 100));
        Assert.Equal(200, emoji.Length);
        Assert.Equal(100, ContactMessage.LengthOf(emoji));
        Assert.Equal(emoji, Make(name: emoji).Name);
        Assert.Throws<ArgumentException>(() => Make(name: emoji + "😀"));
        Assert.Equal(4, ContactMessage.LengthOf("Việt"));
        Assert.Equal(6, ContactMessage.LengthOf("Việt"));
    }

    [Fact]
    public void A_body_must_have_from_10_to_5000_characters()
    {
        Assert.Throws<ArgumentException>(() => Make(body: new string('b', 9)));
        Assert.Equal(10, Make(body: new string('b', 10)).Body.Length);
        Assert.Equal(5000, Make(body: new string('b', 5000)).Body.Length);
        Assert.Throws<ArgumentException>(() => Make(body: new string('b', 5001)));
    }

    [Fact]
    public void An_email_longer_than_254_characters_is_refused()
    {
        var longest = new string('e', 242) + "@example.test";
        Assert.Equal(255, longest.Length);

        Assert.Throws<ArgumentException>(() => Make(email: longest));
        Assert.Equal(254, Make(email: longest[1..]).Email.Length);
    }

    [Theory]
    [InlineData("tooshort")]
    [InlineData("zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz")]
    public void A_hash_that_is_not_64_hexadecimal_characters_is_refused(string hash) =>
        Assert.Throws<ArgumentException>(() => Make(hash: hash));

    [Fact]
    public void An_empty_salt_is_refused() =>
        Assert.Throws<ArgumentException>(() => Make(salt: []));
}
