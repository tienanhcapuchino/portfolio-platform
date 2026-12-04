using System.Net;

namespace Portfolio.Application.Network;

/// <summary>
/// Resolves the address used to count requests. The Cloudflare header is believed only when the
/// connection itself comes from a trusted proxy; otherwise a forged header is ignored. The value
/// stays in memory and is never logged.
/// </summary>
public static class ClientAddress
{
    public const string CloudflareHeader = "CF-Connecting-IP";

    public const string Unknown = "unknown";

    public static string Resolve(IPAddress? connection, string? cloudflareHeader, TrustedProxies trustedProxies)
    {
        if (connection is null)
        {
            return Unknown;
        }

        if (trustedProxies.Contains(connection) && IPAddress.TryParse(cloudflareHeader?.Trim(), out var forwarded))
        {
            return Normalize(forwarded).ToString();
        }

        return Normalize(connection).ToString();
    }

    public static IPAddress Normalize(IPAddress address) =>
        address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address;
}
