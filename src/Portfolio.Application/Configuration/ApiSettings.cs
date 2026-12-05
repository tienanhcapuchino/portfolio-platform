using System.Globalization;
using Portfolio.Application.Network;
using Portfolio.Application.RateLimiting;

namespace Portfolio.Application.Configuration;

/// <summary>A start-up configuration problem. Its message names variables, never their values.</summary>
public sealed class ConfigurationException(IReadOnlyList<string> problems)
    : Exception("Invalid configuration: " + string.Join("; ", problems))
{
    public IReadOnlyList<string> Problems { get; } = problems;
}

/// <summary>Configuration of the API, read and checked once at start-up.</summary>
public sealed record ApiSettings(
    string ConnectionString,
    string? SeqUrl,
    string? SeqApiKey,
    TrustedProxies TrustedProxies,
    IReadOnlyList<RateLimitPolicy> RateLimitPolicies)
{
    public const string ConnectionStringKey = "ConnectionStrings:Portfolio";
    public const string SeqUrlKey = "Seq:Url";
    public const string SeqApiKeyKey = "Seq:ApiKey";
    public const string TrustedProxiesKey = "ClientAddress:TrustedProxies";
    public const string RateLimitPoliciesKey = "RateLimiting:Policies";

    /// <summary>The environment variable form of a configuration key.</summary>
    public static string VariableName(string key) => key.Replace(":", "__", StringComparison.Ordinal);

    /// <param name="read">Returns the configured value of a key, or null.</param>
    /// <param name="policyNames">Names of the configured rate limit policies.</param>
    /// <param name="isProduction">Production requires at least one trusted proxy.</param>
    public static ApiSettings Load(Func<string, string?> read, IEnumerable<string> policyNames, bool isProduction)
    {
        var problems = new List<string>();

        var connectionString = read(ConnectionStringKey);
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            problems.Add($"missing required variable {VariableName(ConnectionStringKey)}");
        }

        var seqUrl = read(SeqUrlKey);
        if (!string.IsNullOrWhiteSpace(seqUrl) && !IsHttpUrl(seqUrl))
        {
            problems.Add($"variable {VariableName(SeqUrlKey)} is not an absolute http or https URL");
        }

        var proxies = ReadProxies(read, isProduction, problems);
        var policies = policyNames.Select(name => ReadPolicy(read, name, problems)).OfType<RateLimitPolicy>().ToList();

        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        return new ApiSettings(connectionString!, seqUrl, read(SeqApiKeyKey), proxies, policies);
    }

    private static TrustedProxies ReadProxies(Func<string, string?> read, bool isProduction, List<string> problems)
    {
        if (!TrustedProxies.TryParse(read(TrustedProxiesKey), out var proxies))
        {
            problems.Add($"variable {VariableName(TrustedProxiesKey)} holds an entry that is not an address or range");
        }
        else if (proxies.IsEmpty && isProduction)
        {
            problems.Add($"variable {VariableName(TrustedProxiesKey)} must list a trusted proxy in production");
        }

        return proxies;
    }

    private static RateLimitPolicy? ReadPolicy(Func<string, string?> read, string name, List<string> problems)
    {
        var limitText = read($"{RateLimitPoliciesKey}:{name}:PermitLimit");
        var windowText = read($"{RateLimitPoliciesKey}:{name}:Window");

        if (!int.TryParse(limitText, NumberStyles.Integer, CultureInfo.InvariantCulture, out var limit) || limit < 1)
        {
            problems.Add($"rate limit policy '{name}' needs a PermitLimit of at least 1");
            return null;
        }

        if (!TimeSpan.TryParse(windowText, CultureInfo.InvariantCulture, out var window) || window <= TimeSpan.Zero)
        {
            problems.Add($"rate limit policy '{name}' needs a positive Window");
            return null;
        }

        var scope = ReadChoice(read, name, "Scope", RateLimitScope.PerEndpoint, problems);
        var subjects = ReadChoice(read, name, "Subjects", RateLimitSubjects.All, problems);
        if (scope is null || subjects is null)
        {
            return null;
        }

        return new RateLimitPolicy(name, limit, window, scope.Value, subjects.Value);
    }

    /// <summary>An absent value is the default; a value that is not one of the names is a start-up error.</summary>
    private static T? ReadChoice<T>(Func<string, string?> read, string policy, string setting, T fallback, List<string> problems)
        where T : struct, Enum
    {
        var text = read($"{RateLimitPoliciesKey}:{policy}:{setting}");
        if (string.IsNullOrWhiteSpace(text))
        {
            return fallback;
        }

        // Enum.TryParse alone would also take a number or a list of names.
        if (Enum.GetNames<T>().Contains(text, StringComparer.Ordinal) && Enum.TryParse<T>(text, out var value))
        {
            return value;
        }

        problems.Add($"rate limit policy '{policy}' has a {setting} that is not one of: {string.Join(", ", Enum.GetNames<T>())}");
        return null;
    }

    private static bool IsHttpUrl(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
}
