using System.Net;
using System.Text.Json;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Branding.Api;

/// <summary>The branding endpoints in the real API on a real PostgreSQL (contracts C11 and C12; BR21 to BR25).</summary>
[Trait("Unit", "u11-site-branding")]
[Collection(PostgresCollection.Name)]
public sealed class BrandingApiTests(PostgresFixture postgres)
{
    private const string Proxy = "172.30.0.10";
    private const string AdminPath = "/api/admin/branding";
    private const string PublicPath = "/api/public/branding";

    private static HttpRequestMessage Send(HttpMethod method, string path, string cookie, string? json = null, string? ifMatch = null, bool signal = true, string? origin = AdminApiHost.AllowedOrigin)
    {
        var request = AdminApiHost.Post(path, json, signal, origin, cookie);
        request.Method = method;
        if (ifMatch is not null)
        {
            request.Headers.TryAddWithoutValidation("If-Match", ifMatch);
        }

        return request;
    }

    private static HttpRequestMessage Put(string cookie, string json, string? ifMatch = "\"0\"") => Send(HttpMethod.Put, AdminPath, cookie, json, ifMatch);

    private static async Task<JsonElement> JsonOf(HttpResponseMessage response) => await AdminApiHost.JsonOf(response);

    private static string Body(
        string? siteName = null,
        string? copyright = null,
        string mode = "besideName",
        string publicTheme = "workshop",
        string adminTheme = "workshop",
        Guid? sharedLight = null,
        Guid? sharedDark = null,
        Guid? adminLight = null,
        Guid? favicon = null)
    {
        static string Set(Guid? light, Guid? dark) =>
            $$"""{"light":{{Id(light)}},"dark":{{Id(dark)}}}""";

        static string Id(Guid? id) => id is { } value ? $$"""{"mediaId":"{{value}}"}""" : "null";

        return $$"""
            {"siteName":{{JsonSerializer.Serialize(siteName)}},"copyrightText":{{JsonSerializer.Serialize(copyright)}},"logoDisplayMode":"{{mode}}","publicTheme":"{{publicTheme}}","adminTheme":"{{adminTheme}}","sharedLogo":{{Set(sharedLight, sharedDark)}},"publicLogo":{{Set(null, null)}},"adminLogo":{{Set(adminLight, null)}},"favicon":{{Id(favicon)}}}
            """;
    }

    private async Task<(AdminApiHost Host, string Cookie)> StartAsync(Action<ApiFactory>? configure = null)
    {
        var host = await AdminApiHost.StartAsync(postgres, configure);
        return (host, await host.LoginAsync());
    }

    private static async Task<MediaAsset> AddImageAsync(AdminApiHost host, int width = 640, int height = 480) =>
        await host.Db!.SaveAsync(MediaAsset.Create(Guid.CreateVersion7(), "image.png", 1234, width, height, ContentDb.Start));

    [Fact]
    public async Task Without_a_session_the_admin_endpoints_answer_401_and_nothing_changes()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var read = await host.Client.SendAsync(AdminApiHost.Get(AdminPath));
        var write = await host.Client.SendAsync(Send(HttpMethod.Put, AdminPath, cookie: null!, Body(), "\"0\""));

