using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Cv;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;
using Serilog.Events;

namespace Portfolio.IntegrationTests.PublicSite;

/// <summary>The CV endpoints (PS31 to PS36) against a real database and the real PDF renderer.</summary>
[Trait("Unit", "u3-public-site")]
[Collection(PostgresCollection.Name)]
public sealed class CvApiTests(PostgresFixture postgres)
{
    private const string Proxy = "172.30.0.10";

    private sealed class CollectingHandler : ICvDownloadedHandler
    {
        private readonly List<CvDownloaded> _events = [];

        public IReadOnlyList<CvDownloaded> Events
        {
            get
            {
                lock (_events)
                {
                    return [.. _events];
                }
            }
        }

        public Task HandleAsync(CvDownloaded downloaded, CancellationToken cancellationToken)
        {
            lock (_events)
            {
                _events.Add(downloaded);
            }

            return Task.CompletedTask;
        }
    }

    private sealed class FailingHandler : ICvDownloadedHandler
    {
        public Task HandleAsync(CvDownloaded downloaded, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("receiver-detail-4411");
    }

    private sealed class FailingRenderer : ICvPdfRenderer
    {
        public byte[] Render(CvData data) => throw new InvalidOperationException("render-detail-7731");
    }

    private sealed record Started(ContentDb Db, ApiFactory Root, WebApplicationFactory<Program> Factory, CollectingHandler Events)
        : IAsyncDisposable
    {
        public ValueTask DisposeAsync() => Root.DisposeAsync();
    }

    private async Task<Started> StartAsync(bool seed = true, Action<IServiceCollection>? services = null)
    {
        var db = await ContentDb.CreateAsync(postgres);
        if (seed)
        {
            await db.SaveAllAsync(
                Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
                {
                    Summary = ContentDb.Both("Tóm tắt", "Summary"),
                    Headline = ContentDb.Both("Kỹ sư", "Engineer"),
                }),
                Experience.Create(ContentDb.ExperienceDraft()));
        }

        var root = new ApiFactory { Clock = db.Clock };
        root.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        var events = new CollectingHandler();
        var factory = root.WithWebHostBuilder(builder => builder.ConfigureTestServices(collection =>
        {
            collection.AddSingleton<ICvDownloadedHandler>(events);
            services?.Invoke(collection);
        }));
        return new Started(db, root, factory, events);
    }

    private static HttpRequestMessage Download(string query, string? visitor = null, HttpMethod? method = null)
    {
        var request = new HttpRequestMessage(method ?? HttpMethod.Get, "/api/public/cv.pdf" + query);
        if (visitor is not null)
        {
            request.Headers.Add(ApiFactory.ConnectionAddressHeader, Proxy);
            request.Headers.Add("CF-Connecting-IP", visitor);
        }

        return request;
    }

    private static async Task<IReadOnlyList<CvDownloaded>> EventsAfterAsync(CollectingHandler handler, int expected)
    {
        // The event goes out after the answer has been sent, so it can arrive a moment later.
        for (var attempt = 0; attempt < 50 && handler.Events.Count < expected; attempt++)
        {
            await Task.Delay(20);
        }

        await Task.Delay(50);
        return handler.Events;
    }

    [Fact]
    public async Task A_download_answers_a_pdf_with_the_headers_of_ps31()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        using var response = await client.SendAsync(Download("?lang=vi"));
        var bytes = await response.Content.ReadAsByteArrayAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/pdf", response.Content.Headers.ContentType!.MediaType);
        Assert.Equal("attachment", response.Content.Headers.ContentDisposition!.DispositionType);
        Assert.Equal("nguyen-van-a-cv-vi.pdf", response.Content.Headers.ContentDisposition.FileName);
        Assert.Equal("no-store", response.Headers.CacheControl!.ToString());
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("%PDF-", Encoding.ASCII.GetString(bytes, 0, 5));
        Assert.Contains(
            Convert.ToHexString(Encoding.BigEndianUnicode.GetBytes("Nguyễn Văn A")),
            Encoding.Latin1.GetString(bytes),
            StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task The_english_cv_has_the_english_file_name()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        using var response = await client.SendAsync(Download("?lang=en"));

        Assert.Equal("nguyen-van-a-cv-en.pdf", response.Content.Headers.ContentDisposition!.FileName);
    }

