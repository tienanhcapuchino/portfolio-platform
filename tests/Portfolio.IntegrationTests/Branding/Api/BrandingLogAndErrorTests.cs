using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using Portfolio.Domain.Media;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;
using Serilog.Events;

namespace Portfolio.IntegrationTests.Branding.Api;

/// <summary>
/// The log and the errors of the branding endpoints in the real API: what a refusal writes (NFR22.15), what a save writes (NFR23.13),
/// that no secret reaches the log on any path (NFR23.10, NFR23.14), that every error is a problem document (NFR23.11) and that an image
/// can only come from the library by its id (NFR23.5).
/// </summary>
[Trait("Unit", "u11-site-branding")]
[Collection(PostgresCollection.Name)]
public sealed class BrandingLogAndErrorTests(PostgresFixture postgres)
{
    private const string Proxy = "172.30.0.10";
    private const string AdminPath = "/api/admin/branding";
    private const string PublicPath = "/api/public/branding";

    private static HttpRequestMessage Send(HttpMethod method, string path, string? cookie, string? json = null, string? ifMatch = null, bool signal = true)
    {
        var request = AdminApiHost.Post(path, json, signal, AdminApiHost.AllowedOrigin, cookie);
        request.Method = method;
        if (ifMatch is not null)
        {
            request.Headers.TryAddWithoutValidation("If-Match", ifMatch);
        }

        return request;
    }

    private static HttpRequestMessage Put(string cookie, string json, string? ifMatch = "\"0\"") => Send(HttpMethod.Put, AdminPath, cookie, json, ifMatch);

    /// <summary>A whole body; <paramref name="sharedLightJson"/> is the raw JSON of <c>sharedLogo.light</c> when a test needs a shape the form never sends.</summary>
    private static string Body(string? siteName = null, string? copyright = null, string publicTheme = "workshop", string sharedLightJson = "null") =>
        $$"""
        {"siteName":{{JsonSerializer.Serialize(siteName)}},"copyrightText":{{JsonSerializer.Serialize(copyright)}},"logoDisplayMode":"besideName","publicTheme":"{{publicTheme}}","adminTheme":"workshop","sharedLogo":{"light":{{sharedLightJson}},"dark":null},"publicLogo":{"light":null,"dark":null},"adminLogo":{"light":null,"dark":null},"favicon":null}
        """;

    private async Task<(AdminApiHost Host, string Cookie)> StartAsync(Action<ApiFactory>? configure = null)
    {
        var host = await AdminApiHost.StartAsync(postgres, configure);
        return (host, await host.LoginAsync());
    }

    private static string Scalar(LogEvent logEvent, string name) =>
        logEvent.Properties.TryGetValue(name, out var value) ? value.ToString().Trim('"') : string.Empty;

    /// <summary>The events of the save of the settings (they carry the version before the save).</summary>
    private static List<LogEvent> Saves(AdminApiHost host) =>
        host.Factory.Log.Events.Where(logEvent => logEvent.Properties.ContainsKey("VersionBefore") && logEvent.Properties.ContainsKey("Outcome")).ToList();

    /// <summary>The request summaries of one method, path and status.</summary>
    private static List<LogEvent> Summaries(AdminApiHost host, string method, string path, int status) =>
        host.Factory.Log.Events
            .Where(logEvent => logEvent.Properties.ContainsKey("ElapsedMs")
                && Scalar(logEvent, "Method") == method
                && Scalar(logEvent, "Path") == path
                && Scalar(logEvent, "Status") == status.ToString(CultureInfo.InvariantCulture))
            .ToList();

    [Fact]
    public async Task A_save_logs_one_event_with_the_versions_before_and_after_the_groups_and_the_time()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        await host.Client.SendAsync(Put(cookie, Body("FirstTypedName", publicTheme: "blueprint")));
        await host.Client.SendAsync(Put(cookie, Body("SecondTypedName", publicTheme: "blueprint"), "\"1\""));

