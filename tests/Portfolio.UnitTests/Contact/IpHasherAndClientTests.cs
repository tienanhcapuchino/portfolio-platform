using System.Net;
using System.Security.Cryptography;
using System.Text;
using Portfolio.Application.Contact;
using Portfolio.Application.Network;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class IpHasherTests
{
    [Fact]
    public void The_hash_is_sha256_of_the_salt_followed_by_the_address_in_lowercase_hex()
    {
        var salt = new byte[] { 1, 2, 3, 4 };
        var expected = Convert.ToHexStringLower(SHA256.HashData([.. salt, .. Encoding.UTF8.GetBytes("203.0.113.9")]));

        Assert.Equal(expected, IpHasher.Compute(salt, "203.0.113.9"));
        Assert.Equal(64, expected.Length);
    }

    [Fact]
    public void Two_messages_from_one_address_get_different_salts_and_different_hashes()
    {
        var first = IpHasher.Create("203.0.113.9");
        var second = IpHasher.Create("203.0.113.9");

        Assert.NotEqual(first.Salt, second.Salt);
        Assert.NotEqual(first.Hash, second.Hash);
    }

    [Fact]
    public void The_hash_matches_its_own_salt_and_does_not_contain_the_address()
    {
        var hashed = IpHasher.Create("203.0.113.9");

        Assert.Equal(hashed.Hash, IpHasher.Compute(hashed.Salt, "203.0.113.9"));
        Assert.NotEqual(hashed.Hash, IpHasher.Compute(hashed.Salt, "203.0.113.10"));
        Assert.DoesNotContain("203.0.113.9", hashed.Hash, StringComparison.Ordinal);
        Assert.Equal(16, hashed.Salt.Length);
        Assert.All(hashed.Hash, character => Assert.True(Uri.IsHexDigit(character) && !char.IsUpper(character)));
    }
}

[Trait("Unit", "u1-contact-api")]
public sealed class ContactClientResolverTests
{
    private static readonly TrustedProxies Proxies = Parse("172.30.0.10");

    private static TrustedProxies Parse(string value)
    {
        Assert.True(TrustedProxies.TryParse(value, out var proxies));
        return proxies;
    }

    private static ContactClient? Resolve(string? connection, string? header, TrustedProxies? proxies = null) =>
        ContactClientResolver.Resolve(connection is null ? null : IPAddress.Parse(connection), header, proxies ?? Proxies);

    [Fact]
    public void A_trusted_proxy_with_a_valid_header_gives_the_address_of_the_header()
    {
        var client = Resolve("172.30.0.10", "203.0.113.9");

        Assert.Equal(new ContactClient("203.0.113.9", "203.0.113.9"), client);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("not-an-address")]
    public void A_trusted_proxy_without_a_usable_header_gives_no_trusted_address(string? header)
    {
        Assert.Null(Resolve("172.30.0.10", header));
    }

    [Fact]
    public void A_missing_connection_gives_no_trusted_address()
    {
        Assert.Null(Resolve(null, "203.0.113.9"));
    }

    [Fact]
    public void A_connection_from_anywhere_else_is_counted_by_itself_and_a_forged_header_is_ignored()
    {
        var client = Resolve("198.51.100.4", "203.0.113.9");

        Assert.Equal(new ContactClient("198.51.100.4", "198.51.100.4"), client);
    }

    [Fact]
    public void An_ipv6_address_is_grouped_by_its_64_bit_prefix_and_the_hashed_address_stays_whole()
    {
        var first = Resolve("172.30.0.10", "2001:db8:1:2:aaaa:bbbb:cccc:dddd")!;
        var second = Resolve("172.30.0.10", "2001:db8:1:2:1111:2222:3333:4444")!;
        var other = Resolve("172.30.0.10", "2001:db8:1:3::1")!;

        Assert.Equal("2001:db8:1:2::/64", first.RateKey);
        Assert.Equal(first.RateKey, second.RateKey);
        Assert.NotEqual(first.RateKey, other.RateKey);
        Assert.NotEqual(first.Address, second.Address);
    }

    [Fact]
    public void An_ipv4_mapped_ipv6_address_is_counted_as_ipv4()
    {
        var client = Resolve("172.30.0.10", "::ffff:203.0.113.9")!;

        Assert.Equal("203.0.113.9", client.RateKey);
    }

    [Fact]
    public void With_no_trusted_proxy_the_connection_is_the_client()
    {
        var client = Resolve("203.0.113.9", "198.51.100.4", TrustedProxies.None);

        Assert.Equal("203.0.113.9", client!.RateKey);
    }
}
