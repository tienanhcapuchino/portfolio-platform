using System.Text.Json;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Admin;

namespace Portfolio.Infrastructure.Admin;

/// <summary>
/// The real bot check of the login (BR32): one <c>POST</c> to Cloudflare <c>siteverify</c> with the secret
/// key, the token of the widget and the client address. It never retries; a call waits at most
/// <see cref="RequestTimeout"/> and at most <see cref="MaxConcurrent"/> calls run at once, a call that finds
/// no place is <see cref="TurnstileResult.Capacity"/> at once, without waiting (NFR1.31). Any failure of
/// the call is <see cref="TurnstileResult.Unavailable"/>, so the login stays closed. One structured line
/// (<c>Kind</c>, <c>Result</c>) is written for every answer that is not <see cref="TurnstileResult.Passed"/>;
/// the token, the secret key, the address and the email are never part of it (NFR2.12).
/// </summary>
public sealed partial class TurnstileVerifier : ITurnstileVerifier, IDisposable
{
    public const int MaxConcurrent = 20;

    public static readonly TimeSpan RequestTimeout = TimeSpan.FromSeconds(5);

    public static readonly Uri SiteverifyUrl = new("https://challenges.cloudflare.com/turnstile/v0/siteverify");

    private const string KindRejected = "rejected";
    private const string KindUnavailable = "unavailable";

    private static readonly HashSet<string> ConfigurationErrors = new(StringComparer.Ordinal)
    {
        "missing-input-secret",
        "invalid-input-secret",
    };

    private static readonly HashSet<string> TokenErrors = new(StringComparer.Ordinal)
    {
        "missing-input-response",
        "invalid-input-response",
        "timeout-or-duplicate",
        "bad-request",
    };

    private readonly HttpClient _client;
    private readonly TurnstileSettings _settings;
    private readonly ILogger<TurnstileVerifier> _logger;
    private readonly TimeSpan _timeout;
    private readonly SemaphoreSlim _places = new(MaxConcurrent, MaxConcurrent);

    public TurnstileVerifier(HttpClient client, TurnstileSettings settings, ILogger<TurnstileVerifier> logger, TimeSpan? timeout = null)
    {
        ArgumentNullException.ThrowIfNull(client);
        ArgumentNullException.ThrowIfNull(settings);
        ArgumentNullException.ThrowIfNull(logger);

        _client = client;
        _settings = settings;
        _logger = logger;
        _timeout = timeout ?? RequestTimeout;
    }

    public Task<TurnstileResult> VerifyAsync(string? token, string? remoteIp, CancellationToken cancellationToken) =>
        VerifyForHostAsync(token, remoteIp, _settings.ExpectedHostname, cancellationToken);

    public async Task<TurnstileResult> VerifyForHostAsync(string? token, string? remoteIp, string? expectedHostname, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(token))
        {
            LogInformation(KindRejected, "missing-token");
            return TurnstileResult.Rejected;
        }

        // Wait(0) never blocks: no place means "Unavailable" now. Release only follows a place that was taken.
        if (!_places.Wait(0, CancellationToken.None))
        {
            LogWarning(KindUnavailable, "capacity");
            return TurnstileResult.Capacity;
        }

