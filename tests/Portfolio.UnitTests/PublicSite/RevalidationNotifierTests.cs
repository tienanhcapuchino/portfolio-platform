using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Configuration;
using Portfolio.Application.Revalidation;
using Portfolio.Infrastructure.Revalidation;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>PS22, PS23, PS37, NFR3.11, NFR6.28: the signed call to the web and the tags a save raises.</summary>
public sealed class RevalidationNotifierTests
{
    // A test constant, not a secret of any environment.
    private const string TestSecret = "test-secret-0123456789abcdef0123456789";

    private sealed record Recorded(string Body, string Timestamp, string Signature, Uri Url, HttpMethod Method);

    private sealed class FakeHandler(Func<int, HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> respond) : HttpMessageHandler
    {
        private readonly List<Recorded> _calls = [];

        public IReadOnlyList<Recorded> Calls
        {
            get
            {
                lock (_calls)
                {
                    return [.. _calls];
                }
            }
        }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            int number;
            lock (_calls)
            {
                number = _calls.Count + 1;
                _calls.Add(new Recorded(
                    request.Content!.ReadAsStringAsync(cancellationToken).Result,
                    request.Headers.GetValues(RevalidationSignature.TimestampHeader).Single(),
                    request.Headers.GetValues(RevalidationSignature.SignatureHeader).Single(),
                    request.RequestUri!,
                    request.Method));
            }

