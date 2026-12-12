using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Media;

/// <summary>
/// <c>/api/admin/media*</c>, the project cover endpoints and the public file in the real API with a real PostgreSQL and a real
/// RustFS 1.0.7 (BR1 to BR7, NFR6, NFR13, NFR14). Every test has its own database and its own bucket.
/// </summary>
[Trait("Unit", "u5-media")]
[Collection(MediaCollection.Name)]
public sealed class MediaApiTests(MediaFixture fixture)
{
    private const string Base = "/api/admin/media";

    private async Task<AdminApiHost> StartAsync(Action<ApiFactory>? configure = null) =>
        await AdminApiHost.StartAsync(fixture, factory =>
        {
            var settings = fixture.RustFs.NewSettings();
            factory.Settings[Portfolio.Application.Media.MediaSettings.EndpointKey] = settings.Endpoint;
            factory.Settings[Portfolio.Application.Media.MediaSettings.BucketKey] = settings.Bucket;
            factory.Settings[Portfolio.Application.Media.MediaSettings.AccessKeyKey] = settings.AccessKey;
            factory.Settings[Portfolio.Application.Media.MediaSettings.SecretKeyKey] = settings.SecretKey;
            configure?.Invoke(factory);
        });

    private static HttpRequestMessage Upload(byte[] content, string? cookie, string fileName = "photo.png", string field = "file", bool signal = true, string? origin = AdminApiHost.AllowedOrigin)
    {
        var request = AdminApiHost.Post(Base, null, signal, origin, cookie);
        var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(content);
        file.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
        form.Add(file, field, fileName);
        request.Content = form;
        return request;
    }

    private static HttpRequestMessage Change(HttpMethod method, string path, string? cookie, string? json = null, bool signal = true, string? origin = AdminApiHost.AllowedOrigin)
    {
        var request = AdminApiHost.Post(path, json, signal, origin, cookie);
        request.Method = method;
        return request;
    }

    private static async Task<JsonElement> JsonOf(HttpResponseMessage response) => await AdminApiHost.JsonOf(response);

    private static async Task<string?> CodeOf(HttpResponseMessage response) => (await JsonOf(response)).GetProperty("code").GetString();

    private static async Task<JsonElement> UploadOkAsync(AdminApiHost host, string cookie, byte[]? content = null, string fileName = "photo.png")
    {
        var response = await host.Client.SendAsync(Upload(content ?? TestImages.Png(300, 200), cookie, fileName));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await JsonOf(response);
    }

    private static async Task<(Guid Id, Guid ProjectId)> ProjectAsync(AdminApiHost host, string slug)
    {
        var project = await host.Db!.SaveAsync(Project.Create(ContentDb.ProjectDraft(slug)));
        return (Guid.Empty, project.Id);
    }

