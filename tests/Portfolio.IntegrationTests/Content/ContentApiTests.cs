using System.Diagnostics;
using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Support;
using Serilog.Events;

namespace Portfolio.IntegrationTests.Content;

[Trait("Unit", "u2-content-api")]
[Collection(PostgresCollection.Name)]
public sealed class ContentApiTests(PostgresFixture postgres)
{
    private const string Proxy = "172.30.0.10";
    private static DateTimeOffset Start => ContentDb.Start;

    private static readonly string[] SixPaths =
    [
        "/api/public/profile",
        "/api/public/projects",
        "/api/public/projects/case-study",
        "/api/public/posts",
        "/api/public/posts/hello",
        "/api/public/pages/privacy",
    ];

    private async Task<(ContentDb Db, ApiFactory Factory)> StartAsync(
        FakeTimeProvider? clock = null,
        Action<ApiFactory>? configure = null)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var factory = new ApiFactory { Clock = clock ?? db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        configure?.Invoke(factory);
        return (db, factory);
    }

    private static async Task SeedAsync(ContentDb db)
    {
        await db.SaveAllAsync(
            Profile.Create(ContentDb.ProfileDraft()),
            Experience.Create(ContentDb.ExperienceDraft()),
            Skill.Create(new SkillDraft(ContentDb.Both("Ngôn ngữ", "Language"), ContentDb.Both("Nhóm", "Group"), 0)),
            Project.Create(ContentDb.ProjectDraft("case-study")),
            Post.Create(ContentDb.PostDraft("hello")),
            SitePage.Create(ContentDb.PageDraft("privacy")));
    }

