using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Cv;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;
using Serilog.Events;

namespace Portfolio.IntegrationTests.PublicSite;

/// <summary>U12: the CV layout of the admin (draft, preview, publish, restore) and what the public PDF follows.</summary>
[Trait("Unit", "u12-cv-studio")]
[Collection(PostgresCollection.Name)]
public sealed class CvLayoutApiTests(PostgresFixture postgres)
{
    private const string Path = "/api/admin/cv-layout/en";

    private sealed record Started(AdminApiHost Host, string Cookie, Project Both, Project ViOnly) : IAsyncDisposable
    {
        public ValueTask DisposeAsync() => Host.DisposeAsync();

        public async Task<(HttpStatusCode Status, JsonElement Json)> SendAsync(
            HttpMethod method, string path, string? json = null, string? ifMatch = null, bool signal = true)
        {
            var request = AdminApiHost.Post(path, json, signal, AdminApiHost.AllowedOrigin, Cookie);
            request.Method = method;
            if (ifMatch is not null)
            {
                request.Headers.TryAddWithoutValidation("If-Match", ifMatch);
            }

            var response = await Host.Client.SendAsync(request);
            var text = await response.Content.ReadAsStringAsync();
            return (response.StatusCode, text.Length == 0 ? default : JsonDocument.Parse(text).RootElement.Clone());
        }

        public async Task<byte[]> PublicPdfAsync() => await Host.Client.GetByteArrayAsync("/api/public/cv.pdf?lang=en");
    }

