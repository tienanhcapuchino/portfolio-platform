using System.Net;

namespace Portfolio.Application.Network;

/// <summary>Addresses and ranges of the proxies whose client address header is believed.</summary>
public sealed class TrustedProxies
{
    private readonly IReadOnlyList<IPNetwork> _networks;

    private TrustedProxies(IReadOnlyList<IPNetwork> networks) => _networks = networks;

    public static TrustedProxies None { get; } = new([]);

    public bool IsEmpty => _networks.Count == 0;

    /// <summary>
    /// Parses a list separated by commas or semicolons of addresses or CIDR ranges.
    /// Returns false when any entry cannot be read.
    /// </summary>
    public static bool TryParse(string? configured, out TrustedProxies proxies)
    {
        var networks = new List<IPNetwork>();
        var entries = (configured ?? string.Empty).Split(
            [',', ';'],
            StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        foreach (var entry in entries)
        {
            if (!TryParseEntry(entry, out var network))
            {
                proxies = None;
                return false;
            }

            networks.Add(network);
        }

        proxies = new TrustedProxies(networks);
        return true;
    }

    public bool Contains(IPAddress address)
    {
        var normalized = ClientAddress.Normalize(address);
        return _networks.Any(network => network.Contains(normalized));
    }

    private static bool TryParseEntry(string entry, out IPNetwork network)
    {
        if (entry.Contains('/'))
        {
            return IPNetwork.TryParse(entry, out network);
        }

        // IPAddress.TryParse alone accepts shorthands such as "10" which would hide typing mistakes.
        var looksComplete = entry.Contains(':') || entry.Count(c => c == '.') == 3;
        if (looksComplete && IPAddress.TryParse(entry, out var address))
        {
            network = new IPNetwork(address, address.GetAddressBytes().Length * 8);
            return true;
        }

        network = default;
        return false;
    }
}