        Assert.Equal(HttpStatusCode.Unauthorized, read.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, write.StatusCode);
        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM site_settings"));
    }

    [Fact]
    public async Task A_change_without_the_csrf_header_or_from_another_origin_is_403_and_stores_nothing()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        foreach (var (signal, origin) in new[] { (false, AdminApiHost.AllowedOrigin), (true, "https://evil.example.test"), (true, (string?)null) })
        {
            var response = await host.Client.SendAsync(Send(HttpMethod.Put, AdminPath, cookie, Body("x"), "\"0\"", signal, origin));
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }

        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM site_settings"));
    }

    [Fact]
    public async Task Before_the_first_save_the_admin_read_has_every_default_at_version_0()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var response = await host.Client.SendAsync(AdminApiHost.Get(AdminPath, cookie));
        var json = await JsonOf(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("no-store", response.Headers.CacheControl!.ToString());
        Assert.Equal(0, json.GetProperty("version").GetInt32());
        Assert.Equal("workshop", json.GetProperty("publicTheme").GetString());
        Assert.Equal("workshop", json.GetProperty("adminTheme").GetString());
        Assert.Equal("besideName", json.GetProperty("logoDisplayMode").GetString());
        Assert.Equal(JsonValueKind.Null, json.GetProperty("sharedLogo").GetProperty("light").ValueKind);
        Assert.Equal(JsonValueKind.Null, json.GetProperty("favicon").ValueKind);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("abc")]
    [InlineData("-1")]
    [InlineData("1.5")]
    [InlineData("")]
    public async Task A_missing_or_bad_if_match_is_400_and_stores_nothing(string? ifMatch)
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var response = await host.Client.SendAsync(Put(cookie, Body("x"), ifMatch));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("validation_failed", (await JsonOf(response)).GetProperty("code").GetString());
        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM site_settings"));
    }

    [Fact]
    public async Task The_first_save_with_if_match_0_makes_version_1_and_later_saves_raise_it_by_one()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var logo = await AddImageAsync(host);
        var favicon = await AddImageAsync(host, 256, 256);

        var first = await host.Client.SendAsync(Put(cookie, Body("  My Name ", "© {year} {name}", sharedLight: logo.Id, favicon: favicon.Id)));
        var firstJson = await JsonOf(first);
        var second = await host.Client.SendAsync(Put(cookie, Body("Other", sharedLight: logo.Id), "\"1\""));
        var read = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get(AdminPath, cookie)));

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(1, firstJson.GetProperty("version").GetInt32());
        Assert.Equal("My Name", firstJson.GetProperty("siteName").GetString());
        Assert.Equal(logo.Id, firstJson.GetProperty("sharedLogo").GetProperty("light").GetProperty("mediaId").GetGuid());
        Assert.Equal($"/api/public/media/{logo.Id}.webp", firstJson.GetProperty("sharedLogo").GetProperty("light").GetProperty("path").GetString());
        Assert.Equal(640, firstJson.GetProperty("sharedLogo").GetProperty("light").GetProperty("width").GetInt32());
        Assert.Equal(favicon.Id, firstJson.GetProperty("favicon").GetProperty("mediaId").GetGuid());
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        Assert.Equal(2, (await JsonOf(second)).GetProperty("version").GetInt32());
        Assert.Equal(2, read.GetProperty("version").GetInt32());
        Assert.Equal("Other", read.GetProperty("siteName").GetString());
        Assert.Equal(JsonValueKind.Null, read.GetProperty("favicon").ValueKind);
        Assert.Equal(1L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM site_settings"));
    }

    [Fact]
    public async Task A_stale_version_is_409_with_the_stored_settings_in_current_and_a_wrong_first_version_too()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var wrongFirst = await host.Client.SendAsync(Put(cookie, Body("x"), "\"3\""));
        await host.Client.SendAsync(Put(cookie, Body("Stored")));

        var stale = await host.Client.SendAsync(Put(cookie, Body("Mine"), "\"0\""));
        var staleJson = await JsonOf(stale);

        Assert.Equal(HttpStatusCode.Conflict, wrongFirst.StatusCode);
        Assert.Equal(0, (await JsonOf(wrongFirst)).GetProperty("current").GetProperty("version").GetInt32());
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        Assert.Equal("version_conflict", staleJson.GetProperty("code").GetString());
        Assert.Equal(1, staleJson.GetProperty("current").GetProperty("version").GetInt32());
        Assert.Equal("Stored", staleJson.GetProperty("current").GetProperty("siteName").GetString());
    }

    [Fact]
    public async Task The_version_is_checked_before_the_fields()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        await host.Client.SendAsync(Put(cookie, Body("Stored")));

        var response = await host.Client.SendAsync(Put(cookie, Body(publicTheme: "nope"), "\"9\""));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Every_wrong_field_is_422_with_its_code_and_nothing_is_stored()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var small = await AddImageAsync(host, 100, 100);
        var body = Body(
            siteName: new string('a', 121),
            copyright: "© {year} {nope}",
            mode: "wide",
            publicTheme: "red",
            adminTheme: "blue",
            sharedDark: small.Id,
            adminLight: Guid.NewGuid(),
            favicon: small.Id);

        var response = await host.Client.SendAsync(Put(cookie, body));
        var json = await JsonOf(response);

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal("validation_failed", json.GetProperty("code").GetString());
        var errors = json.GetProperty("errors").EnumerateArray().Select(error => $"{error.GetProperty("field").GetString()}:{error.GetProperty("code").GetString()}").ToArray();
        Assert.Equal(
            [
                "publicTheme:invalid_theme",
                "adminTheme:invalid_theme",
                "logoDisplayMode:invalid_display_mode",
                "adminLogo.light:media_not_found",
                "sharedLogo.dark:logo_light_required",
                "favicon:favicon_too_small",
                "siteName:too_long",
                "copyrightText:unknown_placeholder",
            ],
            errors);
        var placeholder = json.GetProperty("errors").EnumerateArray().Single(error => error.GetProperty("code").GetString() == "unknown_placeholder");
        Assert.Equal("{nope}", placeholder.GetProperty("detail").GetString());
        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM site_settings"));
    }

    [Theory]
    [InlineData(256, 512, "favicon_not_square")]
    [InlineData(255, 255, "favicon_too_small")]
    public async Task A_favicon_that_is_not_square_or_is_too_small_is_refused(int width, int height, string code)
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var image = await AddImageAsync(host, width, height);

        var response = await host.Client.SendAsync(Put(cookie, Body(favicon: image.Id)));

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal(code, (await JsonOf(response)).GetProperty("errors")[0].GetProperty("code").GetString());
    }

    [Fact]
    public async Task A_control_character_in_a_text_is_refused()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var response = await host.Client.SendAsync(Put(cookie, Body("two\nlines", "a\tb")));

        var codes = (await JsonOf(response)).GetProperty("errors").EnumerateArray().Select(error => error.GetProperty("code").GetString()!).ToArray();
        Assert.Equal(["invalid_characters", "invalid_characters"], codes);
    }

    [Fact]
    public async Task A_body_over_the_default_limit_is_413_and_an_empty_object_is_a_422_not_a_server_error()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var huge = await host.Client.SendAsync(Put(cookie, Body(new string('a', 5000))));
        var empty = await host.Client.SendAsync(Put(cookie, "{}"));

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, huge.StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, empty.StatusCode);
        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM site_settings"));
    }

    [Fact]
    public async Task The_save_writes_the_usage_rows_and_the_library_then_refuses_to_delete_the_image()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var logo = await AddImageAsync(host);

        await host.Client.SendAsync(Put(cookie, Body(sharedLight: logo.Id)));

        Assert.Equal(
            1L,
            await postgres.ScalarAsync<long>(host.Db!.Database.Name, $"SELECT count(*) FROM media_usages WHERE media_id = '{logo.Id}' AND used_by_kind = 'sitesettings' AND role = 'logo'"));
        var delete = await host.Client.SendAsync(Send(HttpMethod.Delete, $"/api/admin/media/{logo.Id}", cookie));
        Assert.Equal(HttpStatusCode.Conflict, delete.StatusCode);
    }

    [Fact]
    public async Task The_public_read_without_a_record_is_the_look_before_u11_with_the_profile_name_and_cache_for_60_seconds()
    {
        var (host, _) = await StartAsync();
        await using var _ = host;
        await host.Db!.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));

        var response = await host.Client.GetAsync($"{PublicPath}?lang=vi");
        var json = await JsonOf(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("public, max-age=60", response.Headers.CacheControl!.ToString());
        Assert.Matches("^\"[0-9a-f]{64}\"$", response.Headers.ETag!.ToString());
        Assert.Equal("Nguyễn Văn A", json.GetProperty("siteName").GetString());
        Assert.Equal(JsonValueKind.Null, json.GetProperty("copyrightText").ValueKind);
        Assert.Equal("besideName", json.GetProperty("logoDisplayMode").GetString());
        Assert.Equal(JsonValueKind.Null, json.GetProperty("favicon").ValueKind);
        Assert.Equal("workshop", json.GetProperty("public").GetProperty("theme").GetString());
        Assert.Equal(JsonValueKind.Null, json.GetProperty("admin").GetProperty("logo").ValueKind);
    }

    [Theory]
    [InlineData("en", "Nguyen Van A")]
    [InlineData("vi", "Nguyễn Văn A")]
    [InlineData("fr", "Nguyen Van A")]
    [InlineData("", "Nguyen Van A")]
    public async Task A_lang_that_is_not_vi_or_en_is_en_and_never_an_error(string lang, string expected)
    {
        var (host, _) = await StartAsync();
        await using var _ = host;
        await host.Db!.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));

        var response = await host.Client.GetAsync($"{PublicPath}?lang={lang}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(expected, (await JsonOf(response)).GetProperty("siteName").GetString());
    }

    [Fact]
    public async Task After_a_save_the_public_read_shows_the_logo_of_each_site_and_has_only_the_known_fields()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var shared = await AddImageAsync(host);
        var sharedDark = await AddImageAsync(host, 300, 100);
        var own = await AddImageAsync(host, 120, 40);
        var favicon = await AddImageAsync(host, 512, 512);
        await host.Client.SendAsync(Put(cookie, Body("Saved", "© {year} {name}", "replacesName", "blueprint", "verdigris", shared.Id, sharedDark.Id, own.Id, favicon.Id)));

        var json = await JsonOf(await host.Client.GetAsync($"{PublicPath}?lang=en"));

        Assert.Equal(["admin", "closingText", "closingTitle", "copyrightText", "favicon", "logoDisplayMode", "public", "siteName"], Names(json));
        Assert.Equal("Saved", json.GetProperty("siteName").GetString());
        Assert.Equal("© {year} {name}", json.GetProperty("copyrightText").GetString());
        Assert.Equal("replacesName", json.GetProperty("logoDisplayMode").GetString());
        Assert.Equal(["alt", "height", "path", "width"], Names(json.GetProperty("favicon")));
        Assert.Equal(512, json.GetProperty("favicon").GetProperty("width").GetInt32());
        var site = json.GetProperty("public");
        Assert.Equal(["logo", "theme"], Names(site));
        Assert.Equal("blueprint", site.GetProperty("theme").GetString());
        Assert.Equal(["dark", "light"], Names(site.GetProperty("logo")));
        Assert.Equal($"/api/public/media/{shared.Id}.webp", site.GetProperty("logo").GetProperty("light").GetProperty("path").GetString());
        Assert.Equal($"/api/public/media/{sharedDark.Id}.webp", site.GetProperty("logo").GetProperty("dark").GetProperty("path").GetString());
        var admin = json.GetProperty("admin");
        Assert.Equal("verdigris", admin.GetProperty("theme").GetString());
        Assert.Equal($"/api/public/media/{own.Id}.webp", admin.GetProperty("logo").GetProperty("light").GetProperty("path").GetString());
        Assert.Equal(JsonValueKind.Null, admin.GetProperty("logo").GetProperty("dark").ValueKind);
    }

    [Fact]
    public async Task The_public_read_answers_304_for_the_same_etag_and_a_save_changes_the_etag()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var before = await host.Client.GetAsync(PublicPath);
        var request = new HttpRequestMessage(HttpMethod.Get, PublicPath);
        request.Headers.TryAddWithoutValidation("If-None-Match", before.Headers.ETag!.ToString());

        var revalidated = await host.Client.SendAsync(request);
        await host.Client.SendAsync(Put(cookie, Body("Changed")));
        var after = await host.Client.GetAsync(PublicPath);

        Assert.Equal(HttpStatusCode.NotModified, revalidated.StatusCode);
        Assert.NotEqual(before.Headers.ETag!.ToString(), after.Headers.ETag!.ToString());
    }

    [Fact]
    public async Task The_public_read_draws_from_the_counter_of_the_other_public_reads_through_the_proxy()
    {
        var (host, _) = await StartAsync(factory => factory.Settings["RateLimiting:Policies:public-read:PermitLimit"] = "2");
        await using var _ = host;

        Assert.Equal(HttpStatusCode.OK, (await Through(host.Client, PublicPath, "203.0.113.1")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Through(host.Client, "/api/public/profile", "203.0.113.1")).StatusCode);
        var rejected = await Through(host.Client, PublicPath, "203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
        Assert.Equal("no-store", rejected.Headers.CacheControl!.ToString());
        Assert.Equal(HttpStatusCode.OK, (await Through(host.Client, PublicPath, "203.0.113.2")).StatusCode);
    }

    [Fact]
    public async Task The_public_read_needs_no_session_and_works_with_the_login_off()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using var factory = new ApiFactory { Clock = db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;

        var response = await factory.CreateClient().GetAsync(PublicPath);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Portfolio", (await JsonOf(response)).GetProperty("siteName").GetString());
    }

    [Fact]
    public async Task The_log_never_holds_the_site_name_the_copyright_text_the_password_or_the_session()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        await host.Client.SendAsync(Put(cookie, Body("Very Secret Site Name", "Secret copyright {year}")));
        await host.Client.SendAsync(Put(cookie, Body("Stale Secret Name"), "\"0\""));
        await host.Client.SendAsync(Put(cookie, Body("Invalid Secret Name", publicTheme: "nope"), "\"1\""));
        await host.Client.GetAsync($"{PublicPath}?lang=en");

        var text = host.Factory.Log.AllText;
        Assert.DoesNotContain("Secret", text, StringComparison.Ordinal);
        Assert.DoesNotContain(AdminApiHost.Password, text, StringComparison.Ordinal);
        Assert.DoesNotContain(cookie, text, StringComparison.Ordinal);
    }

    private static string[] Names(JsonElement element) =>
        element.EnumerateObject().Select(property => property.Name).Order(StringComparer.Ordinal).ToArray();

    private static Task<HttpResponseMessage> Through(HttpClient client, string path, string visitor)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Add(ApiFactory.ConnectionAddressHeader, Proxy);
        request.Headers.Add("CF-Connecting-IP", visitor);
        return client.SendAsync(request);
    }
}
