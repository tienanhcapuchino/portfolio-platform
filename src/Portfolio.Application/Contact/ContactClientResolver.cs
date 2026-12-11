using System.Net;
using System.Net.Sockets;
using Portfolio.Application.Network;

namespace Portfolio.Application.Contact;

/// <summary>
/// The address the form counts and the key it counts by. <see cref="Address"/> is the normalised address (it
/// is only hashed, never stored or logged); <see cref="RateKey"/> is the same, with an IPv6 address grouped by
/// its /64 prefix so that one network cannot take many counters (BR2.1).
/// </summary>
public sealed record ContactClient(string Address, string RateKey);

/// <summary>
/// Finds the trusted address of a request of the form (BR2.1). It builds on <see cref="ClientAddress"/>, which
/// believes <c>CF-Connecting-IP</c> only when the connection comes from a trusted proxy. The form is stricter:
/// when the connection is a trusted proxy and the header is missing or is not an address, there is no trusted
/// address at all, because the proxy's own address would put every visitor in one counter.
/// </summary>
public static class ContactClientResolver
{
    /// <summary>The client, or null when there is no trusted address (the request is a 400 untrusted_client).</summary>
    public static ContactClient? Resolve(IPAddress? connection, string? cloudflareHeader, TrustedProxies trustedProxies)
    {
        ArgumentNullException.ThrowIfNull(trustedProxies);

        var address = ClientAddress.Resolve(connection, cloudflareHeader, trustedProxies);
        if (address == ClientAddress.Unknown || !IPAddress.TryParse(address, out var parsed))
        {
            return null;
        }

        if (connection is not null
            && trustedProxies.Contains(connection)
            && !IPAddress.TryParse(cloudflareHeader?.Trim(), out _))
        {
            return null;
        }

        return new ContactClient(address, RateKeyOf(parsed));
    }

    private static string RateKeyOf(IPAddress address)
    {
        if (address.AddressFamily != AddressFamily.InterNetworkV6)
        {
            return address.ToString();
        }

        var bytes = address.GetAddressBytes();
        Array.Clear(bytes, 8, 8);
        return new IPAddress(bytes) + "/64";
    }
}
