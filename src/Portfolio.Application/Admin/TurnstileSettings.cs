using Portfolio.Application.Configuration;

namespace Portfolio.Application.Admin;

/// <summary>The answers of the bot check (BR32.2 of the admin login, BR5.1 and BR5.2 of the contact form).</summary>
public enum TurnstileResult
{
    /// <summary>Cloudflare accepted the token.</summary>
    Passed,

    /// <summary>The token is not valid: wrong, used, expired or for another host.</summary>
    Rejected,

    /// <summary>The check could not be made: no answer in time or a network error.</summary>
    Unavailable,

    /// <summary>
    /// The check was not tried because every place of the verifier was taken. Like <see cref="Unavailable"/> it is a
    /// fault of the server and not of the visitor; it is told apart so that the contact form can give its counted
    /// request back (NFR5.5). The admin login treats it like <see cref="Unavailable"/>.
    /// </summary>
    Capacity,
}

/// <summary>
/// The bot check of step 1 of the login (Cloudflare Turnstile). A port of the Application layer;
/// <c>TurnstileVerifier</c> in Infrastructure calls <c>siteverify</c>, the tests use a fake.
/// </summary>
public interface ITurnstileVerifier
{
    /// <param name="token">The token the widget gave; null or empty is rejected without a call.</param>
    /// <param name="remoteIp">The trusted client address, or null when it is not known; never logged.</param>
    /// <remarks>The host name compared is the one of the admin login (<see cref="TurnstileSettings.ExpectedHostname"/>).</remarks>
    Task<TurnstileResult> VerifyAsync(string? token, string? remoteIp, CancellationToken cancellationToken);

    /// <summary>
    /// The same check, with the same keys and the same places, for a widget on another page: the contact form of the
    /// public site. Only <paramref name="expectedHostname"/> is compared, never the host name of the admin login.
    /// </summary>
    /// <param name="expectedHostname">The host name of the page of the widget; null or empty compares nothing.</param>
    Task<TurnstileResult> VerifyForHostAsync(string? token, string? remoteIp, string? expectedHostname, CancellationToken cancellationToken);
}

/// <summary>
/// Configuration of the Turnstile check, read once at start-up (BR32.5). <see cref="SecretKey"/> is a
/// secret: it comes only from the environment and is never printed (<see cref="ToString"/>).
/// </summary>
public sealed record TurnstileSettings(bool Enabled, string? SecretKey, string? SiteKey, string? ExpectedHostname)
{
    public const string EnabledKey = "Turnstile:Enabled";
    public const string SecretKeyKey = "Turnstile:SecretKey";
    public const string SiteKeyKey = "Turnstile:SiteKey";
    public const string ExpectedHostnameKey = "Turnstile:ExpectedHostname";

    /// <summary>
    /// The three secret keys Cloudflare publishes for tests (always pass, always fail, token already
    /// spent). A real secret key starts with <c>0x4</c>, so it can never equal one of these. They are
    /// compared as whole strings, never by prefix.
    /// </summary>
    public static readonly IReadOnlyList<string> PublishedTestSecretKeys =
    [
        "1x0000000000000000000000000000000AA",
        "2x0000000000000000000000000000000AA",
        "3x0000000000000000000000000000000AA",
    ];

    /// <summary>What the OpenAPI generation at build time and the tests without a login use.</summary>
    public static TurnstileSettings Disabled { get; } = new(false, null, null, null);

    /// <summary>True when the secret key is one of the published test keys, which answer with a made-up host name.</summary>
    public bool UsesTestSecretKey => IsTestSecretKey(SecretKey);

    public static bool IsTestSecretKey(string? secretKey) =>
        secretKey is not null && PublishedTestSecretKeys.Contains(secretKey, StringComparer.Ordinal);

    /// <param name="read">Returns the configured value of a key, or null.</param>
    /// <param name="isDevelopment">Only Development may turn the check off or run without keys.</param>
    /// <param name="allowsTestKeys">True for the <c>E2E</c> and <c>Testing</c> environments, where the published test keys are allowed.</param>
    /// <param name="adminLoginEnabled">The checks apply only while the admin login is enabled.</param>
    public static TurnstileSettings Load(Func<string, string?> read, bool isDevelopment, bool allowsTestKeys, bool adminLoginEnabled)
    {
        ArgumentNullException.ThrowIfNull(read);

        var problems = new List<string>();
        var enabled = ReadEnabled(read, problems);
        var secret = Clean(read(SecretKeyKey));
        var site = Clean(read(SiteKeyKey));
        var hostname = Clean(read(ExpectedHostnameKey));

        if (adminLoginEnabled && !isDevelopment)
        {
            if (!enabled)
            {
                problems.Add($"variable {ApiSettings.VariableName(EnabledKey)} must be true while the admin login is enabled");
            }

            if (secret is null)
            {
                problems.Add($"variable {ApiSettings.VariableName(SecretKeyKey)} is required while the admin login is enabled");
            }
            else if (IsTestSecretKey(secret) && !allowsTestKeys)
            {
                problems.Add($"variable {ApiSettings.VariableName(SecretKeyKey)} must not be a published test key here");
            }

            if (site is null)
            {
                problems.Add($"variable {ApiSettings.VariableName(SiteKeyKey)} is required while the admin login is enabled");
            }
        }

        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        return new TurnstileSettings(enabled, secret, site, hostname);
    }

    /// <summary>The secret key is never part of the text (NFR1.33).</summary>
    public override string ToString() =>
        $"TurnstileSettings {{ Enabled = {Enabled}, SecretKey = {(SecretKey is null ? "unset" : "set")}, SiteKey = {(SiteKey is null ? "unset" : "set")} }}";

    private static bool ReadEnabled(Func<string, string?> read, List<string> problems)
    {
        var text = read(EnabledKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            return true;
        }

        if (bool.TryParse(text.Trim(), out var value))
        {
            return value;
        }

        problems.Add($"variable {ApiSettings.VariableName(EnabledKey)} must be true or false");
        return true;
    }

    private static string? Clean(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