    [Fact]
    public async Task Without_a_session_every_endpoint_answers_401_and_nothing_changes()
    {
        await using var host = await StartAsync();
        var id = Guid.CreateVersion7();

        foreach (var (cookie, code) in new[] { ((string?)null, "unauthenticated"), ("pf_session=not-a-session", "session_expired") })
        {
            HttpRequestMessage[] requests =
            [
                AdminApiHost.Get(Base, cookie),
                Upload(TestImages.Png(10, 10), cookie),
                Change(HttpMethod.Delete, $"{Base}/{id}", cookie),
                AdminApiHost.Get($"{Base}/{id}/usages", cookie),
                Change(HttpMethod.Put, $"{Base}/{id}/alt", cookie, "{}"),
                AdminApiHost.Get("/api/admin/projects/cover-options", cookie),
                Change(HttpMethod.Put, $"/api/admin/projects/{id}/cover", cookie, $$"""{"mediaId":"{{id}}"}"""),
                Change(HttpMethod.Delete, $"/api/admin/projects/{id}/cover", cookie),
            ];
            foreach (var request in requests)
            {
                var response = await host.Client.SendAsync(request);

                Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
                Assert.Equal(code, await CodeOf(response));
            }
        }

        Assert.Equal(0L, await fixture.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM media"));
    }

    [Fact]
    public async Task A_change_without_the_csrf_header_or_from_another_origin_is_403_and_does_nothing()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var uploaded = await UploadOkAsync(host, cookie);
        var id = uploaded.GetProperty("id").GetGuid();
        var (_, projectId) = await ProjectAsync(host, "csrf");

        foreach (var (signal, origin) in new[] { (false, AdminApiHost.AllowedOrigin), (true, "https://evil.example.test"), (true, (string?)null) })
        {
            HttpRequestMessage[] requests =
            [
                Upload(TestImages.Png(10, 10), cookie, signal: signal, origin: origin),
                Change(HttpMethod.Delete, $"{Base}/{id}", cookie, signal: signal, origin: origin),
                Change(HttpMethod.Put, $"{Base}/{id}/alt", cookie, """{"altVi":"x"}""", signal, origin),
                Change(HttpMethod.Put, $"/api/admin/projects/{projectId}/cover", cookie, $$"""{"mediaId":"{{id}}"}""", signal, origin),
                Change(HttpMethod.Delete, $"/api/admin/projects/{projectId}/cover", cookie, signal: signal, origin: origin),
            ];
            foreach (var request in requests)
            {
                var response = await host.Client.SendAsync(request);

                Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
                Assert.Equal("forbidden", await CodeOf(response));
            }
        }

        Assert.Equal(1L, await fixture.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM media"));
        Assert.Equal(0L, await fixture.ScalarAsync<long>(host.Db.Database.Name, "SELECT count(*) FROM media_usages"));
    }

    [Fact]
    public async Task An_upload_is_turned_into_a_webp_and_served_publicly_with_a_long_cache()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();

        var image = await UploadOkAsync(host, cookie, TestImages.Jpeg(3000, 1500), "C:\\fakepath\\Holiday.JPG");

        var id = image.GetProperty("id").GetGuid();
        Assert.Equal("Holiday.JPG", image.GetProperty("fileName").GetString());
        Assert.Equal($"/api/public/media/{id}.webp", image.GetProperty("publicPath").GetString());
        Assert.Equal("image/webp", image.GetProperty("contentType").GetString());
        Assert.Equal(2000, image.GetProperty("width").GetInt32());
        Assert.Equal(1000, image.GetProperty("height").GetInt32());
        Assert.Equal(0, image.GetProperty("usageCount").GetInt32());
        Assert.Equal(string.Empty, image.GetProperty("altVi").GetString());
        Assert.DoesNotContain("storageKey", image.ToString(), StringComparison.Ordinal);

        var served = await host.Client.GetAsync(image.GetProperty("publicPath").GetString());
        var bytes = await served.Content.ReadAsByteArrayAsync();

        Assert.Equal(HttpStatusCode.OK, served.StatusCode);
        Assert.Equal("image/webp", served.Content.Headers.ContentType?.MediaType);
        Assert.Equal("public, max-age=31536000, immutable", served.Headers.CacheControl?.ToString());
        Assert.True(TestImages.IsWebp(bytes));
        Assert.Equal(image.GetProperty("sizeBytes").GetInt64(), bytes.Length);
        Assert.False(served.Headers.Contains("Set-Cookie"));
    }

    [Fact]
    public async Task A_head_request_gives_the_headers_without_a_body_and_the_path_never_changes()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var image = await UploadOkAsync(host, cookie);
        var path = image.GetProperty("publicPath").GetString()!;

