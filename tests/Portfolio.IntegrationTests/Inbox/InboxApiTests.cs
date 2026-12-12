using System.Net;
using System.Text.Json;
using Portfolio.Domain.Contact;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Inbox;

/// <summary>
/// <c>/api/admin/messages*</c> in the real API with the admin login on (BR1 to BR6, NFR1, NFR10). The
/// personal data are made up strings that are easy to find in a log.
/// </summary>
[Trait("Unit", "u2-admin-inbox")]
[Collection(PostgresCollection.Name)]
public sealed class InboxApiTests(PostgresFixture postgres)
{
    private const string Base = "/api/admin/messages";
    private const string Name = "private-name-7731";
    private const string Email = "private-7731@example.test";
    private const string Body = "private-body-7731 <img src=x onerror=alert(1)>\n\nsecond line";

    private static ContactMessage Message(int minutesAgo = 0) =>
        InboxData.Message(ContentDb.Start.AddMinutes(-minutesAgo), Name, Body, Email);

    private static HttpRequestMessage Change(HttpMethod method, string path, string? cookie, bool signal = true, string? origin = AdminApiHost.AllowedOrigin)
    {
        var request = AdminApiHost.Post(path, null, signal, origin, cookie);
        request.Method = method;
        return request;
    }

    private static IEnumerable<HttpRequestMessage> Every(Guid id, string? cookie) =>
    [
        AdminApiHost.Get(Base, cookie),
        AdminApiHost.Get($"{Base}/unread-count", cookie),
        AdminApiHost.Get($"{Base}/{id}", cookie),
        Change(HttpMethod.Post, $"{Base}/{id}/read", cookie),
        Change(HttpMethod.Post, $"{Base}/{id}/unread", cookie),
        Change(HttpMethod.Delete, $"{Base}/{id}", cookie),
    ];

    private static async Task<string?> CodeOf(HttpResponseMessage response) =>
        (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString();

    private static async Task<int> UnreadAsync(AdminApiHost host, string cookie) =>
        (await AdminApiHost.JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}/unread-count", cookie))))
            .GetProperty("count").GetInt32();

    private static string[] Properties(JsonElement element) =>
        element.EnumerateObject().Select(property => property.Name).ToArray();

    [Fact]
    public async Task Without_a_session_every_endpoint_answers_401_and_changes_nothing()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var message = await host.Db!.SaveAsync(Message());

        foreach (var (cookie, code) in new[] { ((string?)null, "unauthenticated"), ("pf_session=not-a-session", "session_expired") })
        {
            foreach (var request in Every(message.Id, cookie))
            {
                var response = await host.Client.SendAsync(request);

                Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
                Assert.Equal(code, await CodeOf(response));
                Assert.DoesNotContain("private-", await response.Content.ReadAsStringAsync(), StringComparison.Ordinal);
            }
        }

        Assert.Equal(1, await postgres.ScalarAsync<long>(host.Db.Database.Name, "SELECT count(*) FROM contact_messages WHERE read_at IS NULL"));
    }

    [Fact]
    public async Task A_change_without_the_csrf_header_or_from_another_origin_or_too_large_is_refused()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();
        var message = await host.Db!.SaveAsync(Message());

        foreach (var (method, path) in new[]
        {
            (HttpMethod.Post, $"{Base}/{message.Id}/read"),
            (HttpMethod.Post, $"{Base}/{message.Id}/unread"),
            (HttpMethod.Delete, $"{Base}/{message.Id}"),
        })
        {
            foreach (var request in new[]
            {
                Change(method, path, cookie, signal: false),
                Change(method, path, cookie, origin: "https://evil.example.test"),
                Change(method, path, cookie, origin: null),
            })
            {
                var response = await host.Client.SendAsync(request);

                Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
                Assert.Equal("forbidden", await CodeOf(response));
            }

            var large = Change(method, path, cookie);
            large.Content = new StringContent(new string('x', 4097));
            var tooLarge = await host.Client.SendAsync(large);

            Assert.Equal(HttpStatusCode.RequestEntityTooLarge, tooLarge.StatusCode);
            Assert.Equal("request_too_large", await CodeOf(tooLarge));
        }