        var saves = Saves(host);
        Assert.Equal(2, saves.Count);
        Assert.All(saves, save => Assert.Equal(LogEventLevel.Information, save.Level));
        Assert.Equal("Ok", Scalar(saves[0], "Outcome"));
        Assert.Equal("0", Scalar(saves[0], "VersionBefore"));
        Assert.Equal("1", Scalar(saves[0], "VersionAfter"));
        Assert.Equal("theme,text", Scalar(saves[0], "Groups"));
        Assert.True(double.Parse(Scalar(saves[0], "DurationMs"), CultureInfo.InvariantCulture) >= 0);
        Assert.Equal("1", Scalar(saves[1], "VersionBefore"));
        Assert.Equal("2", Scalar(saves[1], "VersionAfter"));
        Assert.Equal("text", Scalar(saves[1], "Groups"));
        Assert.DoesNotContain("TypedName", host.Factory.Log.AllText, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_409_is_logged_at_information_level_with_the_outcome_and_without_what_was_typed()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        await host.Client.SendAsync(Put(cookie, Body("Stored")));

        var response = await host.Client.SendAsync(Put(cookie, Body("TypedStaleName"), "\"0\""));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var conflict = Assert.Single(Saves(host), save => Scalar(save, "Outcome") == "VersionConflict");
        Assert.Equal(LogEventLevel.Information, conflict.Level);
        Assert.Equal("1", Scalar(conflict, "VersionBefore"));
        Assert.Equal(string.Empty, Scalar(conflict, "Errors"));
        Assert.Single(Summaries(host, "PUT", AdminPath, 409));
        Assert.DoesNotContain("TypedStaleName", host.Factory.Log.AllText, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_422_is_logged_at_information_level_with_the_code_and_the_field_of_each_error_and_no_typed_value()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var response = await host.Client.SendAsync(Put(cookie, Body(new string('S', 121), "Typed {nope} Copyright", "typed-theme")));

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        var refusal = Assert.Single(Saves(host));
        Assert.Equal(LogEventLevel.Information, refusal.Level);
        Assert.Equal("Invalid", Scalar(refusal, "Outcome"));
        Assert.Equal("publicTheme:invalid_theme,siteName:too_long,copyrightText:unknown_placeholder", Scalar(refusal, "Errors"));
        var text = host.Factory.Log.AllText;
        Assert.DoesNotContain("{nope}", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Typed {", text, StringComparison.Ordinal);
        Assert.DoesNotContain("typed-theme", text, StringComparison.Ordinal);
        Assert.DoesNotContain(new string('S', 121), text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_413_is_logged_with_its_event_code_and_no_field_and_nothing_of_the_body()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var response = await host.Client.SendAsync(Put(cookie, Body(new string('Z', 5000))));

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        var summary = Assert.Single(Summaries(host, "PUT", AdminPath, 413));
        Assert.Equal("body_too_large", Scalar(summary, "EventCode"));
        Assert.False(summary.Properties.ContainsKey("Field"));
        Assert.Empty(Saves(host));
        Assert.DoesNotContain("ZZZZZZZZZZ", host.Factory.Log.AllText, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_429_of_the_public_read_is_logged_with_its_status_and_no_field_and_no_address()
    {
        var (host, _) = await StartAsync(factory => factory.Settings["RateLimiting:Policies:public-read:PermitLimit"] = "1");
        await using var _ = host;

        await Through(host.Client, "203.0.113.5");
        var rejected = await Through(host.Client, "203.0.113.5");

        Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
        var summary = Assert.Single(Summaries(host, "GET", PublicPath, 429));
        Assert.Equal(LogEventLevel.Warning, summary.Level);
        Assert.False(summary.Properties.ContainsKey("Field"));
        Assert.DoesNotContain("203.0.113.5", host.Factory.Log.AllText, StringComparison.Ordinal);
    }

    [Fact]
    public async Task No_secret_reaches_the_log_on_any_path_of_the_save_the_failures_included()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var token = cookie["pf_session=".Length..];

        await host.Client.SendAsync(Put(cookie, Body("Typed Site Name", "Typed copyright {year}")));
        await host.Client.SendAsync(Put(cookie, Body("Stale"), "\"0\""));
        await host.Client.SendAsync(Put(cookie, Body(publicTheme: "nope"), "\"1\""));
        await host.Client.SendAsync(Put(cookie, Body(new string('Z', 5000)), "\"1\""));
        await host.Client.SendAsync(Put(cookie, Body("x"), "abc"));
        await host.Client.SendAsync(Send(HttpMethod.Put, AdminPath, cookie, Body("x"), "\"1\"", signal: false));
        await host.Client.SendAsync(Send(HttpMethod.Put, AdminPath, "pf_session=" + new string('A', 43), Body("x"), "\"1\""));
        await host.Client.SendAsync(Send(HttpMethod.Put, AdminPath, null, Body("x"), "\"1\""));
        await host.Client.SendAsync(AdminApiHost.Get(AdminPath, cookie));
        await host.Client.GetAsync($"{PublicPath}?lang=vi");

        var text = host.Factory.Log.AllText;
        Assert.DoesNotContain(AdminApiHost.Password, text, StringComparison.Ordinal);
        Assert.DoesNotContain(token, text, StringComparison.Ordinal);
        Assert.DoesNotContain(cookie, text, StringComparison.Ordinal);
        Assert.DoesNotContain("pf_session", text, StringComparison.Ordinal);
        Assert.DoesNotContain("pf_pending", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Typed Site Name", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Typed copyright", text, StringComparison.Ordinal);

        // The app code is six digits: it is looked for as a whole number, so that a run of digits inside a trace id is not taken for it.
        Assert.DoesNotMatch($"(?<![0-9a-fA-F]){Regex.Escape(host.TotpNow())}(?![0-9a-fA-F])", text);
        Assert.NotEmpty(host.RecoveryCodes);
        Assert.All(host.RecoveryCodes, code => Assert.DoesNotContain(code, text, StringComparison.Ordinal));
        Assert.DoesNotContain(LogEventLevel.Error, host.Factory.Log.Events.Select(logEvent => logEvent.Level));
    }

    [Fact]
    public async Task Every_error_of_the_admin_branding_endpoints_is_a_problem_document_with_a_trace_id()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        await host.Client.SendAsync(Put(cookie, Body("Stored")));

        var cases = new (string Name, HttpResponseMessage Response, HttpStatusCode Expected)[]
        {
            ("401 read", await host.Client.SendAsync(AdminApiHost.Get(AdminPath)), HttpStatusCode.Unauthorized),
            ("401 write", await host.Client.SendAsync(Send(HttpMethod.Put, AdminPath, null, Body("x"), "\"1\"")), HttpStatusCode.Unauthorized),
            ("403", await host.Client.SendAsync(Send(HttpMethod.Put, AdminPath, cookie, Body("x"), "\"1\"", signal: false)), HttpStatusCode.Forbidden),
            ("400", await host.Client.SendAsync(Put(cookie, Body("x"), "abc")), HttpStatusCode.BadRequest),
            ("409", await host.Client.SendAsync(Put(cookie, Body("x"), "\"0\"")), HttpStatusCode.Conflict),
            ("413", await host.Client.SendAsync(Put(cookie, Body(new string('a', 5000)), "\"1\"")), HttpStatusCode.RequestEntityTooLarge),
            ("422", await host.Client.SendAsync(Put(cookie, Body(publicTheme: "nope"), "\"1\"")), HttpStatusCode.UnprocessableEntity),
        };

        foreach (var (name, response, expected) in cases)
        {
            Assert.True(expected == response.StatusCode, $"{name} answered {(int)response.StatusCode}");
            Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
            var json = await AdminApiHost.JsonOf(response);
            Assert.False(string.IsNullOrWhiteSpace(json.GetProperty("traceId").GetString()), name);
            Assert.False(string.IsNullOrWhiteSpace(json.GetProperty("code").GetString()), name);
            Assert.Equal((int)expected, json.GetProperty("status").GetInt32());
        }
    }

    [Theory]
    [InlineData("""{"mediaId":"https://evil.example.test/logo.png"}""")]
    [InlineData("""{"mediaId":"/uploads/logo.svg"}""")]
    [InlineData("\"https://evil.example.test/logo.png\"")]
    public async Task A_web_address_or_a_file_path_in_place_of_an_image_id_is_refused_and_stores_nothing(string light)
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var response = await host.Client.SendAsync(Put(cookie, Body(sharedLightJson: light)));

        Assert.True((int)response.StatusCode is >= 400 and < 500, $"answered {(int)response.StatusCode}");
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM site_settings"));
        Assert.DoesNotContain("evil.example.test", host.Factory.Log.AllText, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_web_address_next_to_a_valid_id_is_ignored_and_the_site_only_gets_the_library_path_of_the_image()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var asset = await host.Db!.SaveAsync(MediaAsset.Create(Guid.CreateVersion7(), "logo.png", 1234, 640, 480, ContentDb.Start));
        var light = $$"""{"mediaId":"{{asset.Id}}","url":"https://evil.example.test/x.svg","path":"/evil.svg","contentType":"image/svg+xml"}""";

        var saved = await host.Client.SendAsync(Put(cookie, Body(sharedLightJson: light)));
        var read = await AdminApiHost.JsonOf(await host.Client.GetAsync($"{PublicPath}?lang=en"));

        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        var path = read.GetProperty("public").GetProperty("logo").GetProperty("light").GetProperty("path").GetString();
        Assert.Equal($"/api/public/media/{asset.Id}.webp", path);
        Assert.DoesNotContain("evil", read.GetRawText(), StringComparison.Ordinal);
        Assert.DoesNotContain("svg", read.GetRawText(), StringComparison.OrdinalIgnoreCase);
    }

    private static Task<HttpResponseMessage> Through(HttpClient client, string visitor)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, PublicPath);
        request.Headers.Add(ApiFactory.ConnectionAddressHeader, Proxy);
        request.Headers.Add("CF-Connecting-IP", visitor);
        return client.SendAsync(request);
    }
}