    [Fact]
    public async Task The_six_endpoints_answer_200_with_utf8_json_an_etag_and_no_shared_caching()
    {
        var (db, factory) = await StartAsync();
        await using var _ = factory;
        await SeedAsync(db);
        var client = factory.CreateClient();

        foreach (var path in SixPaths)
        {
            var response = await client.GetAsync(path);
            var bytes = await response.Content.ReadAsByteArrayAsync();

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal("application/json; charset=utf-8", response.Content.Headers.ContentType!.ToString());
            Assert.Equal("no-cache", response.Headers.CacheControl!.ToString());
            Assert.Matches("^\"[0-9a-f]{64}\"$", response.Headers.ETag!.ToString());
            Assert.NotEmpty(bytes);
        }

        var project = await client.GetByteArrayAsync("/api/public/projects/case-study");
        Assert.Contains("Tiêu đề case-study", Encoding.UTF8.GetString(project), StringComparison.Ordinal);
        Assert.DoesNotContain("\\u", Encoding.UTF8.GetString(project), StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_bodies_have_the_documented_shape_and_hold_nothing_administrative()
    {
        var (db, factory) = await StartAsync();
        await using var _ = factory;
        await SeedAsync(db);
        var client = factory.CreateClient();

        using var list = JsonDocument.Parse(await client.GetStringAsync("/api/public/projects"));
        using var detail = JsonDocument.Parse(await client.GetStringAsync("/api/public/projects/case-study"));
        using var profile = JsonDocument.Parse(await client.GetStringAsync("/api/public/profile"));
        var all = await client.GetStringAsync("/api/public/projects/case-study");

        Assert.Equal(JsonValueKind.Array, list.RootElement.ValueKind);
        Assert.Equal(
            ["availableLanguages", "caseLead", "caseTitle", "cover", "featured", "flow", "metrics", "period", "place", "publishedAt", "showcase", "slug", "summary", "tags", "title"],
            list.RootElement[0].EnumerateObject().Select(property => property.Name).Order());
        Assert.Equal("case-study", detail.RootElement.GetProperty("slug").GetString());
        Assert.Equal("Title case-study", detail.RootElement.GetProperty("title").GetProperty("en").GetString());
        Assert.Equal(["experiences", "profile", "skills"], profile.RootElement.EnumerateObject().Select(p => p.Name).Order());
        foreach (var forbidden in new[] { "\"id\"", "\"version\"", "\"status\"", "\"createdAt\"", "\"deletedAt\"", "\"scheduledAt\"" })
        {
            Assert.DoesNotContain(forbidden, all, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task An_empty_database_still_answers_200_for_the_profile_and_the_lists()
    {
        var (_, factory) = await StartAsync();
        await using var _ = factory;
        var client = factory.CreateClient();

        using var profile = JsonDocument.Parse(await client.GetStringAsync("/api/public/profile"));

        Assert.Equal(JsonValueKind.Null, profile.RootElement.GetProperty("profile").ValueKind);
        Assert.Equal(0, profile.RootElement.GetProperty("experiences").GetArrayLength());
        Assert.Equal("[]", await client.GetStringAsync("/api/public/projects"));
        Assert.Equal("[]", await client.GetStringAsync("/api/public/posts"));
    }

    [Fact]
    public async Task Everything_that_is_not_public_answers_the_same_404()
    {
        var (db, factory) = await StartAsync();
        await using var _ = factory;
        await db.SaveAllAsync(
            Project.Create(ContentDb.ProjectDraft("draft", PublicationState.Draft)),
            Project.Create(ContentDb.ProjectDraft("future", PublicationState.Scheduled(Start.AddDays(2)))),
            Project.Create(ContentDb.ProjectDraft("trashed")),
            Project.Create(ContentDb.ProjectDraft("visible")));
        await db.TrashAsync<Project>("trashed");
        var client = factory.CreateClient();

        var answers = new List<(HttpResponseMessage Response, string Body)>();
        foreach (var slug in new[] { "draft", "future", "trashed", "missing", "Bad_Slug", "-bad", new string('a', 150) })
        {
            var response = await client.GetAsync($"/api/public/projects/{slug}");
            answers.Add((response, WithoutTrace(await response.Content.ReadAsStringAsync())));
        }

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/public/projects/visible")).StatusCode);
        Assert.All(answers, answer =>
        {
            Assert.Equal(HttpStatusCode.NotFound, answer.Response.StatusCode);
            Assert.Equal("no-store", answer.Response.Headers.CacheControl!.ToString());
            Assert.Equal("application/problem+json", answer.Response.Content.Headers.ContentType!.MediaType);
            Assert.Null(answer.Response.Headers.ETag);
            Assert.Equal(answers[0].Body, answer.Body);
            Assert.Contains("\"code\":\"not_found\"", answer.Body, StringComparison.Ordinal);
        });
    }

    [Theory]
    [InlineData("/api/public/posts/{0}")]
    [InlineData("/api/public/pages/{0}")]
    public async Task Posts_and_pages_that_are_not_public_answer_the_same_404(string template)
    {
        var (db, factory) = await StartAsync();
        await using var _ = factory;
        await db.SaveAllAsync(
            Post.Create(ContentDb.PostDraft("draft", PublicationState.Draft)),
            SitePage.Create(ContentDb.PageDraft("draft", PublicationState.Draft)));
        var client = factory.CreateClient();

        var draft = await client.GetAsync(string.Format(System.Globalization.CultureInfo.InvariantCulture, template, "draft"));
        var missing = await client.GetAsync(string.Format(System.Globalization.CultureInfo.InvariantCulture, template, "missing"));

        Assert.Equal(HttpStatusCode.NotFound, draft.StatusCode);
        Assert.Equal(WithoutTrace(await missing.Content.ReadAsStringAsync()), WithoutTrace(await draft.Content.ReadAsStringAsync()));
    }

    [Theory]
    [InlineData("?lang=fr")]
    [InlineData("?lang=")]
    [InlineData("?lang")]
    [InlineData("?lang=VI")]
    [InlineData("?lang=vi&lang=en")]
    public async Task A_lang_that_is_not_vi_or_en_answers_422_naming_the_field(string query)
    {
        var (_, factory) = await StartAsync();
        await using var _ = factory;

        var response = await factory.CreateClient().GetAsync($"/api/public/projects{query}");
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal("no-store", response.Headers.CacheControl!.ToString());
        Assert.Equal("validation_failed", body.RootElement.GetProperty("code").GetString());
        var error = Assert.Single(body.RootElement.GetProperty("errors").EnumerateArray());
        Assert.Equal("lang", error.GetProperty("field").GetString());
    }

    [Theory]
    [InlineData("?lang=vi")]
    [InlineData("?lang=en")]
    public async Task A_known_lang_changes_nothing_in_the_answer(string query)
    {
        var (db, factory) = await StartAsync();
        await using var _ = factory;
        await SeedAsync(db);
        var client = factory.CreateClient();

        var plain = await client.GetStringAsync("/api/public/projects");
        var withLanguage = await client.GetStringAsync($"/api/public/projects{query}");

        Assert.Equal(plain, withLanguage);
    }

    [Fact]
    public async Task A_matching_if_none_match_gets_304_without_a_body_and_a_stale_one_gets_200()
    {
        var (db, factory) = await StartAsync();
        await using var _ = factory;
        await SeedAsync(db);
        var client = factory.CreateClient();
        var tag = (await client.GetAsync("/api/public/projects")).Headers.ETag!.ToString();

        foreach (var header in new[] { tag, $"W/{tag}", "*", $"\"other\", {tag}", $"\"other\", W/{tag}" })
        {
            var response = await GetWith(client, "/api/public/projects", header);

            Assert.Equal(HttpStatusCode.NotModified, response.StatusCode);
            Assert.Empty(await response.Content.ReadAsByteArrayAsync());
            Assert.Equal(tag, response.Headers.ETag!.ToString());
            Assert.Equal("no-cache", response.Headers.CacheControl!.ToString());
        }

        Assert.Equal(HttpStatusCode.OK, (await GetWith(client, "/api/public/projects", "\"other\"")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await GetWith(client, "/api/public/projects", "not a tag")).StatusCode);
    }

    [Fact]
    public async Task The_etag_changes_when_a_scheduled_item_comes_due_and_not_before()
    {
        var clock = new FakeTimeProvider(Start);
        var (db, factory) = await StartAsync(clock);
        await using var _ = factory;
        await db.SaveAllAsync(
            Project.Create(ContentDb.ProjectDraft("stays")),
            Project.Create(ContentDb.ProjectDraft("later", PublicationState.Scheduled(Start.AddMinutes(30)))));
        var client = factory.CreateClient();
        var before = (await client.GetAsync("/api/public/projects")).Headers.ETag!.ToString();

        clock.Advance(TimeSpan.FromMinutes(29));
        Assert.Equal(HttpStatusCode.NotModified, (await GetWith(client, "/api/public/projects", before)).StatusCode);

        clock.Advance(TimeSpan.FromMinutes(1));
        var after = await GetWith(client, "/api/public/projects", before);

        Assert.Equal(HttpStatusCode.OK, after.StatusCode);
        Assert.NotEqual(before, after.Headers.ETag!.ToString());
        Assert.Contains("\"slug\":\"later\"", await after.Content.ReadAsStringAsync(), StringComparison.Ordinal);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/public/projects/later")).StatusCode);
    }

    [Fact]
    public async Task All_six_endpoints_draw_from_one_counter_for_visitors_seen_through_the_proxy()
    {
        var (db, factory) = await StartAsync(configure: factory =>
        {
            factory.Settings["RateLimiting:Policies:public-read:PermitLimit"] = "3";
        });
        await using var _ = factory;
        await SeedAsync(db);
        var client = factory.CreateClient();

        Assert.Equal(HttpStatusCode.OK, (await Through(client, "/api/public/projects", "203.0.113.1")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Through(client, "/api/public/posts", "203.0.113.1")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Through(client, "/api/public/profile", "203.0.113.1")).StatusCode);
        var rejected = await Through(client, "/api/public/pages/privacy", "203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
        Assert.Equal("no-store", rejected.Headers.CacheControl!.ToString());
        Assert.NotNull(rejected.Headers.RetryAfter);
        Assert.Contains("\"code\":\"rate_limited\"", await rejected.Content.ReadAsStringAsync(), StringComparison.Ordinal);
        Assert.Equal(HttpStatusCode.OK, (await Through(client, "/api/public/projects", "203.0.113.2")).StatusCode);
    }

    [Fact]
    public async Task Calls_that_do_not_come_through_the_proxy_are_never_counted()
    {
        var (db, factory) = await StartAsync(configure: factory =>
        {
            factory.Settings["RateLimiting:Policies:public-read:PermitLimit"] = "2";
        });
        await using var _ = factory;
        await SeedAsync(db);
        var client = factory.CreateClient();

        for (var index = 0; index < 8; index++)
        {
            var direct = new HttpRequestMessage(HttpMethod.Get, "/api/public/projects");
            direct.Headers.Add(ApiFactory.ConnectionAddressHeader, "172.30.0.150");
            direct.Headers.Add("CF-Connecting-IP", "203.0.113.1");
            Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(direct)).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/public/projects")).StatusCode);
        }
    }

    [Fact]
    public async Task A_policy_without_scope_and_subjects_keeps_counting_per_endpoint_and_everyone()
    {
        var (_, factory) = await StartAsync();
        await using var _ = factory;
        var client = factory.CreateClient();

        for (var index = 0; index < 2; index++)
        {
            await SendProbe(client, "/test/limited");
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, (await SendProbe(client, "/test/limited")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendProbe(client, "/test/limited-too")).StatusCode);
    }

    [Theory]
    [InlineData("Scope", "Everywhere")]
    [InlineData("Scope", "1")]
    [InlineData("Subjects", "Nobody")]
    public void An_unknown_scope_or_subjects_stops_start_up_and_names_the_policy(string setting, string value)
    {
        using var factory = new ApiFactory();
        factory.Settings[$"RateLimiting:Policies:{ApiFactory.PolicyName}:{setting}"] = value;

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        Assert.Contains("'probe'", error.ToString(), StringComparison.Ordinal);
        Assert.Contains(setting, error.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_database_that_is_down_answers_500_and_logs_only_the_type_and_the_sqlstate()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        foreach (var path in SixPaths)
        {
            var response = await client.GetAsync(path);
            var body = await response.Content.ReadAsStringAsync();

            Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
            Assert.Equal("no-store", response.Headers.CacheControl!.ToString());
            Assert.Contains("\"code\":\"internal_error\"", body, StringComparison.Ordinal);
            Assert.DoesNotContain("127.0.0.1", body, StringComparison.Ordinal);
        }

        var text = factory.Log.AllText;
        Assert.Contains("A database operation failed", text, StringComparison.Ordinal);
        Assert.DoesNotContain("127.0.0.1", text, StringComparison.Ordinal);
        Assert.DoesNotContain("unused-test-value", text, StringComparison.Ordinal);
        Assert.DoesNotContain(factory.Log.Events, log => log.Exception is not null && log.Level >= LogEventLevel.Error);
    }

    [Fact]
    public async Task A_database_error_with_a_sqlstate_logs_that_state()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var factory = new ApiFactory();
        factory.Settings["ConnectionStrings:Portfolio"] = database.ConnectionString;

        var response = await factory.CreateClient().GetAsync("/api/public/projects");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Contains("ErrorType=\"PostgresException\" SqlState=\"42P01\"", factory.Log.AllText, StringComparison.Ordinal);
        Assert.DoesNotContain(factory.Log.Events, log => log.Exception is not null && log.Level >= LogEventLevel.Error);
    }

    [Fact]
    public async Task A_database_that_stops_answering_gives_a_logged_500_in_under_two_seconds()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Project.Create(ContentDb.ProjectDraft("sample")));
        await using var factory = new ApiFactory { Clock = TimeProvider.System };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/public/projects")).StatusCode);

        await postgres.Container.PauseAsync();
        try
        {
            var stopwatch = Stopwatch.StartNew();
            var response = await client.GetAsync("/api/public/projects");
            stopwatch.Stop();

            Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
            Assert.True(stopwatch.Elapsed < TimeSpan.FromSeconds(2), $"The answer took {stopwatch.Elapsed}.");
            Assert.Contains("ContentReadTimeoutException", factory.Log.AllText, StringComparison.Ordinal);
        }
        finally
        {
            await postgres.Container.UnpauseAsync();
        }
    }

    [Fact]
    public async Task The_openapi_document_declares_the_six_paths_and_their_statuses()
    {
        await using var factory = new ApiFactory();
        using var document = JsonDocument.Parse(await factory.CreateClient().GetStringAsync("/openapi/v1.json"));
        var paths = document.RootElement.GetProperty("paths");

        foreach (var path in new[]
                 {
                     "/api/public/profile", "/api/public/projects", "/api/public/projects/{slug}",
                     "/api/public/posts", "/api/public/posts/{slug}", "/api/public/pages/{slug}",
                 })
        {
            var responses = paths.GetProperty(path).GetProperty("get").GetProperty("responses");
            Assert.True(responses.TryGetProperty("200", out _), $"{path} has no 200");
            Assert.True(responses.TryGetProperty("304", out _), $"{path} has no 304");
            Assert.True(responses.TryGetProperty("429", out _), $"{path} has no 429");
            Assert.True(responses.TryGetProperty("500", out _), $"{path} has no 500");
        }

        var list = paths.GetProperty("/api/public/projects").GetProperty("get").GetProperty("responses");
        Assert.True(list.TryGetProperty("422", out _));
        Assert.True(paths.GetProperty("/api/public/projects/{slug}").GetProperty("get").GetProperty("responses").TryGetProperty("404", out _));
    }

    private static string WithoutTrace(string body)
    {
        var node = System.Text.Json.Nodes.JsonNode.Parse(body)!.AsObject();
        node.Remove("traceId");
        return node.ToJsonString();
    }

    private static Task<HttpResponseMessage> GetWith(HttpClient client, string path, string ifNoneMatch)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.TryAddWithoutValidation("If-None-Match", ifNoneMatch);
        return client.SendAsync(request);
    }

    private static Task<HttpResponseMessage> Through(HttpClient client, string path, string visitor)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Add(ApiFactory.ConnectionAddressHeader, Proxy);
        request.Headers.Add("CF-Connecting-IP", visitor);
        return client.SendAsync(request);
    }

    private static Task<HttpResponseMessage> SendProbe(HttpClient client, string path) =>
        Through(client, path, "203.0.113.9");
}
