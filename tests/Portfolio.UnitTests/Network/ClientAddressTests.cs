using System.Net;
using Portfolio.Application.Network;

namespace Portfolio.UnitTests.Network;

[Trait("Unit", "u1-skeleton")]
public sealed class ClientAddressTests
{
    [Fact]
    public void The_header_is_believed_from_a_trusted_proxy()
    {
        Assert.Equal("203.0.113.7", Resolve("172.30.0.10", "203.0.113.7", "172.30.0.10"));
        Assert.Equal("203.0.113.7", Resolve("::ffff:172.30.0.10", "203.0.113.7", "172.30.0.0/24"));
    }

    [Fact]
    public void A_forged_header_from_anywhere_else_is_ignored()
    {
        Assert.Equal("172.30.0.140", Resolve("172.30.0.140", "203.0.113.7", "172.30.0.10"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("not-an-address")]
    [InlineData("203.0.113.7, 198.51.100.1")]
    public void An_unreadable_header_falls_back_to_the_connection(string? header)
    {
        Assert.Equal("172.30.0.10", Resolve("172.30.0.10", header, "172.30.0.10"));
    }

    [Fact]
    public void A_missing_connection_address_is_one_shared_unknown_client()
    {
        Assert.Equal(ClientAddress.Unknown, ClientAddress.Resolve(null, "203.0.113.7", TrustedProxies.None));
    }

    [Theory]
    [InlineData("10")]
    [InlineData("172.30.0.10/99")]
    [InlineData("172.30.0.10, proxy.local")]
    public void A_list_with_an_unreadable_entry_is_refused(string configured)
    {
        Assert.False(TrustedProxies.TryParse(configured, out var proxies));
        Assert.True(proxies.IsEmpty);
    }

    private static string Resolve(string connection, string? header, string trusted)
    {
        Assert.True(TrustedProxies.TryParse(trusted, out var proxies));
        return ClientAddress.Resolve(IPAddress.Parse(connection), header, proxies);
    }
}
