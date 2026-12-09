using System.Globalization;
using Portfolio.Application.Configuration;

namespace Portfolio.Application.Admin;

/// <summary>
/// Configuration of the admin login, read once at start-up (BR1.5, BR3.7, BR4.2). The login is off
/// by default: while <see cref="Enabled"/> is false the API does not map <c>/api/admin</c>. None of
/// these values is a secret.
/// </summary>
public sealed record AdminAuthSettings(
    bool Enabled,
    string? AllowedOrigin,
    int PasswordIterations,
    bool SecureCookie)
{
    public const string EnabledKey = "AdminAuth:Enabled";
    public const string AllowedOriginKey = "AdminAuth:AllowedOrigin";
    public const string PasswordIterationsKey = "AdminAuth:PasswordIterations";
    public const string SecureCookieKey = "AdminAuth:SecureCookie";

    public const int MinPasswordIterations = 210_000;
    public const int MaxPasswordIterations = 5_000_000;
    public const int DefaultPasswordIterations = MinPasswordIterations;

    /// <summary>What the OpenAPI generation at build time uses: no configuration exists there.</summary>
    public static AdminAuthSettings Disabled { get; } = new(false, null, DefaultPasswordIterations, true);

    /// <param name="read">Returns the configured value of a key, or null.</param>
    /// <param name="isDevelopment">Only Development may enable the login without an allowed origin.</param>
    public static AdminAuthSettings Load(Func<string, string?> read, bool isDevelopment)
    {
        ArgumentNullException.ThrowIfNull(read);

        var problems = new List<string>();
        var enabled = ReadBool(read, EnabledKey, fallback: false, problems);
        var secureCookie = ReadBool(read, SecureCookieKey, fallback: true, problems);
        var iterations = ReadIterations(read, problems);
        var origin = ReadOrigin(read, enabled, isDevelopment, problems);

        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        return new AdminAuthSettings(enabled, origin, iterations, secureCookie);
    }

    /// <summary>
    /// For the <c>seed-admin</c> command, which runs whether or not the login is enabled: only the
    /// number of hashing rounds is read, and the same floor and ceiling apply.
    /// </summary>
    public static AdminAuthSettings LoadForCommand(Func<string, string?> read)
    {
        ArgumentNullException.ThrowIfNull(read);

        var problems = new List<string>();
        var iterations = ReadIterations(read, problems);
        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        return Disabled with { PasswordIterations = iterations };
    }

    private static bool ReadBool(Func<string, string?> read, string key, bool fallback, List<string> problems)
    {
        var text = read(key);
        if (string.IsNullOrWhiteSpace(text))
        {
            return fallback;
        }

        if (bool.TryParse(text.Trim(), out var value))
        {
            return value;
        }

        problems.Add($"variable {ApiSettings.VariableName(key)} must be true or false");
        return fallback;
    }

    private static int ReadIterations(Func<string, string?> read, List<string> problems)
    {
        var text = read(PasswordIterationsKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            return DefaultPasswordIterations;
        }

        if (!int.TryParse(text.Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out var value)
            || value is < MinPasswordIterations or > MaxPasswordIterations)
        {
            problems.Add(
                $"variable {ApiSettings.VariableName(PasswordIterationsKey)} must be a whole number from "
                + $"{MinPasswordIterations} to {MaxPasswordIterations}");
            return DefaultPasswordIterations;
        }

        return value;
    }

    private static string? ReadOrigin(Func<string, string?> read, bool enabled, bool isDevelopment, List<string> problems)
    {
        var text = read(AllowedOriginKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            if (enabled && !isDevelopment)
            {
                problems.Add($"variable {ApiSettings.VariableName(AllowedOriginKey)} is required while the admin login is enabled");
            }

            return null;
        }

        // An origin is scheme, host and an optional port: nothing after that.
        if (!Uri.TryCreate(text.Trim(), UriKind.Absolute, out var uri)
            || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
            || uri.PathAndQuery != "/"
            || uri.Fragment.Length > 0
            || uri.UserInfo.Length > 0)
        {
            problems.Add($"variable {ApiSettings.VariableName(AllowedOriginKey)} must be an origin such as https://host, without a path");
            return null;
        }

        return uri.GetLeftPart(UriPartial.Authority);
    }
}