        try
        {
            return await CallAsync(token, remoteIp, expectedHostname, cancellationToken);
        }
        finally
        {
            _places.Release();
        }
    }

    public void Dispose() => _places.Dispose();

    private async Task<TurnstileResult> CallAsync(string token, string? remoteIp, string? expectedHostname, CancellationToken cancellationToken)
    {
        try
        {
            using var limit = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            limit.CancelAfter(_timeout);

            using var request = new HttpRequestMessage(HttpMethod.Post, SiteverifyUrl) { Content = Form(token, remoteIp) };
            using var response = await _client.SendAsync(request, limit.Token);
            response.EnsureSuccessStatusCode();
            await using var body = await response.Content.ReadAsStreamAsync(limit.Token);
            using var document = await JsonDocument.ParseAsync(body, cancellationToken: limit.Token);
            return Interpret(document.RootElement, expectedHostname);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            // The visitor went away: not a fault of Cloudflare or of the configuration, so no line.
            return TurnstileResult.Unavailable;
        }
        catch (OperationCanceledException)
        {
            LogWarning(KindUnavailable, "timeout");
            return TurnstileResult.Unavailable;
        }
        catch (Exception exception) when (exception is HttpRequestException or JsonException or InvalidOperationException)
        {
            LogWarning(KindUnavailable, "network");
            return TurnstileResult.Unavailable;
        }
    }

    private FormUrlEncodedContent Form(string token, string? remoteIp)
    {
        var fields = new List<KeyValuePair<string, string>>
        {
            new("secret", _settings.SecretKey ?? string.Empty),
            new("response", token),
        };
        if (!string.IsNullOrEmpty(remoteIp))
        {
            fields.Add(new("remoteip", remoteIp));
        }

        return new FormUrlEncodedContent(fields);
    }

    private TurnstileResult Interpret(JsonElement root, string? expectedHostname)
    {
        if (root.ValueKind != JsonValueKind.Object)
        {
            LogWarning(KindUnavailable, "network");
            return TurnstileResult.Unavailable;
        }

        if (root.TryGetProperty("success", out var success) && success.ValueKind == JsonValueKind.True)
        {
            return CheckHostname(root, expectedHostname);
        }

        return Refused(ErrorCodes(root));
    }

    private TurnstileResult CheckHostname(JsonElement root, string? expectedHostname)
    {
        // The published test keys answer with a made-up host name, so they are exempt.
        if (string.IsNullOrEmpty(expectedHostname) || _settings.UsesTestSecretKey)
        {
            return TurnstileResult.Passed;
        }

        var hostname = root.TryGetProperty("hostname", out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
        if (string.Equals(hostname, expectedHostname, StringComparison.OrdinalIgnoreCase))
        {
            return TurnstileResult.Passed;
        }

        LogInformation(KindRejected, "hostname-mismatch");
        return TurnstileResult.Rejected;
    }

    private static List<string> ErrorCodes(JsonElement root)
    {
        var codes = new List<string>();
        if (root.TryGetProperty("error-codes", out var list) && list.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in list.EnumerateArray())
            {
                if (item.ValueKind == JsonValueKind.String && item.GetString() is { } code)
                {
                    codes.Add(code);
                }
            }
        }

        return codes;
    }

    /// <summary>
    /// Only a code from the known lists reaches the log, so text from the network never does. A wrong secret
    /// is an error for the owner; a bad or used token is information; Cloudflare's own fault or a code nobody
    /// knows is a warning.
    /// </summary>
    private TurnstileResult Refused(List<string> codes)
    {
        var configuration = codes.FirstOrDefault(ConfigurationErrors.Contains);
        if (configuration is not null)
        {
            // Not a fault of the visitor's token: the check cannot be made with these keys (BR5.2 of the contact
            // form). The admin login answers the same 403 for this and for a rejected token.
            LogError(KindUnavailable, configuration);
            return TurnstileResult.Unavailable;
        }

        var token = codes.FirstOrDefault(TokenErrors.Contains);
        if (token is not null)
        {
            LogInformation(KindRejected, token);
            return TurnstileResult.Rejected;
        }

        if (codes.Contains("internal-error", StringComparer.Ordinal))
        {
            LogWarning(KindUnavailable, "internal-error");
            return TurnstileResult.Unavailable;
        }

        LogWarning(KindRejected, "unknown");
        return TurnstileResult.Rejected;
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Turnstile check {Kind}: {Result}; the keys of the bot check are wrong")]
    private partial void LogError(string kind, string result);

    [LoggerMessage(Level = LogLevel.Information, Message = "Turnstile check {Kind}: {Result}")]
    private partial void LogInformation(string kind, string result);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Turnstile check {Kind}: {Result}")]
    private partial void LogWarning(string kind, string result);
}