    [Theory]
    [InlineData("")]
    [InlineData("?lang=")]
    [InlineData("?lang=fr")]
    [InlineData("?lang=EN")]
    [InlineData("?lang=vi&lang=en")]
    public async Task A_missing_or_unknown_language_is_422_validation_failed(string query)
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        using var response = await client.SendAsync(Download(query));
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal("validation_failed", body.RootElement.GetProperty("code").GetString());
        Assert.Empty(await EventsAfterAsync(started.Events, 1));
    }

    [Fact]
    public async Task A_language_that_cannot_be_made_is_404_cv_unavailable_and_no_event()
    {
        await using var started = await StartAsync(seed: false);
        using var client = started.Factory.CreateClient();

        using var response = await client.SendAsync(Download("?lang=en"));
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("cv_unavailable", body.RootElement.GetProperty("code").GetString());
        Assert.Empty(await EventsAfterAsync(started.Events, 1));
    }

    [Fact]
    public async Task Only_a_full_get_that_answers_200_raises_the_event_with_a_normalised_campaign()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        using var ok = await client.SendAsync(Download("?lang=vi&utm_campaign=LinkedIn-2026"));
        using var invalidCampaign = await client.SendAsync(Download("?lang=en&utm_campaign=bad_value"));
        var events = await EventsAfterAsync(started.Events, 2);

        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal(HttpStatusCode.OK, invalidCampaign.StatusCode);
        Assert.Equal(2, events.Count);
        Assert.Equal("vi", events[0].Language);
        Assert.Equal("linkedin-2026", events[0].UtmCampaign);
        Assert.Equal("en", events[1].Language);
        Assert.Null(events[1].UtmCampaign);
        Assert.Equal(TimeSpan.Zero, events[0].OccurredAt.Offset);
    }

    [Fact]
    public async Task A_head_request_and_a_range_request_raise_no_event()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        using var head = await client.SendAsync(Download("?lang=en", method: HttpMethod.Head));
        using var ranged = Download("?lang=en");
        ranged.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(0, 10);
        using var partial = await client.SendAsync(ranged);

        Assert.NotEqual(HttpStatusCode.OK, head.StatusCode);
        Assert.Equal(HttpStatusCode.OK, partial.StatusCode);
        Assert.Empty(await EventsAfterAsync(started.Events, 1));
    }

    [Fact]
    public async Task A_receiver_that_fails_does_not_touch_the_download_and_is_only_logged()
    {
        await using var started = await StartAsync(services: collection =>
            collection.AddSingleton<ICvDownloadedHandler, FailingHandler>());
        using var client = started.Factory.CreateClient();

        using var response = await client.SendAsync(Download("?lang=en"));
        await EventsAfterAsync(started.Events, 1);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(
            started.Root.Log.Events,
            logged => logged.Level == LogEventLevel.Warning && logged.RenderMessage().Contains("FailingHandler", StringComparison.Ordinal));
        Assert.DoesNotContain("receiver-detail-4411", started.Root.Log.AllText, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_eleventh_download_of_a_visitor_in_a_minute_is_429_with_retry_after_and_a_warning()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        for (var count = 0; count < 10; count++)
        {
            using var allowed = await client.SendAsync(Download("?lang=en", "203.0.113.7"));
            Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
        }

        using var limited = await client.SendAsync(Download("?lang=en", "203.0.113.7"));
        using var body = JsonDocument.Parse(await limited.Content.ReadAsStringAsync());

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.Equal("rate_limited", body.RootElement.GetProperty("code").GetString());
        Assert.True(limited.Headers.RetryAfter!.Delta!.Value.TotalSeconds > 0);
        Assert.Contains(
            started.Root.Log.Events,
            logged => logged.Level == LogEventLevel.Warning && logged.RenderMessage().Contains("429", StringComparison.Ordinal));
        Assert.Empty((await EventsAfterAsync(started.Events, 12)).Skip(10));
    }

    [Fact]
    public async Task Two_visitors_have_their_own_limit()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        for (var count = 0; count < 10; count++)
        {
            using var first = await client.SendAsync(Download("?lang=en", "203.0.113.7"));
            Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        }

        using var other = await client.SendAsync(Download("?lang=en", "203.0.113.8"));
        using var limited = await client.SendAsync(Download("?lang=en", "203.0.113.7"));

        Assert.Equal(HttpStatusCode.OK, other.StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    [Fact]
    public async Task A_forged_visitor_header_from_an_untrusted_connection_is_ignored()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        // From an address that is not the proxy, the header cannot pick another counter.
        for (var count = 0; count < 12; count++)
        {
            using var request = Download("?lang=en");
            request.Headers.Add(ApiFactory.ConnectionAddressHeader, "172.30.0.150");
            request.Headers.Add("CF-Connecting-IP", "198.51.100." + count);
            using var response = await client.SendAsync(request);
            Assert.Equal(count < 10 ? HttpStatusCode.OK : HttpStatusCode.TooManyRequests, response.StatusCode);
        }
    }

    [Fact]
    public async Task A_failing_renderer_is_500_internal_error_with_an_error_log_and_no_detail_in_the_body()
    {
        await using var started = await StartAsync(services: collection =>
            collection.AddSingleton<ICvPdfService>(provider =>
                new CvPdfService(new FailingRenderer(), provider.GetRequiredService<Microsoft.Extensions.Logging.ILogger<CvPdfService>>())));
        using var client = started.Factory.CreateClient();

        using var response = await client.SendAsync(Download("?lang=en"));
        var text = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Contains("internal_error", text, StringComparison.Ordinal);
        Assert.DoesNotContain("render-detail-7731", text, StringComparison.Ordinal);
        Assert.Contains(started.Root.Log.Events, logged => logged.Level == LogEventLevel.Error);
        Assert.Empty(await EventsAfterAsync(started.Events, 1));
    }

    [Fact]
    public async Task Availability_tells_each_language_and_makes_no_pdf()
    {
        var renderer = new CountingRenderer();
        await using var started = await StartAsync(services: collection =>
            collection.AddSingleton<ICvPdfRenderer>(renderer));
        await started.Db.SaveAsync(Experience.Create(ContentDb.ExperienceDraft()));
        using var client = started.Factory.CreateClient();

        using var response = await client.GetAsync("/api/public/cv/availability");
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(body.RootElement.GetProperty("en").GetBoolean());
        Assert.True(body.RootElement.GetProperty("vi").GetBoolean());
        Assert.Matches("^\"[0-9a-f]{64}\"$", response.Headers.ETag!.ToString());
        Assert.Equal(0, renderer.Calls);
    }

    [Fact]
    public async Task Availability_is_false_for_a_language_the_cv_cannot_be_made_in_and_agrees_with_the_download()
    {
        await using var started = await StartAsync(seed: false);
        await started.Db.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = new LocalizedText("Tóm tắt", null),
            }),
            Experience.Create(ContentDb.ExperienceDraft()));
        using var client = started.Factory.CreateClient();

        using var availability = JsonDocument.Parse(await client.GetStringAsync("/api/public/cv/availability"));
        using var english = await client.SendAsync(Download("?lang=en"));
        using var vietnamese = await client.SendAsync(Download("?lang=vi"));

        Assert.False(availability.RootElement.GetProperty("en").GetBoolean());
        Assert.True(availability.RootElement.GetProperty("vi").GetBoolean());
        Assert.Equal(HttpStatusCode.NotFound, english.StatusCode);
        Assert.Equal(HttpStatusCode.OK, vietnamese.StatusCode);
    }

    [Fact]
    public async Task Availability_is_not_counted_by_the_download_limit()
    {
        await using var started = await StartAsync();
        using var client = started.Factory.CreateClient();

        for (var count = 0; count < 15; count++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, "/api/public/cv/availability");
            request.Headers.Add(ApiFactory.ConnectionAddressHeader, Proxy);
            request.Headers.Add("CF-Connecting-IP", "203.0.113.9");
            using var response = await client.SendAsync(request);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }

        using var download = await client.SendAsync(Download("?lang=en", "203.0.113.9"));
        Assert.Equal(HttpStatusCode.OK, download.StatusCode);
    }

    private sealed class CountingRenderer : ICvPdfRenderer
    {
        private int _calls;

        public int Calls => Volatile.Read(ref _calls);

        public byte[] Render(CvData data)
        {
            Interlocked.Increment(ref _calls);
            return Encoding.ASCII.GetBytes("%PDF-counted");
        }
    }
}
