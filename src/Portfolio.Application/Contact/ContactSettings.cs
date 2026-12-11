using System.Globalization;
using Portfolio.Application.Admin;
using Portfolio.Application.Configuration;

namespace Portfolio.Application.Contact;

/// <summary>
/// Configuration of the public contact form, read once at start-up (BR1.1, BR2.3, BR5.2). The form is off
/// by default: while <see cref="Enabled"/> is false the endpoint answers 404 before any other check. None of
/// these values is a secret; the Turnstile secret key stays in <see cref="TurnstileSettings"/>.
/// </summary>
public sealed record ContactSettings(
    bool Enabled,
    int PermitLimit,
    TimeSpan Window,
    int MaxTrackedClients,
    int TurnstileConcurrency,
    string? ExpectedHostname = null)
{
    public const string EnabledKey = "Contact:Enabled";

    /// <summary>
    /// The host name of the page that holds the form (the public site). It is not the one of the admin login
    /// (<see cref="TurnstileSettings.ExpectedHostname"/>): the two widgets run on different hosts. Optional.
    /// </summary>
    public const string ExpectedHostnameKey = "Contact:ExpectedHostname";
    public const string PermitLimitKey = "Contact:PermitLimit";
    public const string WindowKey = "Contact:Window";
    public const string MaxTrackedClientsKey = "Contact:MaxTrackedClients";
    public const string TurnstileConcurrencyKey = "Contact:TurnstileConcurrency";

    /// <summary>The requests an address may send in one window; production accepts only this value (BR2.3).</summary>
    public const int ProductionPermitLimit = 3;

    public const int DefaultMaxTrackedClients = 100_000;
    public const int DefaultTurnstileConcurrency = 10;

    /// <summary>The shared check of the API allows 20 calls at once; the form's own gate can never be larger.</summary>
    public const int MaxTurnstileConcurrency = 20;

    public static readonly TimeSpan ProductionWindow = TimeSpan.FromHours(1);

    /// <summary>What the OpenAPI generation at build time and the hosts without the form use.</summary>
    public static ContactSettings Disabled { get; } = new(
        false,
        ProductionPermitLimit,
        ProductionWindow,
        DefaultMaxTrackedClients,
        DefaultTurnstileConcurrency);

    /// <param name="read">Returns the configured value of a key, or null.</param>
    /// <param name="isProduction">Production accepts only 3 requests an hour (BR2.3, AC2.1.5).</param>
    /// <param name="isDevelopment">Only Development may enable the form without a Turnstile secret key.</param>
    public static ContactSettings Load(Func<string, string?> read, bool isProduction, bool isDevelopment)
    {
        ArgumentNullException.ThrowIfNull(read);

        var problems = new List<string>();
        var enabled = ReadBool(read, EnabledKey, problems);
        var permitLimit = ReadInt(read, PermitLimitKey, ProductionPermitLimit, 1, int.MaxValue, problems);
        var window = ReadWindow(read, problems);
        var maxTracked = ReadInt(read, MaxTrackedClientsKey, DefaultMaxTrackedClients, 1, int.MaxValue, problems);
        var concurrency = ReadInt(read, TurnstileConcurrencyKey, DefaultTurnstileConcurrency, 1, MaxTurnstileConcurrency, problems);

        if (isProduction)
        {
            if (permitLimit != ProductionPermitLimit)
            {
                problems.Add($"variable {ApiSettings.VariableName(PermitLimitKey)} must be {ProductionPermitLimit} in production");
            }

            if (window != ProductionWindow)
            {
                problems.Add($"variable {ApiSettings.VariableName(WindowKey)} must be 1 hour in production");
            }
        }

        if (enabled && !isDevelopment)
        {
            var secret = read(TurnstileSettings.SecretKeyKey)?.Trim();
            if (string.IsNullOrEmpty(secret))
            {
                problems.Add($"variable {ApiSettings.VariableName(TurnstileSettings.SecretKeyKey)} is required while the contact form is enabled");
            }
            else if (isProduction && TurnstileSettings.IsTestSecretKey(secret))
            {
                // A published test key accepts every token, so the form would have no bot check at all.
                problems.Add($"variable {ApiSettings.VariableName(TurnstileSettings.SecretKeyKey)} must not be a published test key in production while the contact form is enabled");
            }
        }

        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        var hostname = read(ExpectedHostnameKey)?.Trim();
        return new ContactSettings(enabled, permitLimit, window, maxTracked, concurrency, string.IsNullOrEmpty(hostname) ? null : hostname);
    }

    private static bool ReadBool(Func<string, string?> read, string key, List<string> problems)
    {
        var text = read(key);
        if (string.IsNullOrWhiteSpace(text))
        {
            return false;
        }

        if (bool.TryParse(text.Trim(), out var value))
        {
            return value;
        }

        problems.Add($"variable {ApiSettings.VariableName(key)} must be true or false");
        return false;
    }

    private static int ReadInt(Func<string, string?> read, string key, int fallback, int min, int max, List<string> problems)
    {
        var text = read(key);
        if (string.IsNullOrWhiteSpace(text))
        {
            return fallback;
        }

        if (int.TryParse(text.Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var value) && value >= min && value <= max)
        {
            return value;
        }

        problems.Add($"variable {ApiSettings.VariableName(key)} must be a whole number from {min} to {max}");
        return fallback;
    }

    private static TimeSpan ReadWindow(Func<string, string?> read, List<string> problems)
    {
        var text = read(WindowKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            return ProductionWindow;
        }

        if (TimeSpan.TryParse(text.Trim(), CultureInfo.InvariantCulture, out var value) && value > TimeSpan.Zero)
        {
            return value;
        }

        problems.Add($"variable {ApiSettings.VariableName(WindowKey)} must be a positive time span");
        return ProductionWindow;
    }
}