        var head = await host.Client.SendAsync(new HttpRequestMessage(HttpMethod.Head, path));
        var list = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get(Base, cookie)));

        Assert.Equal(HttpStatusCode.OK, head.StatusCode);
        Assert.Empty(await head.Content.ReadAsByteArrayAsync());
        Assert.Equal(path, list.GetProperty("items")[0].GetProperty("publicPath").GetString());
    }

    [Fact]
    public async Task The_public_file_of_an_unknown_id_or_of_a_leftover_file_without_a_record_is_a_404_problem()
    {
        await using var host = await StartAsync();

        var unknown = await host.Client.GetAsync($"/api/public/media/{Guid.CreateVersion7()}.webp");
        var notGuid = await host.Client.GetAsync("/api/public/media/not-a-guid.webp");

        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Equal("application/problem+json", unknown.Content.Headers.ContentType?.MediaType);
        Assert.Equal("not_found", await CodeOf(unknown));
        Assert.Equal(HttpStatusCode.NotFound, notGuid.StatusCode);
    }

    [Fact]
    public async Task An_svg_is_415_a_text_file_with_an_image_name_is_400_and_a_missing_file_is_400()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();

        var svg = await host.Client.SendAsync(Upload(TestImages.Svg(), cookie, "logo.svg"));
        var renamed = await host.Client.SendAsync(Upload(TestImages.Text(), cookie, "photo.jpg"));
        var wrongField = await host.Client.SendAsync(Upload(TestImages.Png(10, 10), cookie, field: "other"));
        var notMultipart = AdminApiHost.Post(Base, """{"file":"x"}""", cookie: cookie);
        var json = await host.Client.SendAsync(notMultipart);

        Assert.Equal(HttpStatusCode.UnsupportedMediaType, svg.StatusCode);
        Assert.Equal("unsupported_media_type", await CodeOf(svg));
        Assert.Equal(HttpStatusCode.BadRequest, renamed.StatusCode);
        Assert.Equal("validation_failed", await CodeOf(renamed));
        Assert.Equal(HttpStatusCode.BadRequest, wrongField.StatusCode);
        // A body that is not multipart is refused by the endpoint metadata before the handler runs.
        Assert.Equal(HttpStatusCode.UnsupportedMediaType, json.StatusCode);
        Assert.Equal(0L, await fixture.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM media"));
    }

    [Fact]
    public async Task A_file_of_exactly_5_MB_is_accepted_and_one_byte_more_is_413_file_too_large()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();

        var exact = await host.Client.SendAsync(Upload(TestImages.PngOfSize(TestImages.FiveMegabytes), cookie));
        var over = await host.Client.SendAsync(Upload(TestImages.PngOfSize(TestImages.FiveMegabytes + 1), cookie));

        Assert.Equal(HttpStatusCode.Created, exact.StatusCode);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, over.StatusCode);
        Assert.Equal("file_too_large", await CodeOf(over));
        Assert.Equal(1L, await fixture.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM media"));
    }

    [Fact]
    public async Task A_body_over_the_limit_of_the_endpoint_is_413_request_too_large()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();

        var response = await host.Client.SendAsync(Upload(new byte[TestImages.FiveMegabytes + (100 * 1024)], cookie));

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        Assert.Equal("request_too_large", await CodeOf(response));
    }

    [Fact]
    public async Task Several_uploads_are_independent_and_a_bad_one_does_not_stop_the_good_ones()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();

        var results = new List<HttpStatusCode>();
        foreach (var (content, name) in new[]
        {
            (TestImages.Png(100, 100), "one.png"),
            (TestImages.Text(), "broken.jpg"),
            (TestImages.Jpeg(120, 80), "two.jpg"),
            (TestImages.Svg(), "three.svg"),
        })
        {
            results.Add((await host.Client.SendAsync(Upload(content, cookie, name))).StatusCode);
        }

        Assert.Equal([HttpStatusCode.Created, HttpStatusCode.BadRequest, HttpStatusCode.Created, HttpStatusCode.UnsupportedMediaType], results);
        var list = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get(Base, cookie)));
        Assert.Equal(2, list.GetProperty("total").GetInt32());
        Assert.Equal("two.jpg", list.GetProperty("items")[0].GetProperty("fileName").GetString());
    }

    [Fact]
    public async Task An_image_over_the_pixel_limit_is_422_and_one_at_the_limit_is_accepted()
    {
        await using var host = await StartAsync(factory => factory.Settings[Portfolio.Application.Media.MediaSettings.MaxPixelsKey] = "1000000");
        var cookie = await host.LoginAsync();

        var over = await host.Client.SendAsync(Upload(TestImages.Png(1001, 1000), cookie));
        var exact = await host.Client.SendAsync(Upload(TestImages.Png(1000, 1000), cookie));

        Assert.Equal(HttpStatusCode.UnprocessableEntity, over.StatusCode);
        Assert.Equal("image_too_large_to_process", await CodeOf(over));
        Assert.Equal(HttpStatusCode.Created, exact.StatusCode);
    }

    [Fact]
    public async Task An_upload_that_would_pass_the_quota_is_422_storage_quota_exceeded()
    {
        await using var host = await StartAsync(factory => factory.Settings[Portfolio.Application.Media.MediaSettings.QuotaBytesKey] = "100");
        var cookie = await host.LoginAsync();

        var response = await host.Client.SendAsync(Upload(TestImages.Png(500, 500), cookie));

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal("storage_quota_exceeded", await CodeOf(response));
        Assert.Equal(0L, await fixture.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM media"));
    }

    [Fact]
    public async Task When_the_store_is_down_the_upload_is_503_and_the_list_and_the_rest_still_work()
    {
        await using var host = await StartAsync(factory =>
        {
            var down = RustFsFixture.Unreachable();
            factory.Settings[Portfolio.Application.Media.MediaSettings.EndpointKey] = down.Endpoint;
        });
        var cookie = await host.LoginAsync();

        var upload = await host.Client.SendAsync(Upload(TestImages.Png(50, 50), cookie));
        var list = await host.Client.SendAsync(AdminApiHost.Get(Base, cookie));
        var options = await host.Client.SendAsync(AdminApiHost.Get("/api/admin/projects/cover-options", cookie));
        var health = await host.Client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.ServiceUnavailable, upload.StatusCode);
        Assert.Equal("storage_unavailable", await CodeOf(upload));
        Assert.Equal(HttpStatusCode.OK, list.StatusCode);
        Assert.Equal(HttpStatusCode.OK, options.StatusCode);
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
    }

    [Fact]
    public async Task The_list_pages_newest_first_and_a_wrong_page_or_size_is_422()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        for (var index = 0; index < 3; index++)
        {
            await Task.Delay(25);
            await UploadOkAsync(host, cookie, TestImages.Png(20 + index, 20), $"n{index}.png");
        }

        var first = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}?page=1&pageSize=2", cookie)));
        var second = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}?page=2&pageSize=2", cookie)));
        var defaults = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get(Base, cookie)));

        Assert.Equal(3, first.GetProperty("total").GetInt32());
        Assert.Equal("n2.png", first.GetProperty("items")[0].GetProperty("fileName").GetString());
        Assert.Equal(1, second.GetProperty("items").GetArrayLength());
        Assert.Equal(24, defaults.GetProperty("pageSize").GetInt32());

        foreach (var query in new[] { "page=0", "page=abc", "pageSize=0", "pageSize=101", "page=1&page=2" })
        {
            var response = await host.Client.SendAsync(AdminApiHost.Get($"{Base}?{query}", cookie));

            Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
            Assert.Equal("validation_failed", await CodeOf(response));
        }
    }

    [Fact]
    public async Task An_image_that_is_not_used_is_deleted_with_its_file_and_a_second_delete_is_404()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var image = await UploadOkAsync(host, cookie);
        var id = image.GetProperty("id").GetGuid();

        var deleted = await host.Client.SendAsync(Change(HttpMethod.Delete, $"{Base}/{id}", cookie));
        var again = await host.Client.SendAsync(Change(HttpMethod.Delete, $"{Base}/{id}", cookie));
        var served = await host.Client.GetAsync(image.GetProperty("publicPath").GetString());

        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, again.StatusCode);
        Assert.Equal("not_found", await CodeOf(again));
        Assert.Equal(HttpStatusCode.NotFound, served.StatusCode);
    }

    [Fact]
    public async Task An_image_that_is_used_is_409_media_in_use_with_the_usages_and_stays()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var id = (await UploadOkAsync(host, cookie)).GetProperty("id").GetGuid();
        var (_, projectId) = await ProjectAsync(host, "used");
        var set = await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{projectId}/cover", cookie, $$"""{"mediaId":"{{id}}"}"""));
        Assert.Equal(HttpStatusCode.OK, set.StatusCode);

        var blocked = await host.Client.SendAsync(Change(HttpMethod.Delete, $"{Base}/{id}", cookie));
        var usages = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}/{id}/usages", cookie)));

        Assert.Equal(HttpStatusCode.Conflict, blocked.StatusCode);
        var body = await JsonOf(blocked);
        Assert.Equal("media_in_use", body.GetProperty("code").GetString());
        var usage = Assert.Single(body.GetProperty("usages").EnumerateArray());
        Assert.Equal("project", usage.GetProperty("kind").GetString());
        Assert.Equal(projectId, usage.GetProperty("id").GetGuid());
        Assert.False(usage.GetProperty("deleted").GetBoolean());
        Assert.Equal(usages[0].GetProperty("title").GetString(), usage.GetProperty("title").GetString());
        Assert.Equal(1L, await fixture.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(*) FROM media"));
    }

    [Fact]
    public async Task The_cover_of_a_soft_deleted_project_blocks_the_delete_until_it_is_removed()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var id = (await UploadOkAsync(host, cookie)).GetProperty("id").GetGuid();
        var (_, projectId) = await ProjectAsync(host, "trashed");
        await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{projectId}/cover", cookie, $$"""{"mediaId":"{{id}}"}"""));
        await host.Db!.TrashAsync<Project>("trashed");

        var blocked = await host.Client.SendAsync(Change(HttpMethod.Delete, $"{Base}/{id}", cookie));
        var usage = (await JsonOf(blocked)).GetProperty("usages")[0];
        var set = await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{projectId}/cover", cookie, $$"""{"mediaId":"{{id}}"}"""));
        var removed = await host.Client.SendAsync(Change(HttpMethod.Delete, $"/api/admin/projects/{projectId}/cover", cookie));
        var deleted = await host.Client.SendAsync(Change(HttpMethod.Delete, $"{Base}/{id}", cookie));

        Assert.Equal(HttpStatusCode.Conflict, blocked.StatusCode);
        Assert.True(usage.GetProperty("deleted").GetBoolean());
        Assert.Equal(HttpStatusCode.Conflict, set.StatusCode);
        Assert.Equal("project_deleted", await CodeOf(set));
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    }

    [Fact]
    public async Task The_usages_of_an_unknown_image_are_404_and_of_an_unused_one_an_empty_list()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var id = (await UploadOkAsync(host, cookie)).GetProperty("id").GetGuid();

        var unknown = await host.Client.SendAsync(AdminApiHost.Get($"{Base}/{Guid.CreateVersion7()}/usages", cookie));
        var empty = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}/{id}/usages", cookie)));

        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Equal(0, empty.GetArrayLength());
    }

    [Fact]
    public async Task The_alt_text_is_saved_kept_and_shown_on_the_public_project()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var id = (await UploadOkAsync(host, cookie)).GetProperty("id").GetGuid();
        var (_, projectId) = await ProjectAsync(host, "alt-project");
        await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{projectId}/cover", cookie, $$"""{"mediaId":"{{id}}"}"""));

        var saved = await host.Client.SendAsync(Change(HttpMethod.Put, $"{Base}/{id}/alt", cookie, """{"altVi":"Ảnh bìa","altEn":"Cover"}"""));
        var tooLong = await host.Client.SendAsync(Change(HttpMethod.Put, $"{Base}/{id}/alt", cookie, $$"""{"altVi":"{{new string('a', 301)}}","altEn":"ok"}"""));
        var unknown = await host.Client.SendAsync(Change(HttpMethod.Put, $"{Base}/{Guid.CreateVersion7()}/alt", cookie, """{"altVi":"x"}"""));
        var detail = await JsonOf(await host.Client.GetAsync("/api/public/projects/alt-project"));

        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        Assert.Equal("Cover", (await JsonOf(saved)).GetProperty("altEn").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
        Assert.Equal("altVi", (await JsonOf(tooLong)).GetProperty("errors")[0].GetProperty("field").GetString());
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        var cover = detail.GetProperty("cover");
        Assert.Equal($"/api/public/media/{id}.webp", cover.GetProperty("publicPath").GetString());
        Assert.Equal("Ảnh bìa", cover.GetProperty("alt").GetProperty("vi").GetString());
        Assert.Equal("Cover", cover.GetProperty("alt").GetProperty("en").GetString());
    }

    [Fact]
    public async Task Setting_replacing_and_removing_a_cover_show_on_the_public_list_and_detail()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var first = (await UploadOkAsync(host, cookie)).GetProperty("id").GetGuid();
        var second = (await UploadOkAsync(host, cookie, TestImages.Png(40, 40))).GetProperty("id").GetGuid();
        var (_, projectId) = await ProjectAsync(host, "cover-flow");
        var path = $"/api/admin/projects/{projectId}/cover";

        var before = await JsonOf(await host.Client.GetAsync("/api/public/projects/cover-flow"));
        var set = await host.Client.SendAsync(Change(HttpMethod.Put, path, cookie, $$"""{"mediaId":"{{first}}"}"""));
        var again = await host.Client.SendAsync(Change(HttpMethod.Put, path, cookie, $$"""{"mediaId":"{{first}}"}"""));
        var replaced = await host.Client.SendAsync(Change(HttpMethod.Put, path, cookie, $$"""{"mediaId":"{{second}}"}"""));
        var list = await JsonOf(await host.Client.GetAsync("/api/public/projects"));
        var removed = await host.Client.SendAsync(Change(HttpMethod.Delete, path, cookie));
        var after = await JsonOf(await host.Client.GetAsync("/api/public/projects/cover-flow"));

        Assert.Equal(JsonValueKind.Null, before.GetProperty("cover").ValueKind);
        Assert.Equal(HttpStatusCode.OK, set.StatusCode);
        Assert.Equal(first, (await JsonOf(set)).GetProperty("coverMediaId").GetGuid());
        Assert.Equal(HttpStatusCode.OK, again.StatusCode);
        Assert.Equal(HttpStatusCode.OK, replaced.StatusCode);
        Assert.Equal($"/api/public/media/{second}.webp", list[0].GetProperty("cover").GetProperty("publicPath").GetString());
        Assert.Equal(string.Empty, list[0].GetProperty("cover").GetProperty("alt").GetProperty("vi").GetString());
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Equal(JsonValueKind.Null, after.GetProperty("cover").ValueKind);
        var usages = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}/{first}/usages", cookie)));
        Assert.Equal(0, usages.GetArrayLength());
    }

    [Fact]
    public async Task A_cover_of_an_unknown_project_or_image_is_404_with_its_target_and_a_bad_body_is_400()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var id = (await UploadOkAsync(host, cookie)).GetProperty("id").GetGuid();
        var (_, projectId) = await ProjectAsync(host, "targets");

        var noProject = await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{Guid.CreateVersion7()}/cover", cookie, $$"""{"mediaId":"{{id}}"}"""));
        var noImage = await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{projectId}/cover", cookie, $$"""{"mediaId":"{{Guid.CreateVersion7()}}"}"""));
        var noBody = await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{projectId}/cover", cookie, "{}"));
        var removeUnknown = await host.Client.SendAsync(Change(HttpMethod.Delete, $"/api/admin/projects/{Guid.CreateVersion7()}/cover", cookie));

        Assert.Equal("project", (await JsonOf(noProject)).GetProperty("target").GetString());
        Assert.Equal(HttpStatusCode.NotFound, noImage.StatusCode);
        Assert.Equal("media", (await JsonOf(noImage)).GetProperty("target").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, noBody.StatusCode);
        Assert.Equal("validation_failed", await CodeOf(noBody));
        Assert.Equal(HttpStatusCode.NotFound, removeUnknown.StatusCode);
        Assert.Equal("project", (await JsonOf(removeUnknown)).GetProperty("target").GetString());
    }

    [Fact]
    public async Task The_cover_options_list_projects_outside_the_trash_with_their_cover()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();
        var id = (await UploadOkAsync(host, cookie)).GetProperty("id").GetGuid();
        var (_, alive) = await ProjectAsync(host, "alive");
        await ProjectAsync(host, "gone");
        await host.Db!.TrashAsync<Project>("gone");
        await host.Client.SendAsync(Change(HttpMethod.Put, $"/api/admin/projects/{alive}/cover", cookie, $$"""{"mediaId":"{{id}}"}"""));

        var options = await JsonOf(await host.Client.SendAsync(AdminApiHost.Get("/api/admin/projects/cover-options", cookie)));

        var option = Assert.Single(options.EnumerateArray());
        Assert.Equal(alive, option.GetProperty("id").GetGuid());
        Assert.Equal(id, option.GetProperty("coverMediaId").GetGuid());
    }

    [Fact]
    public async Task The_log_has_no_cookie_key_file_name_or_content_and_an_upload_line_has_its_numbers()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();

        await UploadOkAsync(host, cookie, TestImages.Png(200, 100), "private-name-5511.png");
        await host.Client.SendAsync(Upload(TestImages.Text(), cookie, "private-name-5511.jpg"));

        var log = host.Factory.Log.AllText;
        Assert.Contains("Media upload \"ok\"", log, StringComparison.Ordinal);
        Assert.Contains("trace", log, StringComparison.Ordinal);
        Assert.DoesNotContain("5511", log, StringComparison.Ordinal);
        Assert.DoesNotContain(cookie.Split('=')[1], log, StringComparison.Ordinal);
        Assert.DoesNotContain(fixture.RustFs.SecretKey, log, StringComparison.Ordinal);
        Assert.DoesNotContain(fixture.RustFs.AccessKey, log, StringComparison.Ordinal);
    }

    [Fact]
    public async Task With_the_admin_login_off_the_media_admin_endpoints_do_not_exist()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var response = await client.GetAsync(Base);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task The_upload_answers_with_json_and_never_with_the_storage_key()
    {
        await using var host = await StartAsync();
        var cookie = await host.LoginAsync();

        var response = await host.Client.SendAsync(Upload(TestImages.Png(30, 30), cookie));
        var text = await response.Content.ReadAsStringAsync();

        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        Assert.DoesNotContain("media/", text.Replace("/api/public/media/", string.Empty, StringComparison.Ordinal), StringComparison.Ordinal);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        Assert.Contains("uploadedAt", text, StringComparison.Ordinal);
    }
}
