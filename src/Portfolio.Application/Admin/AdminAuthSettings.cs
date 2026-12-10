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
    bool SecureCookie,
    byte[]? EncryptionKey = null,
    int MaxFailedAttempts = AdminAuthSettings.DefaultMaxFailedAttempts,
    TimeSpan LockDuration = default)
{
    public const string MaxFailedAttemptsKey = "AdminAuth:MaxFailedAttempts";
    public const string LockDurationKey = "AdminAuth:LockDuration";

    /// <summary>The wrong answers in a row that lock the account (BR20.1).</summary>
    public const int DefaultMaxFailedAttempts = 5;

    public const int MinFailedAttempts = 1;
    public const int MaxFailedAttemptsCeiling = 20;

    public static readonly TimeSpan DefaultLockDuration = TimeSpan.FromMinutes(60);
    public static readonly TimeSpan MinLockDuration = TimeSpan.FromMinutes(1);
    public static readonly TimeSpan MaxLockDuration = TimeSpan.FromHours(24);

    /// <summary>How long a lockout lasts; the default stands for an unset value of the record (BR20.3).</summary>
    public TimeSpan LockDuration { get; init; } = LockDuration == default ? DefaultLockDuration : LockDuration;

    public const string EncryptionKeyKey = "AdminAuth:EncryptionKey";

    /// <summary>AES-256: the encryption key is exactly 32 bytes (BR17.1).</summary>
    public const int EncryptionKeyBytes = 32;

    public const string EnabledKey = "AdminAuth:Enabled";
    public const string AllowedOriginKey = "AdminAuth:AllowedOrigin";
    public const string HashIterationsKey = "AdminAuth:PasswordIterations";
    public const string SecureCookieKey = "AdminAuth:SecureCookie";

    public const int MinHashIterations = 210_000;
    public const int MaxHashIterations = 5_000_000;
    public const int DefaultHashIterations = MinHashIterations;

    /// <summary>What the OpenAPI generation at build time uses: no configuration exists there.</summary>
    public static AdminAuthSettings Disabled { get; } = new(false, null, DefaultHashIterations, true);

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
        var encryptionKey = ReadEncryptionKey(read, enabled, problems);
        var maxFailedAttempts = enabled ? ReadMaxFailedAttempts(read, problems) : DefaultMaxFailedAttempts;
        var lockDuration = enabled ? ReadLockDuration(read, problems) : DefaultLockDuration;

        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        return new AdminAuthSettings(enabled, origin, iterations, secureCookie, encryptionKey, maxFailedAttempts, lockDuration);
    }

    /// <summary>The configured key is shown only as a type name: the value is never printed (NFR2.2).</summary>
    public override string ToString() =>
        $"AdminAuthSettings {{ Enabled = {Enabled}, AllowedOrigin = {AllowedOrigin}, SecureCookie = {SecureCookie} }}";

    /// <summary>
    /// The key is read once, only while the login is enabled: base64 of exactly 32 bytes. A problem
    /// names the variable and never the value (BR17.2).
    /// </summary>
    private static byte[]? ReadEncryptionKey(Func<string, string?> read, bool enabled, List<string> problems)
    {
        if (!enabled)
        {
            return null;
        }

        var name = ApiSettings.VariableName(EncryptionKeyKey);
        var text = read(EncryptionKeyKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            problems.Add($"variable {name} is required while the admin login is enabled");
            return null;
        }

        var trimmed = text.Trim();
        var buffer = new byte[trimmed.Length];
        if (!Convert.TryFromBase64String(trimmed, buffer, out var written))
        {
            problems.Add($"variable {name} must be base64 text");
            return null;
        }

        if (written != EncryptionKeyBytes)
        {
            problems.Add($"variable {name} must decode to exactly {EncryptionKeyBytes} bytes");
            return null;
        }

        return buffer[..EncryptionKeyBytes];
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

    private static int ReadMaxFailedAttempts(Func<string, string?> read, List<string> problems)
    {
        var text = read(MaxFailedAttemptsKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            return DefaultMaxFailedAttempts;
        }

        if (!int.TryParse(text.Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out var value)
            || value is < MinFailedAttempts or > MaxFailedAttemptsCeiling)
        {
            problems.Add(
                $"variable {ApiSettings.VariableName(MaxFailedAttemptsKey)} must be a whole number from "
                + $"{MinFailedAttempts} to {MaxFailedAttemptsCeiling}");
            return DefaultMaxFailedAttempts;
        }

        return value;
    }

    private static TimeSpan ReadLockDuration(Func<string, string?> read, List<string> problems)
    {
        var text = read(LockDurationKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            return DefaultLockDuration;
        }

        if (!TimeSpan.TryParse(text.Trim(), CultureInfo.InvariantCulture, out var value)
            || value < MinLockDuration
            || value > MaxLockDuration)
        {
            problems.Add(
                $"variable {ApiSettings.VariableName(LockDurationKey)} must be a duration (hh:mm:ss) from "
                + $"{MinLockDuration} to {MaxLockDuration}");
            return DefaultLockDuration;
        }

        return value;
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
        var text = read(HashIterationsKey);
        if (string.IsNullOrWhiteSpace(text))
        {
            return DefaultHashIterations;
        }

        if (!int.TryParse(text.Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out var value)
            || value is < MinHashIterations or > MaxHashIterations)
        {
            problems.Add(
                $"variable {ApiSettings.VariableName(HashIterationsKey)} must be a whole number from "
                + $"{MinHashIterations} to {MaxHashIterations}");
            return DefaultHashIterations;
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
