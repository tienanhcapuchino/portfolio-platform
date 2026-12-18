using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Revalidation;

namespace Portfolio.Infrastructure.Revalidation;

/// <summary>
/// The real side of C8 (PS23): tells the web, with a signed call, which tags changed. It is
/// called after the save has succeeded and does not hold the save up: <see cref="NotifyAsync"/>
/// hands the call to a background task and returns. A try waits 2 seconds; a try that fails by
/// error, timeout or a 5xx is repeated after 200 ms and then 500 ms, at most three tries. A
/// rejection of the call (a 4xx, as a wrong secret gives) is not repeated. The last failure is a
/// warning and never an exception. Neither the secret nor the body is logged.
/// </summary>
public sealed partial class HttpRevalidationNotifier : IRevalidationNotifier
{
    public const int MaxAttempts = 3;

    public static readonly TimeSpan[] RetryDelays = [TimeSpan.FromMilliseconds(200), TimeSpan.FromMilliseconds(500)];

    private readonly HttpClient _client;
    private readonly RevalidationSettings _settings;
    private readonly TimeProvider _time;
    private readonly ILogger<HttpRevalidationNotifier> _logger;
    private readonly TimeSpan _attemptTimeout;
    private readonly Func<TimeSpan, Task> _delay;
    private readonly ConcurrentDictionary<Task, byte> _pending = new();

    public HttpRevalidationNotifier(
        HttpClient client,
        RevalidationSettings settings,
        TimeProvider time,
        ILogger<HttpRevalidationNotifier> logger,
        TimeSpan? attemptTimeout = null,
        Func<TimeSpan, Task>? delay = null)
    {
        _client = client;
        _settings = settings;
        _time = time;
        _logger = logger;
        _attemptTimeout = attemptTimeout ?? RevalidationSettings.RequestTimeout;
        _delay = delay ?? (duration => Task.Delay(duration, time));
    }

    public Task NotifyAsync(RevalidationRequest request, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        // Not the token of the request that saved: the save is finished and its caller may go.
        var delivery = Task.Run(() => DeliverAsync(request));
        _pending[delivery] = 0;
        _ = delivery.ContinueWith(
            finished => _pending.TryRemove(finished, out _),
            CancellationToken.None,
            TaskContinuationOptions.ExecuteSynchronously,
            TaskScheduler.Default);
        return Task.CompletedTask;
    }

    /// <summary>Waits until every call handed over so far has ended (for tests and for shutdown).</summary>
    public Task WaitForPendingAsync() => Task.WhenAll(_pending.Keys);

    private async Task DeliverAsync(RevalidationRequest request)
    {
        var body = JsonSerializer.Serialize(new Payload(request.Tags, request.Paths), PayloadOptions);
        var outcome = "not tried";
        for (var attempt = 0; attempt < MaxAttempts; attempt++)
        {
            if (attempt > 0)
            {
                await _delay(RetryDelays[attempt - 1]);
            }

            try
            {
                using var timeout = new CancellationTokenSource(_attemptTimeout);
                using var message = Build(body);
                using var response = await _client.SendAsync(message, timeout.Token);
                if (response.IsSuccessStatusCode)
                {
                    LogDelivered(string.Join(',', request.Tags), request.Paths.Count, attempt + 1);
                    return;
                }

                outcome = ((int)response.StatusCode).ToString(CultureInfo.InvariantCulture);
                if ((int)response.StatusCode < (int)HttpStatusCode.InternalServerError)
                {
                    break;
                }
            }
            catch (Exception exception) when (exception is HttpRequestException or OperationCanceledException or TimeoutException)
            {
                outcome = exception.GetType().Name;
            }
        }

        LogFailed(request.Tags.Count, request.Paths.Count, outcome, string.Join(',', request.Tags));
    }

    private HttpRequestMessage Build(string body)
    {
        // A new time for each try, so a late try is not refused as old.
        var timestamp = _time.GetUtcNow().ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture);
        var message = new HttpRequestMessage(HttpMethod.Post, _settings.Url)
        {
            Content = new StringContent(body, Encoding.UTF8, "application/json"),
        };
        message.Headers.Add(RevalidationSignature.TimestampHeader, timestamp);
        message.Headers.Add(RevalidationSignature.SignatureHeader, RevalidationSignature.Sign(_settings.Secret, timestamp, body));
        return message;
    }

    private static readonly JsonSerializerOptions PayloadOptions = new(JsonSerializerDefaults.Web);

    private sealed record Payload(IReadOnlyList<string> Tags, IReadOnlyList<string> Paths);

    [LoggerMessage(Level = LogLevel.Warning, Message = "The web was not told about a change ({TagCount} tags, {PathCount} paths): {Outcome}; the page shows the old content until its cache expires; tags {Tags}")]
    private partial void LogFailed(int tagCount, int pathCount, string outcome, string tags);

    [LoggerMessage(Level = LogLevel.Information, Message = "The web was told about a change (tags {Tags}, {PathCount} paths) after {Attempts} tries")]
    private partial void LogDelivered(string tags, int pathCount, int attempts);
}