            return await respond(number, request, cancellationToken);
        }
    }

    private sealed class TestLogger : ILogger<HttpRevalidationNotifier>
    {
        public List<(LogLevel Level, string Message)> Entries { get; } = [];

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            lock (Entries)
            {
                Entries.Add((logLevel, formatter(state, exception)));
            }
        }
    }

    private static (HttpRevalidationNotifier Notifier, FakeHandler Handler, TestLogger Log, List<TimeSpan> Delays) Create(
        Func<int, HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> respond,
        TimeSpan? attemptTimeout = null)
    {
        var handler = new FakeHandler(respond);
        var log = new TestLogger();
        var delays = new List<TimeSpan>();
        var notifier = new HttpRevalidationNotifier(
            new HttpClient(handler),
            new RevalidationSettings(new Uri("http://web:3000/internal/revalidate"), TestSecret),
            new FakeTimeProvider(new DateTimeOffset(2026, 12, 6, 0, 0, 0, TimeSpan.Zero)),
            log,
            attemptTimeout ?? TimeSpan.FromSeconds(2),
            delay =>
            {
                lock (delays)
                {
                    delays.Add(delay);
                }

                return Task.CompletedTask;
            });
        return (notifier, handler, log, delays);
    }

    private static Task<HttpResponseMessage> Status(HttpStatusCode code) => Task.FromResult(new HttpResponseMessage(code));

    [Fact]
    public void The_signature_follows_the_documented_vector()
    {
        // Computed with an independent HMAC-SHA256 implementation over "<timestamp>.<body>".
        Assert.Equal(
            "7d65df8eaa794e40fa9ca63890d6c3fe309d0feb14b95d1e5fe88f5ea0268013",
            RevalidationSignature.Sign(TestSecret, "1760000000", "{\"tags\":[\"projects\"],\"paths\":[]}"));
    }

    [Fact]
    public void Changing_the_timestamp_or_the_body_changes_the_signature()
    {
        var baseline = RevalidationSignature.Sign(TestSecret, "1760000000", "{}");

        Assert.NotEqual(baseline, RevalidationSignature.Sign(TestSecret, "1760000001", "{}"));
        Assert.NotEqual(baseline, RevalidationSignature.Sign(TestSecret, "1760000000", "{ }"));
    }

    [Fact]
    public async Task A_notification_is_posted_signed_with_the_time_and_the_tags()
    {
        var (notifier, handler, _, _) = Create((_, _, _) => Status(HttpStatusCode.NoContent));

        await notifier.NotifyAsync(new RevalidationRequest(["projects", "project:alpha"], ["/projects"]));
        await notifier.WaitForPendingAsync();

        var call = Assert.Single(handler.Calls);
        Assert.Equal(HttpMethod.Post, call.Method);
        Assert.Equal("http://web:3000/internal/revalidate", call.Url.ToString());
        Assert.Equal(new DateTimeOffset(2026, 12, 6, 0, 0, 0, TimeSpan.Zero).ToUnixTimeSeconds().ToString(), call.Timestamp);
        Assert.Equal(RevalidationSignature.Sign(TestSecret, call.Timestamp, call.Body), call.Signature);
        using var body = JsonDocument.Parse(call.Body);
        Assert.Equal(["projects", "project:alpha"], body.RootElement.GetProperty("tags").EnumerateArray().Select(item => item.GetString()));
        Assert.Equal("/projects", body.RootElement.GetProperty("paths")[0].GetString());
    }

    [Fact]
    public async Task A_failing_try_is_repeated_after_200_and_500_ms_until_it_works()
    {
        var (notifier, handler, log, delays) = Create((number, _, _) =>
            number < 3 ? Status(HttpStatusCode.ServiceUnavailable) : Status(HttpStatusCode.NoContent));

        await notifier.NotifyAsync(new RevalidationRequest(tags: ["profile"]));
        await notifier.WaitForPendingAsync();

        Assert.Equal(3, handler.Calls.Count);
        Assert.Equal([TimeSpan.FromMilliseconds(200), TimeSpan.FromMilliseconds(500)], delays);
        Assert.DoesNotContain(log.Entries, entry => entry.Level >= LogLevel.Warning);
    }

    [Fact]
    public async Task After_three_failures_one_warning_is_written_and_nothing_is_thrown()
    {
        var (notifier, handler, log, _) = Create((_, _, _) => throw new HttpRequestException("connection-detail-5521"));

        await notifier.NotifyAsync(new RevalidationRequest(tags: ["profile"]));
        await notifier.WaitForPendingAsync();

        Assert.Equal(3, handler.Calls.Count);
        var warning = Assert.Single(log.Entries, entry => entry.Level == LogLevel.Warning);
        Assert.Contains("HttpRequestException", warning.Message, StringComparison.Ordinal);
        Assert.DoesNotContain(TestSecret, warning.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("connection-detail-5521", warning.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_try_that_does_not_answer_in_time_counts_as_failed()
    {
        var (notifier, handler, log, _) = Create(
            async (_, _, token) =>
            {
                await Task.Delay(Timeout.Infinite, token);
                return new HttpResponseMessage(HttpStatusCode.NoContent);
            },
            attemptTimeout: TimeSpan.FromMilliseconds(30));

        await notifier.NotifyAsync(new RevalidationRequest(tags: ["profile"]));
        await notifier.WaitForPendingAsync();

        Assert.Equal(3, handler.Calls.Count);
        Assert.Single(log.Entries, entry => entry.Level == LogLevel.Warning);
    }

    [Fact]
    public async Task A_rejection_is_not_repeated_but_is_reported()
    {
        var (notifier, handler, log, _) = Create((_, _, _) => Status(HttpStatusCode.Unauthorized));

        await notifier.NotifyAsync(new RevalidationRequest(tags: ["profile"]));
        await notifier.WaitForPendingAsync();

        Assert.Single(handler.Calls);
        Assert.Contains("401", Assert.Single(log.Entries, entry => entry.Level == LogLevel.Warning).Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Notify_returns_before_the_web_has_answered()
    {
        var release = new TaskCompletionSource();
        var (notifier, handler, _, _) = Create(async (_, _, _) =>
        {
            await release.Task;
            return new HttpResponseMessage(HttpStatusCode.NoContent);
        });

        var notify = notifier.NotifyAsync(new RevalidationRequest(tags: ["profile"]));

        Assert.True(notify.IsCompletedSuccessfully);
        release.SetResult();
        await notifier.WaitForPendingAsync();
        Assert.Single(handler.Calls);
    }

    [Fact]
    public void A_profile_change_raises_the_profile_tag_only() =>
        Assert.Equal(["profile"], RevalidationTags.ForProfileChange().Tags);

    [Fact]
    public void A_project_change_raises_the_project_tags_and_the_sitemap_with_both_slugs_when_renamed()
    {
        Assert.Equal(
            ["projects", "project:alpha", "sitemap"],
            RevalidationTags.ForProjectChange("alpha").Tags);
        Assert.Equal(
            ["projects", "project:beta", "project:alpha", "sitemap"],
            RevalidationTags.ForProjectChange("beta", previousSlug: "alpha").Tags);
        Assert.Equal(
            ["projects", "project:alpha", "sitemap"],
            RevalidationTags.ForProjectChange("alpha", previousSlug: "alpha").Tags);
    }

    [Fact]
    public void A_page_change_and_a_post_change_raise_their_tags()
    {
        Assert.Equal(["pages", "sitemap"], RevalidationTags.ForPageChange().Tags);
        Assert.Equal(
            ["posts", "post:hello", "rss", "sitemap"],
            RevalidationTags.ForPostChange("hello").Tags);
    }

    [Theory]
    [InlineData("projects", true)]
    [InlineData("posts", true)]
    [InlineData("profile", true)]
    [InlineData("pages", true)]
    [InlineData("rss", true)]
    [InlineData("sitemap", true)]
    [InlineData("branding", true)]
    [InlineData("project:case-study", true)]
    [InlineData("post:hello", true)]
    [InlineData("project:", false)]
    [InlineData("project:Bad Slug", false)]
    [InlineData("post:a--b", false)]
    [InlineData("unknown", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void Only_the_nine_forms_are_tags_of_the_web(string? tag, bool expected) =>
        Assert.Equal(expected, RevalidationTags.IsKnownTag(tag));

    [Fact]
    public void Without_an_address_the_call_is_off()
    {
        Assert.Null(RevalidationSettings.Load(_ => null, isProduction: true));
        Assert.Null(RevalidationSettings.Load(
            key => key == RevalidationSettings.SecretKey ? TestSecret : null,
            isProduction: true));
    }

    [Fact]
    public void In_production_the_start_stops_when_the_secret_is_missing_or_short_and_names_no_value()
    {
        string? Read(string key, string? secret) => key == RevalidationSettings.UrlKey ? "http://web:3000/internal/revalidate" : secret;

        var missing = Assert.Throws<ConfigurationException>(() => RevalidationSettings.Load(key => Read(key, null), isProduction: true));
        var shortSecret = Assert.Throws<ConfigurationException>(() => RevalidationSettings.Load(key => Read(key, "too-short-secret"), isProduction: true));

        Assert.Contains(RevalidationSettings.SecretKey, missing.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("too-short-secret", shortSecret.Message, StringComparison.Ordinal);
        Assert.NotNull(RevalidationSettings.Load(key => Read(key, TestSecret), isProduction: true));
    }

    [Fact]
    public void Outside_production_any_non_empty_secret_is_enough_but_the_address_must_be_a_url()
    {
        string? Read(string key) => key == RevalidationSettings.UrlKey ? "http://web:3000/internal/revalidate" : "x";

        Assert.NotNull(RevalidationSettings.Load(Read, isProduction: false));
        Assert.Throws<ConfigurationException>(() => RevalidationSettings.Load(
            key => key == RevalidationSettings.UrlKey ? "not a url" : "x",
            isProduction: false));
    }
}