    private async Task<Started> StartAsync(Action<ApiFactory>? configure = null)
    {
        var host = await AdminApiHost.StartAsync(postgres, configure);
        static Project Make(string slug) => Project.Create(new ProjectDraft(slug, PublicationState.Published(ContentDb.Start.AddDays(-1)))
        {
            Title = ContentDb.Both("Tiêu đề " + slug, "Title " + slug),
            Body = ContentDb.Both("- Một", "- One"),
        });
        var both = Make("both");
        var viOnly = Make("vi-only");
        viOnly.Unpublish([ContentLanguage.En]);
        await host.Db!.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = ContentDb.Both("Tóm tắt", "Summary"),
            }),
            Experience.Create(ContentDb.ExperienceDraft()),
            both,
            viOnly);
        return new Started(host, await host.LoginAsync(), both, viOnly);
    }

    private static string Layout(string heading = "#424242", string template = "classic", params Guid[] ids) =>
        $$"""
        {"schemaVersion":1,"template":"{{template}}",
         "colors":{"heading":"{{heading}}","body":"#000000","secondary":"#616161","link":"#1976D2","divider":"#BDBDBD"},
         "sections":[{"id":"summary","visible":true},{"id":"experience","visible":true},{"id":"education","visible":true},{"id":"projects","visible":true},{"id":"skills","visible":true}],
         "projectMode":"{{(ids.Length == 0 ? "auto" : "manual")}}","projectIds":{{JsonSerializer.Serialize(ids)}},"includeFreelance":false}
        """;

    private static string Field(JsonElement problem) => problem.GetProperty("errors")[0].GetProperty("field").GetString()!;

    [Fact]
    public async Task Without_a_session_401_and_without_the_csrf_header_403()
    {
        await using var started = await StartAsync();

        var anonymous = await started.Host.Client.GetAsync(Path);
        var (unsigned, _) = await started.SendAsync(HttpMethod.Put, Path, Layout(), "0", signal: false);

        var foreign = AdminApiHost.Post(Path + "/publish", """{"publishedVersion":0}""", true, "https://evil.example.test", started.Cookie);
        foreign.Headers.TryAddWithoutValidation("If-Match", "1");
        var refused = await started.Host.Client.SendAsync(foreign);

        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, unsigned);
        Assert.Equal(HttpStatusCode.Forbidden, refused.StatusCode);
    }

    [Fact]
    public async Task Before_the_first_save_the_read_gives_the_default_at_version_0_and_the_projects_of_the_language()
    {
        await using var started = await StartAsync();

        var (status, json) = await started.SendAsync(HttpMethod.Get, Path);

        Assert.Equal(HttpStatusCode.OK, status);
        Assert.Equal(0, json.GetProperty("version").GetInt32());
        Assert.Equal(0, json.GetProperty("publishedVersion").GetInt32());
        Assert.Equal(JsonValueKind.Null, json.GetProperty("published").ValueKind);
        Assert.False(json.GetProperty("canRestore").GetBoolean());
        Assert.Equal("classic", json.GetProperty("draft").GetProperty("template").GetString());
        Assert.Equal("summary", json.GetProperty("draft").GetProperty("sections")[0].GetProperty("id").GetString());
        Assert.Equal(2, json.GetProperty("presets").GetArrayLength());
        Assert.Equal(["both"], json.GetProperty("projects").EnumerateArray().Select(item => item.GetProperty("slug").GetString()));
    }

    [Fact]
    public async Task A_draft_is_saved_under_a_version_and_an_old_one_is_409_with_the_stored_state()
    {
        await using var started = await StartAsync();

        var (first, saved) = await started.SendAsync(HttpMethod.Put, Path, Layout("#000000"), "0");
        var (again, conflict) = await started.SendAsync(HttpMethod.Put, Path, Layout("#111111"), "0");
        var (second, updated) = await started.SendAsync(HttpMethod.Put, Path, Layout("#222222"), "1");

        Assert.Equal(HttpStatusCode.OK, first);
        Assert.Equal(1, saved.GetProperty("version").GetInt32());
        Assert.Equal(HttpStatusCode.Conflict, again);
        Assert.Equal("version_conflict", conflict.GetProperty("code").GetString());
        Assert.Equal("#000000", conflict.GetProperty("current").GetProperty("draft").GetProperty("colors").GetProperty("heading").GetString());
        Assert.Equal(HttpStatusCode.OK, second);
        Assert.Equal(2, updated.GetProperty("version").GetInt32());
    }

    [Fact]
    public async Task A_wrong_setting_or_a_project_that_is_not_public_in_the_language_is_422_and_stores_nothing()
    {
        await using var started = await StartAsync();

        var (faint, colour) = await started.SendAsync(HttpMethod.Put, Path, Layout("#EEEEEE"), "0");
        var (hidden, project) = await started.SendAsync(HttpMethod.Put, Path, Layout(ids: [started.ViOnly.Id]), "0");
        var (language, unknown) = await started.SendAsync(HttpMethod.Get, "/api/admin/cv-layout/fr");

        Assert.Equal(HttpStatusCode.UnprocessableEntity, faint);
        Assert.Equal("colors.heading", Field(colour));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, hidden);
        Assert.Equal("projectIds", Field(project));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, language);
        Assert.Equal("lang", Field(unknown));
        Assert.Equal(0L, await postgres.ScalarAsync<long>(started.Host.Db!.Database.Name, "SELECT count(*) FROM cv_layouts"));
    }

    [Fact]
    public async Task The_public_pdf_follows_only_what_is_published_and_restore_brings_the_one_before_back()
    {
        await using var started = await StartAsync();
        var classic = await started.PublicPdfAsync();

        await started.SendAsync(HttpMethod.Put, Path, Layout(template: "professional"), "0");
        var afterDraft = await started.PublicPdfAsync();
        var (published, state) = await started.SendAsync(HttpMethod.Post, Path + "/publish", """{"publishedVersion":0}""", "1");
        var afterPublish = await started.PublicPdfAsync();
        var (stale, _) = await started.SendAsync(HttpMethod.Post, Path + "/restore", """{"publishedVersion":0}""");
        var (restored, before) = await started.SendAsync(HttpMethod.Post, Path + "/restore", """{"publishedVersion":1}""");
        var afterRestore = await started.PublicPdfAsync();

        // The PDF is kept by the fingerprint of its data, so the same layout gives the very same bytes.
        Assert.Equal(classic, afterDraft);
        Assert.Equal(HttpStatusCode.OK, published);
        Assert.Equal(1, state.GetProperty("publishedVersion").GetInt32());
        Assert.True(state.GetProperty("canRestore").GetBoolean());
        Assert.NotEqual(classic, afterPublish);
        Assert.Equal(HttpStatusCode.Conflict, stale);
        Assert.Equal(HttpStatusCode.OK, restored);
        Assert.Equal("classic", before.GetProperty("published").GetProperty("template").GetString());
        Assert.Equal(2, before.GetProperty("publishedVersion").GetInt32());
        Assert.NotEqual(afterPublish, afterRestore);
    }

    [Fact]
    public async Task Publish_needs_both_versions_and_restore_needs_something_published()
    {
        await using var started = await StartAsync();

        var (nothing, _) = await started.SendAsync(HttpMethod.Post, Path + "/restore", """{"publishedVersion":0}""");
        await started.SendAsync(HttpMethod.Put, Path, Layout(), "0");
        var (oldDraft, _) = await started.SendAsync(HttpMethod.Post, Path + "/publish", """{"publishedVersion":0}""", "2");
        var (oldPublication, _) = await started.SendAsync(HttpMethod.Post, Path + "/publish", """{"publishedVersion":3}""", "1");

        Assert.Equal(HttpStatusCode.UnprocessableEntity, nothing);
        Assert.Equal(HttpStatusCode.Conflict, oldDraft);
        Assert.Equal(HttpStatusCode.Conflict, oldPublication);
    }

    [Fact]
    public async Task A_preview_gives_the_pdf_of_unsaved_settings_and_changes_nothing()
    {
        await using var started = await StartAsync();

        var classic = await started.PublicPdfAsync();
        var downloads = Downloads(started);

        var (status, json) = await started.SendAsync(HttpMethod.Post, Path + "/preview", Layout(template: "professional"));

        Assert.Equal(downloads, Downloads(started));
        Assert.Equal(classic, await started.PublicPdfAsync());

        Assert.Equal(HttpStatusCode.OK, status);
        Assert.Equal("%PDF", Encoding.ASCII.GetString(json.GetProperty("pdf").GetBytesFromBase64(), 0, 4));
        Assert.Equal(1, json.GetProperty("pageCount").GetInt32());
        Assert.Equal(64, json.GetProperty("fingerprint").GetString()!.Length);
        Assert.Equal(0L, await postgres.ScalarAsync<long>(started.Host.Db!.Database.Name, "SELECT count(*) FROM cv_layouts"));
    }

    private static int Downloads(Started started) =>
        started.Host.Factory.Log.Events.Count(item => item.MessageTemplate.Text.Contains("CV download", StringComparison.OrdinalIgnoreCase));

    private sealed class HeldRenderer(ManualResetEventSlim entered, ManualResetEventSlim release) : ICvPdfRenderer
    {
        public byte[] Render(CvData data)
        {
            entered.Set();
            release.Wait(TimeSpan.FromSeconds(30));
            return Encoding.ASCII.GetBytes("%PDF held");
        }
    }

    [Fact]
    public async Task A_preview_does_not_wait_for_a_busy_renderer()
    {
        using var entered = new ManualResetEventSlim();
        using var release = new ManualResetEventSlim();
        await using var started = await StartAsync(factory =>
            factory.ReplaceServices = services => services.AddSingleton<ICvPdfRenderer>(new HeldRenderer(entered, release)));

        var first = started.SendAsync(HttpMethod.Post, Path + "/preview", Layout());
        Assert.True(entered.Wait(TimeSpan.FromSeconds(20)));
        var (busy, problem) = await started.SendAsync(HttpMethod.Post, Path + "/preview", Layout());
        release.Set();

        Assert.Equal(HttpStatusCode.ServiceUnavailable, busy);
        Assert.Equal("cv_renderer_busy", problem.GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.OK, (await first).Status);
    }

    [Fact]
    public async Task Previews_have_a_limit_of_their_own()
    {
        await using var started = await StartAsync(factory => factory.Settings["RateLimiting:Policies:admin-cv-preview:PermitLimit"] = "1");

        var (first, _) = await started.SendAsync(HttpMethod.Post, Path + "/preview", Layout());
        var (second, _) = await started.SendAsync(HttpMethod.Post, Path + "/preview", Layout());

        Assert.Equal(HttpStatusCode.OK, first);
        Assert.Equal(HttpStatusCode.TooManyRequests, second);
    }

    [Fact]
    public async Task Two_first_saves_at_the_same_time_give_one_200_and_one_409()
    {
        await using var started = await StartAsync();

        for (var round = 0; round < 5; round++)
        {
            await postgres.ScalarAsync<long>(
                started.Host.Db!.Database.Name,
                "WITH gone AS (DELETE FROM cv_layouts RETURNING 1) SELECT count(*) FROM gone");

            var answers = await Task.WhenAll(
                started.SendAsync(HttpMethod.Put, Path, Layout("#000000"), "0"),
                started.SendAsync(HttpMethod.Put, Path, Layout("#111111"), "0"));

            Assert.Equal([HttpStatusCode.OK, HttpStatusCode.Conflict], answers.Select(item => item.Status).Order());
            Assert.Equal(1, answers.Single(item => item.Status == HttpStatusCode.Conflict).Json.GetProperty("current").GetProperty("version").GetInt32());
        }
    }

    [Fact]
    public async Task The_log_of_a_save_publish_and_restore_holds_no_text_setting_or_cookie()
    {
        await using var started = await StartAsync();

        await started.SendAsync(HttpMethod.Put, Path, Layout("#123456"), "0");
        await started.SendAsync(HttpMethod.Post, Path + "/publish", """{"publishedVersion":0}""", "1");
        await started.SendAsync(HttpMethod.Post, Path + "/restore", """{"publishedVersion":1}""");

        var events = started.Host.Factory.Log.Events;
        var log = string.Join('\n', events.Select(item => item.RenderMessage() + " " + string.Join(' ', item.Properties.Select(p => p.Value.ToString()))));
        Assert.Equal(3, events.Count(item => item.MessageTemplate.Text.StartsWith("CV layout ", StringComparison.Ordinal)));
        foreach (var secret in new[] { "Tóm tắt", "Nguyen Van A", "#123456", started.Cookie.Split('=', 2)[1] })
        {
            Assert.DoesNotContain(secret, log, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task A_stored_layout_the_rules_refuse_is_not_drawn_and_is_warned_about()
    {
        await using var started = await StartAsync();
        var classic = await started.PublicPdfAsync();
        var (_, state) = await started.SendAsync(HttpMethod.Put, Path, Layout("#000000"), "0");
        Assert.Equal(1, state.GetProperty("version").GetInt32());
        await postgres.ScalarAsync<long>(
            started.Host.Db!.Database.Name,
            """WITH changed AS (UPDATE cv_layouts SET published = jsonb_set(draft, '{schemaVersion}', '2'), published_version = 1 RETURNING 1) SELECT count(*) FROM changed""");

        Assert.Equal(classic, await started.PublicPdfAsync());
        Assert.Contains(started.Host.Factory.Log.Events, item => item.Level == LogEventLevel.Warning && item.MessageTemplate.Text.Contains("CV layout", StringComparison.Ordinal));
    }

    [Fact]
    public async Task A_stored_layout_that_cannot_be_read_can_be_seen_and_saved_over_by_the_owner()
    {
        await using var started = await StartAsync();
        await postgres.ScalarAsync<long>(
            started.Host.Db!.Database.Name,
            """
            WITH added AS (
                INSERT INTO cv_layouts (language, draft, version, published, published_version, created_at, updated_at)
                VALUES ('en', '{"template":"unknown"}', 1, '{"template":"unknown"}', 1, now(), now()) RETURNING 1)
            SELECT count(*) FROM added
            """);

        var (read, state) = await started.SendAsync(HttpMethod.Get, Path);
        var (saved, after) = await started.SendAsync(HttpMethod.Put, Path, Layout("#000000"), "1");

        Assert.Equal(HttpStatusCode.OK, read);
        Assert.Equal("classic", state.GetProperty("draft").GetProperty("template").GetString());
        Assert.Equal("classic", state.GetProperty("published").GetProperty("template").GetString());
        Assert.Equal(HttpStatusCode.OK, saved);
        Assert.Equal(2, after.GetProperty("version").GetInt32());
    }

    [Fact]
    public async Task A_stored_layout_that_cannot_be_read_leaves_the_public_pdf_on_the_default()
    {
        await using var started = await StartAsync();
        var classic = await started.PublicPdfAsync();
        await postgres.ScalarAsync<long>(
            started.Host.Db!.Database.Name,
            """
            WITH added AS (
                INSERT INTO cv_layouts (language, draft, version, published, published_version, created_at, updated_at)
                VALUES ('en', '{}', 1, '{"template":"unknown"}', 1, now(), now()) RETURNING 1)
            SELECT count(*) FROM added
            """);

        Assert.Equal(classic, await started.PublicPdfAsync());
    }
}