        Assert.Equal(1, await postgres.ScalarAsync<long>(host.Db.Database.Name, "SELECT count(*) FROM contact_messages WHERE read_at IS NULL"));
    }

    [Fact]
    public async Task The_list_and_the_detail_have_the_fields_of_the_contract_and_nothing_else()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();
        for (var minute = 0; minute < 21; minute++)
        {
            await host.Db!.SaveAsync(Message(minute));
        }

        var first = await host.Client.SendAsync(AdminApiHost.Get(Base, cookie));
        var second = await AdminApiHost.JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}?page=2", cookie)));
        var page = await AdminApiHost.JsonOf(first);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.True(first.Headers.CacheControl!.NoStore);
        Assert.Equal(["items", "page", "pageSize", "total"], Properties(page));
        Assert.Equal((1, 20, 21), (page.GetProperty("page").GetInt32(), page.GetProperty("pageSize").GetInt32(), page.GetProperty("total").GetInt32()));
        Assert.Equal(20, page.GetProperty("items").GetArrayLength());
        Assert.Equal(1, second.GetProperty("items").GetArrayLength());
        var row = page.GetProperty("items")[0];
        Assert.Equal(["id", "name", "excerpt", "receivedAt", "read"], Properties(row));
        Assert.Equal("private-body-7731 <img src=x onerror=alert(1)> second line", row.GetProperty("excerpt").GetString());
        Assert.DoesNotContain(Email, await first.Content.ReadAsStringAsync(), StringComparison.Ordinal);

        var id = row.GetProperty("id").GetGuid();
        var detail = await AdminApiHost.JsonOf(await host.Client.SendAsync(AdminApiHost.Get($"{Base}/{id}", cookie)));

        Assert.Equal(["id", "name", "email", "body", "receivedAt", "read"], Properties(detail));
        Assert.Equal(Body, detail.GetProperty("body").GetString());
        Assert.Equal(Email, detail.GetProperty("email").GetString());
        Assert.False(detail.GetProperty("read").GetBoolean());
        // Reading did not mark it (BR3.1).
        Assert.Equal(21, await UnreadAsync(host, cookie));
    }

    [Fact]
    public async Task A_page_that_is_not_a_whole_number_from_1_is_422_and_a_huge_one_is_empty()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();
        await host.Db!.SaveAsync(Message());

        foreach (var query in new[] { "page=0", "page=-1", "page=abc", "page=1.5", "page=", "page", "page=1&page=2" })
        {
            var response = await host.Client.SendAsync(AdminApiHost.Get($"{Base}?{query}", cookie));

            Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
            Assert.Equal("validation_failed", await CodeOf(response));
        }

        foreach (var number in new[] { "2", "200000000", "2147483647", "99999999999999999999" })
        {
            var response = await host.Client.SendAsync(AdminApiHost.Get($"{Base}?page={number}", cookie));
            var page = await AdminApiHost.JsonOf(response);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal(0, page.GetProperty("items").GetArrayLength());
            Assert.Equal(1, page.GetProperty("total").GetInt32());
        }
    }

    [Fact]
    public async Task Marking_and_deleting_answer_204_repeat_safely_and_404_for_a_message_that_is_not_there()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();
        var message = await host.Db!.SaveAsync(Message());
        var path = $"{Base}/{message.Id}";

        async Task<HttpStatusCode> SendAsync(HttpMethod method, string target) =>
            (await host.Client.SendAsync(Change(method, target, cookie))).StatusCode;

        Assert.Equal(HttpStatusCode.NoContent, await SendAsync(HttpMethod.Post, $"{path}/read"));
        Assert.Equal(HttpStatusCode.NoContent, await SendAsync(HttpMethod.Post, $"{path}/read"));
        Assert.Equal(0, await UnreadAsync(host, cookie));
        Assert.Equal(HttpStatusCode.NoContent, await SendAsync(HttpMethod.Post, $"{path}/unread"));
        Assert.Equal(HttpStatusCode.NoContent, await SendAsync(HttpMethod.Post, $"{path}/unread"));
        Assert.Equal(1, await UnreadAsync(host, cookie));
        Assert.Equal(HttpStatusCode.NoContent, await SendAsync(HttpMethod.Delete, path));
        Assert.Equal(0, await UnreadAsync(host, cookie));

        foreach (var request in new[]
        {
            AdminApiHost.Get(path, cookie),
            Change(HttpMethod.Post, $"{path}/read", cookie),
            Change(HttpMethod.Post, $"{path}/unread", cookie),
            Change(HttpMethod.Delete, path, cookie),
            AdminApiHost.Get($"{Base}/not-an-id", cookie),
        })
        {
            var response = await host.Client.SendAsync(request);

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            Assert.Equal("not_found", await CodeOf(response));
        }
    }

    [Fact]
    public async Task A_database_failure_is_503_storage_unavailable_and_the_log_holds_no_data()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();
        var message = await host.Db!.SaveAsync(Message());
        // The session still works; only the table of the messages is gone.
        await postgres.ExecuteAsAdminAsync("ALTER TABLE contact_messages RENAME TO contact_messages_gone", host.Db.Database.Name);

        foreach (var request in Every(message.Id, cookie))
        {
            var response = await host.Client.SendAsync(request);

            Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
            Assert.Equal("storage_unavailable", await CodeOf(response));
        }

        var log = host.Factory.Log.AllText;
        Assert.Contains("42P01", log, StringComparison.Ordinal);
        Assert.Contains($"Contact message deletion: {message.Id} \"failed\"", log, StringComparison.Ordinal);
        Assert.DoesNotContain("private-", log, StringComparison.Ordinal);
        Assert.DoesNotContain("contact_messages", log, StringComparison.Ordinal);
    }

    [Fact]
    public async Task No_name_email_text_or_hash_reaches_the_log_and_a_deletion_is_logged_with_its_id()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();
        var message = await host.Db!.SaveAsync(Message());

        foreach (var request in Every(message.Id, cookie))
        {
            Assert.True((await host.Client.SendAsync(request)).IsSuccessStatusCode);
        }

        await host.Client.SendAsync(Change(HttpMethod.Delete, $"{Base}/{message.Id}", cookie));

        var log = host.Factory.Log.AllText;
        Assert.Contains($"Contact message deletion: {message.Id} \"deleted\"", log, StringComparison.Ordinal);
        Assert.Contains($"Contact message deletion: {message.Id} \"not_found\"", log, StringComparison.Ordinal);
        Assert.DoesNotContain("private-", log, StringComparison.Ordinal);
        Assert.DoesNotContain(InboxData.Hash, log, StringComparison.Ordinal);
    }

    [Fact]
    public async Task With_the_admin_login_off_the_inbox_does_not_exist()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var response = await client.GetAsync(Base);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
