using System.Globalization;
using Portfolio.Application.Configuration;

namespace Portfolio.Application.Media;

/// <summary>
/// Configuration of the media library, read once at start-up (NFR6.3, NFR13.2, NFR13.4, NFR13.6). A wrong value
/// stops the start and the message names only the variable, never a value. The keys of the store are secrets: they
/// are hidden by <see cref="ToString"/> and never logged. <see cref="Disabled"/> is used where no store exists
/// (the OpenAPI generation at build time and the test hosts without a store): uploads then answer 503.
/// </summary>
public sealed record MediaSettings
{
    public const string EndpointKey = "Media:Endpoint";
    public const string BucketKey = "Media:Bucket";
    public const string AccessKeyKey = "Media:AccessKey";
    public const string SecretKeyKey = "Media:SecretKey";
    public const string MaxConcurrentProcessingKey = "Media:MaxConcurrentProcessing";
    public const string QuotaBytesKey = "Media:QuotaBytes";
    public const string MaxPixelsKey = "Media:MaxPixels";
    public const string OrphanCleanupEnabledKey = "Media:OrphanCleanupEnabled";

    /// <summary>The ceiling of the store, 2 GB (NFR13.4).</summary>
    public const long DefaultQuotaBytes = 2L * 1024 * 1024 * 1024;

    /// <summary>The limit of decoded pixels, 40 million (NFR13.2).</summary>
    public const long DefaultMaxPixels = 40_000_000;

    /// <summary>Starts at 1: two images of 40 million pixels hardly fit in the memory of the api (NFR13.14).</summary>
    public const int DefaultMaxConcurrentProcessing = 1;

    public const int MaxConcurrentProcessingCeiling = 4;
    public const string DefaultBucket = "portfolio-media";

    public MediaSettings(
        bool enabled,
        string endpoint,
        string bucket,
        string accessKey,
        string secretKey,
        int maxConcurrentProcessing,
        long quotaBytes,
        long maxPixels,
        bool orphanCleanupEnabled)
    {
        Enabled = enabled;
        Endpoint = endpoint;
        Bucket = bucket;
        AccessKey = accessKey;
        SecretKey = secretKey;
        MaxConcurrentProcessing = maxConcurrentProcessing;
        QuotaBytes = quotaBytes;
        MaxPixels = maxPixels;
        OrphanCleanupEnabled = orphanCleanupEnabled;
    }

    /// <summary>False when no store is configured.</summary>
    public bool Enabled { get; }

    public string Endpoint { get; }

    public string Bucket { get; }

    public string AccessKey { get; }

    public string SecretKey { get; }

    public int MaxConcurrentProcessing { get; }

    public long QuotaBytes { get; }

    public long MaxPixels { get; }

    public bool OrphanCleanupEnabled { get; }

    public static MediaSettings Disabled { get; } = new(
        false,
        string.Empty,
        DefaultBucket,
        string.Empty,
        string.Empty,
        DefaultMaxConcurrentProcessing,
        DefaultQuotaBytes,
        DefaultMaxPixels,
        false);

    /// <param name="read">Returns the configured value of a key, or null.</param>
    /// <param name="isProduction">Production needs the store: no endpoint is a start error there.</param>
    public static MediaSettings Load(Func<string, string?> read, bool isProduction)
    {
        ArgumentNullException.ThrowIfNull(read);

        var problems = new List<string>();
        var endpoint = read(EndpointKey)?.Trim();
        if (string.IsNullOrEmpty(endpoint))
        {
            if (isProduction)
            {
                problems.Add($"missing required variable {ApiSettings.VariableName(EndpointKey)}");
                throw new ConfigurationException(problems);
            }

            return Disabled;
        }

        if (!Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
        {
            problems.Add($"variable {ApiSettings.VariableName(EndpointKey)} is not an absolute http or https URL");
        }

        var bucket = read(BucketKey)?.Trim();
        if (string.IsNullOrEmpty(bucket))
        {
            bucket = DefaultBucket;
        }
        else if (!IsBucketName(bucket))
        {
            problems.Add($"variable {ApiSettings.VariableName(BucketKey)} is not a valid bucket name");
        }

        var accessKey = Required(read, AccessKeyKey, problems);
        var secretKey = Required(read, SecretKeyKey, problems);
        var slots = ReadInt(read, MaxConcurrentProcessingKey, DefaultMaxConcurrentProcessing, 1, MaxConcurrentProcessingCeiling, problems);
        var quota = ReadLong(read, QuotaBytesKey, DefaultQuotaBytes, 1, long.MaxValue, problems);
        var pixels = ReadLong(read, MaxPixelsKey, DefaultMaxPixels, 1_000_000, 100_000_000, problems);
        var cleanup = ReadBool(read, OrphanCleanupEnabledKey, true, problems);

        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        return new MediaSettings(true, endpoint.TrimEnd('/'), bucket, accessKey, secretKey, slots, quota, pixels, cleanup);
    }

    public override string ToString() =>
        $"MediaSettings {{ Enabled = {Enabled}, Bucket = {Bucket}, MaxConcurrentProcessing = {MaxConcurrentProcessing}, "
        + $"QuotaBytes = {QuotaBytes}, MaxPixels = {MaxPixels}, AccessKey = ***, SecretKey = *** }}";

    private static bool IsBucketName(string name) =>
        name.Length is >= 3 and <= 63
        && name.All(character => character is (>= 'a' and <= 'z') or (>= '0' and <= '9') or '-')
        && name[0] != '-' && name[^1] != '-';

    private static string Required(Func<string, string?> read, string key, List<string> problems)
    {
        var value = read(key)?.Trim();
        if (string.IsNullOrEmpty(value))
        {
            problems.Add($"missing required variable {ApiSettings.VariableName(key)}");
            return string.Empty;
        }

        return value;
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

    private static long ReadLong(Func<string, string?> read, string key, long fallback, long min, long max, List<string> problems)
    {
        var text = read(key);
        if (string.IsNullOrWhiteSpace(text))
        {
            return fallback;
        }

        if (long.TryParse(text.Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var value) && value >= min && value <= max)
        {
            return value;
        }

        problems.Add($"variable {ApiSettings.VariableName(key)} must be a whole number from {min}");
        return fallback;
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
}
