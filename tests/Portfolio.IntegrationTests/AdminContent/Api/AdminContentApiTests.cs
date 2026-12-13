using System.Net;
using System.Text.Json;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.AdminContent.Api;

/// <summary>The write endpoints of the content in the real API on a real PostgreSQL (contract C5, C5v, C1u).</summary>
[Trait("Unit", "u6-admin-content")]
[Collection(PostgresCollection.Name)]
public sealed class AdminContentApiTests(PostgresFixture postgres)
{
    private static HttpRequestMessage Send(HttpMethod method, string path, string cookie, string? json = null, int? version = null, bool signal = true, string? origin = AdminApiHost.AllowedOrigin)
    {
        var request = AdminApiHost.Post(path, json, signal, origin, cookie);
        request.Method = method;
        if (version is { } v)
        {
            request.Headers.Add("If-Match", $"\"{v}\"");
        }

        return request;
    }

    private static async Task<JsonElement> JsonOf(HttpResponseMessage response) => await AdminApiHost.JsonOf(response);

    private static string ProjectJson(string slug = "api-project", string bodyEn = "Body", string? extra = null) =>
        $$"""{"slug":"{{slug}}","title":{"vi":"Tiêu đề","en":"Title"},"summary":{"vi":"Tóm tắt","en":"Summary"},"body":{"vi":"Nội dung","en":{{JsonSerializer.Serialize(bodyEn)}}}{{extra}}}""";

    private async Task<(AdminApiHost Host, string Cookie)> StartAsync(Action<ApiFactory>? configure = null)
    {
        var host = await AdminApiHost.StartAsync(postgres, configure);
        return (host, await host.LoginAsync());
    }

