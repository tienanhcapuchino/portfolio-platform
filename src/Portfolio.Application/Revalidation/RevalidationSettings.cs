using Portfolio.Application.Configuration;

namespace Portfolio.Application.Revalidation;

/// <summary>
/// Configuration of the call to the web: where it is and the shared secret. No address means the
/// call is off and the no-op notifier stays (until the web exists, or in a test host).
/// </summary>
public sealed record RevalidationSettings(Uri Url, string Secret)
{
    public const string UrlKey = "WEB_REVALIDATE_URL";
    public const string SecretKey = "REVALIDATE_SECRET";

    /// <summary>One try waits this long.</summary>
    public static readonly TimeSpan RequestTimeout = TimeSpan.FromSeconds(2);

    /// <summary>Null when the call is not configured; throws <see cref="ConfigurationException"/> when it is configured wrongly. The message names variables, never their values.</summary>
    public static RevalidationSettings? Load(Func<string, string?> read, bool isProduction)
    {
        ArgumentNullException.ThrowIfNull(read);
        var urlText = read(UrlKey);
        if (string.IsNullOrWhiteSpace(urlText))
        {
            return null;
        }

        var problems = new List<string>();
        if (!Uri.TryCreate(urlText, UriKind.Absolute, out var url) || (url.Scheme != Uri.UriSchemeHttp && url.Scheme != Uri.UriSchemeHttps))
        {
            problems.Add($"variable {UrlKey} is not an absolute http or https URL");
        }

        var secret = read(SecretKey);
        var minimum = isProduction ? RevalidationSignature.MinimumSecretLength : 1;
        if (string.IsNullOrEmpty(secret) || secret.Length < minimum)
        {
            problems.Add(isProduction
                ? $"variable {SecretKey} must be at least {RevalidationSignature.MinimumSecretLength} characters in production"
                : $"missing required variable {SecretKey}");
        }

        if (problems.Count > 0)
        {
            throw new ConfigurationException(problems);
        }

        return new RevalidationSettings(url!, secret!);
    }
}