    private static async Task<JsonElement> CreateProjectAsync(AdminApiHost host, string cookie, string slug = "api-project")
    {
        var response = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson(slug)));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.StartsWith("/api/admin/projects/", response.Headers.Location!.OriginalString, StringComparison.Ordinal);
        return await JsonOf(response);
    }

    [Fact]
    public async Task Without_a_session_every_content_endpoint_answers_401_and_nothing_changes()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var id = Guid.CreateVersion7();
        string[] paths =
        [
            "/api/admin/projects", $"/api/admin/projects/{id}", $"/api/admin/projects/{id}/publish", $"/api/admin/pages", $"/api/admin/pages/{id}",
            "/api/admin/profile", "/api/admin/experiences", "/api/admin/experiences/order", "/api/admin/skills", $"/api/admin/skills/{id}", "/api/admin/content/preview",
        ];

        foreach (var path in paths)
        {
            foreach (var method in new[] { HttpMethod.Get, HttpMethod.Post, HttpMethod.Put, HttpMethod.Delete })
            {
                var request = AdminApiHost.Post(path, "{}", cookie: null);
                request.Method = method;
                var response = await host.Client.SendAsync(request);
                Assert.True(
                    response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.MethodNotAllowed or HttpStatusCode.NotFound,
                    $"{method} {path} gave {(int)response.StatusCode}");
                Assert.NotEqual(HttpStatusCode.OK, response.StatusCode);
            }
        }

        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM projects"));
    }

    [Fact]
    public async Task A_change_without_the_csrf_header_or_from_another_origin_is_403()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        foreach (var (signal, origin) in new[] { (false, AdminApiHost.AllowedOrigin), (true, "https://evil.example.test"), (true, (string?)null) })
        {
            var response = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson(), signal: signal, origin: origin));
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }

        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM projects"));
    }

    [Fact]
    public async Task A_project_goes_through_create_read_update_publish_trash_restore_and_erase_with_versions()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var created = await CreateProjectAsync(host, cookie);
        var id = created.GetProperty("id").GetGuid();
        Assert.Equal(1, created.GetProperty("version").GetInt32());

        var updated = await host.Client.SendAsync(Send(HttpMethod.Put, $"/api/admin/projects/{id}", cookie, ProjectJson(bodyEn: "Changed"), 1));
        var published = await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/projects/{id}/publish", cookie, """{"languages":["vi"]}""", 2));
        var publishedJson = await JsonOf(published);
        var trashed = await host.Client.SendAsync(Send(HttpMethod.Delete, $"/api/admin/projects/{id}", cookie, version: 3));
        var inTrash = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get("/api/admin/projects?state=trash", cookie)));
        var restored = await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/projects/{id}/restore", cookie, version: 4));
        await host.Client.SendAsync(Send(HttpMethod.Delete, $"/api/admin/projects/{id}", cookie, version: 5));
        var erased = await host.Client.SendAsync(Send(HttpMethod.Delete, $"/api/admin/projects/{id}/permanent", cookie, version: 6));
        var gone = await host.Client.SendAsync(AdminApiHost.Get($"/api/admin/projects/{id}", cookie));

        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        Assert.Equal(2, (await JsonOf(updated)).GetProperty("version").GetInt32());
        Assert.Equal(HttpStatusCode.OK, published.StatusCode);
        Assert.Equal("published", publishedJson.GetProperty("item").GetProperty("publication").GetProperty("vi").GetString());
        Assert.Equal("missing_translation:en", publishedJson.GetProperty("warnings")[0].GetString());
        Assert.Equal(HttpStatusCode.NoContent, trashed.StatusCode);
        Assert.Equal(1, inTrash.GetProperty("total").GetInt32());
        Assert.Equal(HttpStatusCode.OK, restored.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, erased.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, gone.StatusCode);
    }

    [Fact]
    public async Task A_write_without_or_with_a_bad_if_match_is_400_and_a_stale_one_is_409_with_the_stored_item()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var id = (await CreateProjectAsync(host, cookie)).GetProperty("id").GetGuid();

        var missing = await host.Client.SendAsync(Send(HttpMethod.Put, $"/api/admin/projects/{id}", cookie, ProjectJson()));
        var bad = AdminApiHost.Post($"/api/admin/projects/{id}", ProjectJson(), cookie: cookie);
        bad.Method = HttpMethod.Put;
        bad.Headers.Add("If-Match", "\"abc\"");
        var badResponse = await host.Client.SendAsync(bad);
        await host.Client.SendAsync(Send(HttpMethod.Put, $"/api/admin/projects/{id}", cookie, ProjectJson(bodyEn: "Newer"), 1));
        var stale = await host.Client.SendAsync(Send(HttpMethod.Put, $"/api/admin/projects/{id}", cookie, ProjectJson(bodyEn: "Lost"), 1));
        var staleJson = await JsonOf(stale);

        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
        Assert.Equal("validation_failed", (await JsonOf(missing)).GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, badResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        Assert.Equal("version_conflict", staleJson.GetProperty("code").GetString());
        Assert.Equal("Newer", staleJson.GetProperty("current").GetProperty("body").GetProperty("en").GetString());
        Assert.Equal(2, staleJson.GetProperty("current").GetProperty("version").GetInt32());
    }

    [Fact]
    public async Task A_taken_slug_is_409_with_who_holds_it_and_the_trash_state_is_its_own_code()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var id = (await CreateProjectAsync(host, cookie, "same")).GetProperty("id").GetGuid();
        await host.Client.SendAsync(Send(HttpMethod.Delete, $"/api/admin/projects/{id}", cookie, version: 1));

        var taken = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson("same")));
        var takenJson = await JsonOf(taken);
        var editTrashed = await host.Client.SendAsync(Send(HttpMethod.Put, $"/api/admin/projects/{id}", cookie, ProjectJson("same"), 2));
        var restoreActive = await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/projects/{id}/restore", cookie, version: 2));
        await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/projects/{id}/restore", cookie, version: 2));
        var eraseActive = await host.Client.SendAsync(Send(HttpMethod.Delete, $"/api/admin/projects/{id}/permanent", cookie, version: 3));

        Assert.Equal(HttpStatusCode.Conflict, taken.StatusCode);
        Assert.Equal("slug_taken", takenJson.GetProperty("code").GetString());
        Assert.Equal("trash", takenJson.GetProperty("conflict").GetProperty("location").GetString());
        Assert.Equal(id, takenJson.GetProperty("conflict").GetProperty("id").GetGuid());
        Assert.Equal("project_deleted", (await JsonOf(editTrashed)).GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.OK, restoreActive.StatusCode);
        Assert.Equal("project_not_deleted", (await JsonOf(eraseActive)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task A_bad_component_is_422_with_its_place_and_a_gone_cover_is_404_for_media()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var bad = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson(bodyEn: "Hi\n\n:::danger\nx\n:::")));
        var badJson = await JsonOf(bad);
        var cover = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson("with-cover", extra: $$""","coverMediaId":"{{Guid.CreateVersion7()}}" """)));

        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);
        var error = badJson.GetProperty("errors")[0];
        Assert.Equal(("body", "component_not_allowed", "en", 3, "danger"), (error.GetProperty("field").GetString(), error.GetProperty("code").GetString(), error.GetProperty("lang").GetString(), error.GetProperty("line").GetInt32(), error.GetProperty("component").GetString()));
        Assert.Equal(HttpStatusCode.NotFound, cover.StatusCode);
        Assert.Equal("media", (await JsonOf(cover)).GetProperty("target").GetString());
        Assert.Equal(0L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM projects"));
    }

    [Fact]
    public async Task A_body_over_one_megabyte_is_413_and_the_default_limit_still_holds_elsewhere()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var id = (await CreateProjectAsync(host, cookie)).GetProperty("id").GetGuid();

        var huge = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson("huge", bodyEn: new string('a', 1024 * 1024 + 10))));
        var longSkill = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/skills", cookie, JsonSerializer.Serialize(new { name = new { vi = new string('a', 5000), en = "x" }, group = new { vi = "g", en = "g" } })));
        var overLimit = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson("long", bodyEn: new string('a', 100_001))));
        var publish = await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/projects/{id}/publish", cookie, $$"""{"languages":["vi"],"pad":"{{new string('p', 5000)}}"}""", 1));

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, huge.StatusCode);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, longSkill.StatusCode);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, publish.StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, overLimit.StatusCode);
        Assert.Equal("too_long", (await JsonOf(overLimit)).GetProperty("errors")[0].GetProperty("code").GetString());
    }

    [Fact]
    public async Task The_lists_are_paged_by_20_and_a_bad_page_or_state_is_422()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        await host.Db!.SaveAllAsync([.. Enumerable.Range(0, 45).Select(index => Project.Create(ContentDb.ProjectDraft($"bulk-{index:D2}", PublicationState.Draft)))]);

        var second = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get("/api/admin/projects?page=3", cookie)));
        var badPage = await host.Client.SendAsync(AdminApiHost.Get("/api/admin/projects?page=0", cookie));
        var badWord = await host.Client.SendAsync(AdminApiHost.Get("/api/admin/projects?page=x", cookie));
        var badState = await host.Client.SendAsync(AdminApiHost.Get("/api/admin/projects?state=all", cookie));
        var skillsBad = await host.Client.SendAsync(AdminApiHost.Get("/api/admin/skills?page=-1", cookie));

        Assert.Equal((5, 3, 20, 45), (second.GetProperty("items").GetArrayLength(), second.GetProperty("page").GetInt32(), second.GetProperty("pageSize").GetInt32(), second.GetProperty("total").GetInt32()));
        Assert.All([badPage, badWord, badState, skillsBad], response => Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode));
    }

    [Fact]
    public async Task Pages_profile_experiences_and_skills_are_written_with_versions_and_published_pages_show_in_the_public_read()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        await host.Db!.SaveAsync(SitePage.Create(ContentDb.PageDraft("about", PublicationState.Draft)));
        await host.Db.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));
        var page = (await JsonOf(await host.Client.SendAsync(AdminApiHost.Get("/api/admin/pages", cookie))))[0];
        var pageId = page.GetProperty("id").GetGuid();

        var pageSaved = await host.Client.SendAsync(Send(HttpMethod.Put, $"/api/admin/pages/{pageId}", cookie, """{"title":{"vi":"Giới thiệu","en":"About"},"body":{"vi":"a","en":"b"}}""", 1));
        var pagePublished = await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/pages/{pageId}/publish", cookie, """{"languages":["en"]}""", 2));
        var publicPage = await JsonOf(await host.Client.GetAsync("/api/public/pages/about"));
        var profile = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get("/api/admin/profile", cookie)));
        var profileSaved = await host.Client.SendAsync(Send(HttpMethod.Put, "/api/admin/profile", cookie, """{"fullName":{"vi":"A","en":"B"},"links":[{"kind":"github","url":"https://github.com/x","displayOrder":0}]}""", profile.GetProperty("version").GetInt32()));
        var experience = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/experiences", cookie, """{"kind":"work","organization":{"vi":"C","en":"C"},"role":{"vi":"R","en":"R"},"startMonth":"2020-03"}"""));
        var skill = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/skills", cookie, """{"name":{"vi":"C#","en":"C#"},"group":{"vi":"NN","en":"Lang"}}"""));
        var experienceId = (await JsonOf(experience)).GetProperty("id").GetGuid();
        var orderBody = "{\"items\":[{\"id\":\"" + experienceId + "\",\"version\":1}]}";
        var order = await host.Client.SendAsync(Send(HttpMethod.Put, "/api/admin/experiences/order", cookie, orderBody));

        Assert.Equal(HttpStatusCode.OK, pageSaved.StatusCode);
        Assert.Equal(HttpStatusCode.OK, pagePublished.StatusCode);
        Assert.Equal(["en"], publicPage.GetProperty("availableLanguages").EnumerateArray().Select(item => item.GetString()));
        Assert.Equal(JsonValueKind.Null, publicPage.GetProperty("body").GetProperty("vi").ValueKind);
        Assert.Equal(HttpStatusCode.OK, profileSaved.StatusCode);
        Assert.Equal(HttpStatusCode.Created, experience.StatusCode);
        Assert.Equal(HttpStatusCode.Created, skill.StatusCode);
        Assert.Equal(HttpStatusCode.OK, order.StatusCode);
    }

    [Fact]
    public async Task A_draft_and_a_trashed_project_never_appear_in_the_public_api()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        await CreateProjectAsync(host, cookie, "secret-draft");
        var live = await CreateProjectAsync(host, cookie, "live-one");
        var liveId = live.GetProperty("id").GetGuid();
        await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/projects/{liveId}/publish", cookie, """{"languages":["vi","en"]}""", 1));
        var trashed = await CreateProjectAsync(host, cookie, "gone-one");
        var trashedId = trashed.GetProperty("id").GetGuid();
        await host.Client.SendAsync(Send(HttpMethod.Post, $"/api/admin/projects/{trashedId}/publish", cookie, """{"languages":["vi"]}""", 1));
        await host.Client.SendAsync(Send(HttpMethod.Delete, $"/api/admin/projects/{trashedId}", cookie, version: 2));

        var list = await host.Client.GetStringAsync("/api/public/projects");
        var draftRead = await host.Client.GetAsync("/api/public/projects/secret-draft");
        var trashRead = await host.Client.GetAsync("/api/public/projects/gone-one");

        Assert.Contains("live-one", list, StringComparison.Ordinal);
        Assert.DoesNotContain("secret-draft", list, StringComparison.Ordinal);
        Assert.DoesNotContain("gone-one", list, StringComparison.Ordinal);
        Assert.Equal(HttpStatusCode.NotFound, draftRead.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, trashRead.StatusCode);
    }

    [Fact]
    public async Task The_preview_is_200_with_html_and_errors_and_over_the_limit_is_422()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;

        var ok = await JsonOf(await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/content/preview", cookie, """{"markdown":"# Hi\n\n:::danger\nx\n:::"}""")));
        var over = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/content/preview", cookie, JsonSerializer.Serialize(new { markdown = new string('a', 100_001) })));

        Assert.Contains("<h1>Hi</h1>", ok.GetProperty("html").GetString(), StringComparison.Ordinal);
        Assert.Equal("component_not_allowed", ok.GetProperty("errors")[0].GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.UnprocessableEntity, over.StatusCode);
    }

    [Fact]
    public async Task The_preview_allows_60_requests_a_minute_and_then_429_with_retry_after()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        HttpResponseMessage? last = null;

        for (var index = 0; index < 61; index++)
        {
            last = await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/content/preview", cookie, """{"markdown":"x"}"""));
            if (index < 60)
            {
                Assert.Equal(HttpStatusCode.OK, last.StatusCode);
            }
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, last!.StatusCode);
        Assert.True(last.Headers.Contains("Retry-After"));
    }

    [Fact]
    public async Task No_text_of_the_content_reaches_the_log_of_a_write()
    {
        var (host, cookie) = await StartAsync();
        await using var _ = host;
        var secretText = "UNIQUE-BODY-TEXT-7f3a";

        await host.Client.SendAsync(Send(HttpMethod.Post, "/api/admin/projects", cookie, ProjectJson("logged", bodyEn: secretText)));

        Assert.DoesNotContain(secretText, host.Factory.Log.AllText, StringComparison.Ordinal);
    }
}
