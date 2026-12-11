using System.Net;
using System.Text;
using System.Text.Json;
using Portfolio.Application.Admin;
using Portfolio.Application.Errors;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Contact;

/// <summary>
/// The contact endpoint over real HTTP and PostgreSQL (BR1.1 to BR8.1): every code of the functional spec, the
/// order of FR2.4a, what is stored, and what is never logged.
/// </summary>
[Trait("Unit", "u1-contact-api")]
[Collection(PostgresCollection.Name)]
public sealed class ContactApiTests(PostgresFixture postgres)
{
    private const string NameMarker = "test-name-marker-7741";
    private const string EmailMarker = "marker-7741@example.test";
    private const string BodyMarker = "test-body-marker-7741 with enough words";

    private Task<ContactHost> StartAsync(Action<ApiFactory>? configure = null, bool enabled = true) =>
        ContactHost.StartAsync(postgres, configure, enabled);

    private static void AssertEmpty202(HttpResponseMessage response)
    {
        Assert.True(
            response.StatusCode == HttpStatusCode.Accepted,
            $"Expected 202 but got {(int)response.StatusCode}: {response.Content.ReadAsStringAsync().GetAwaiter().GetResult()}");
        Assert.Equal(0, response.Content.Headers.ContentLength ?? 0);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
    }

    private static async Task AssertProblemAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.Equal(code, await ContactHost.CodeOf(response));
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
    }

    [Fact]
    public async Task A_valid_message_is_202_with_no_body_and_one_row_in_the_table()
    {
        await using var host = await StartAsync();

        var response = await host.PostAsync(ContactHost.Json(name: "  test-name-1  "));

        AssertEmpty202(response);
        Assert.Equal(string.Empty, await response.Content.ReadAsStringAsync());
        Assert.Equal(1, await host.CountAsync("name = 'test-name-1' AND email = 'visitor@example.test' AND read_at IS NULL"));
        Assert.Equal(["stored"], host.Outcomes());
        Assert.Equal("test-token", Assert.Single(host.Turnstile.Calls).Token);
    }

    [Fact]
    public async Task The_row_has_no_raw_address_and_two_messages_from_one_address_have_different_hashes()
    {
        await using var host = await StartAsync();

        await host.PostValidAsync();
        await host.PostValidAsync();

        Assert.Equal(2, await host.CountAsync());
        Assert.Equal(0, await host.CountAsync($"name || email || body || ip_hash LIKE '%{ContactHost.VisitorIp}%'"));
        Assert.Equal(0, await host.CountAsync("length(ip_hash) <> 64 OR length(ip_salt) = 0"));
        Assert.Equal(2L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(DISTINCT ip_hash) FROM contact_messages"));
        Assert.Equal(2L, await postgres.ScalarAsync<long>(host.Db!.Database.Name, "SELECT count(DISTINCT ip_salt) FROM contact_messages"));
        Assert.Equal(host.Db.Clock.GetUtcNow(), await ReceivedAtAsync(host));
    }

    private async Task<DateTimeOffset> ReceivedAtAsync(ContactHost host)
    {
        var value = await postgres.ScalarAsync<DateTime>(host.Db!.Database.Name, "SELECT max(received_at) FROM contact_messages");
        return new DateTimeOffset(DateTime.SpecifyKind(value, DateTimeKind.Utc));
    }

    [Fact]
    public async Task While_the_form_is_off_every_request_is_404_before_any_check_and_nothing_is_counted()
    {
        await using var host = await StartAsync(enabled: false);

        for (var index = 0; index < 6; index++)
        {
            // A valid body, then garbage and a body over the limit: all are 404, never 400, 413 or 429.
            await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.NotFound, "not_found");
        }

        await AssertProblemAsync(await host.PostAsync("{not json"), HttpStatusCode.NotFound, "not_found");
        await AssertProblemAsync(await host.PostAsync(new string('x', 40_000)), HttpStatusCode.NotFound, "not_found");
        await AssertProblemAsync(await host.PostAsync(ContactHost.Json(), visitor: null, connection: null), HttpStatusCode.NotFound, "not_found");
        Assert.Equal(0, await host.CountAsync());
        Assert.Empty(host.Turnstile.Calls);
        Assert.All(host.Outcomes(), outcome => Assert.Equal("rejected_early", outcome));
    }

    [Fact]
    public async Task A_body_over_32_kb_is_413_and_is_not_counted_while_32_kb_exactly_is_accepted()
    {
        await using var host = await StartAsync();
        var valid = ContactHost.Json();
        var exactly = valid + new string(' ', 32 * 1024 - valid.Length);
        var over = valid + new string(' ', 32 * 1024 + 1 - valid.Length);
        Assert.Equal(32 * 1024, Encoding.UTF8.GetByteCount(exactly));

        for (var index = 0; index < 5; index++)
        {
            await AssertProblemAsync(await host.PostAsync(over), HttpStatusCode.RequestEntityTooLarge, "request_too_large");
        }

        // Five refused bodies used none of the three requests.
        AssertEmpty202(await host.PostAsync(exactly));
        AssertEmpty202(await host.PostValidAsync());
        AssertEmpty202(await host.PostValidAsync());
        await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.TooManyRequests, "rate_limited");
        Assert.Contains("rejected_early", host.Outcomes());
    }

    [Fact]
    public async Task A_body_over_the_limit_that_does_not_say_its_length_is_413_too()
    {
        await using var host = await StartAsync();
        var bytes = Encoding.UTF8.GetBytes(ContactHost.Json() + new string(' ', 40_000));

        var response = await host.Client.SendAsync(ContactHost.Request(null, content: new UnknownLengthContent(bytes)));

        await AssertProblemAsync(response, HttpStatusCode.RequestEntityTooLarge, "request_too_large");
        Assert.Equal(0, await host.CountAsync());
    }

    [Theory]
    [InlineData("{not json")]
    [InlineData("")]
    [InlineData("[]")]
    [InlineData("\"text\"")]
    [InlineData("{\"name\":\"a\",}")]
    public async Task A_body_that_is_not_a_json_object_is_400_and_is_not_counted(string json)
    {
        await using var host = await StartAsync();

        for (var index = 0; index < 5; index++)
        {
            await AssertProblemAsync(await host.PostAsync(json), HttpStatusCode.BadRequest, "bad_request");
        }

        AssertEmpty202(await host.PostValidAsync());
        AssertEmpty202(await host.PostValidAsync());
        AssertEmpty202(await host.PostValidAsync());
        await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.TooManyRequests, "rate_limited");
        Assert.All(host.Turnstile.Calls, call => Assert.Equal("test-token", call.Token));
    }

    [Fact]
    public async Task Json_of_the_wrong_shape_is_a_422_that_is_counted()
    {
        await using var host = await StartAsync();

        var response = await host.PostAsync("""{"name":5,"email":["a@b.co"],"body":null}""");

        await AssertProblemAsync(response, HttpStatusCode.UnprocessableEntity, "validation_failed");
        var errors = (await ContactHost.JsonOf(response)).GetProperty("errors").EnumerateArray()
            .Select(error => error.GetProperty("field").GetString() + ":" + error.GetProperty("code").GetString())
            .ToList();
        Assert.Equal(["name:required", "email:required", "body:required", "turnstileToken:required"], errors);
        await host.PostValidAsync();
        await host.PostValidAsync();
        await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.TooManyRequests, "rate_limited");
    }

    [Theory]
    [InlineData(null, null)]
    [InlineData(null, "not-an-address")]
    [InlineData(ContactHost.VisitorIp, null)]
    public async Task Without_a_trusted_address_the_request_is_400_untrusted_client_and_is_not_counted(string? visitor, string? connection)
    {
        await using var host = await StartAsync();
        // Case 1: no connection address at all. Case 2: the connection is not an address. Case 3: no connection.
        for (var index = 0; index < 5; index++)
        {
            var response = await host.PostAsync(ContactHost.Json(), visitor, connection);
            await AssertProblemAsync(response, HttpStatusCode.BadRequest, "untrusted_client");
        }

        Assert.Equal(0, await host.CountAsync());
        Assert.Empty(host.Turnstile.Calls);
        Assert.All(host.Outcomes(), outcome => Assert.Equal("untrusted_client", outcome));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("not-an-address")]
    [InlineData("")]
    public async Task A_trusted_proxy_without_a_usable_header_is_untrusted_and_never_one_shared_counter(string? header)
    {
        await using var host = await StartAsync();

        for (var index = 0; index < 5; index++)
        {
            var response = await host.PostAsync(ContactHost.Json(), header);
            await AssertProblemAsync(response, HttpStatusCode.BadRequest, "untrusted_client");
        }

        // The proxy address was not used as a client: real visitors behind it still pass.
        AssertEmpty202(await host.PostValidAsync("203.0.113.50"));
        AssertEmpty202(await host.PostValidAsync("203.0.113.51"));
    }

    [Fact]
    public async Task A_header_from_a_connection_that_is_not_a_trusted_proxy_is_ignored()
    {
        await using var host = await StartAsync();

        // Three different forged headers from one connection count as one client.
        AssertEmpty202(await host.PostAsync(ContactHost.Json(), "203.0.113.1", "198.51.100.4"));
        AssertEmpty202(await host.PostAsync(ContactHost.Json(), "203.0.113.2", "198.51.100.4"));
        AssertEmpty202(await host.PostAsync(ContactHost.Json(), "203.0.113.3", "198.51.100.4"));
        await AssertProblemAsync(await host.PostAsync(ContactHost.Json(), "203.0.113.4", "198.51.100.4"), HttpStatusCode.TooManyRequests, "rate_limited");
    }

    [Fact]
    public async Task The_fourth_valid_request_of_an_address_is_429_with_retry_after_and_each_address_has_its_own_count()
    {
        await using var host = await StartAsync();
        for (var index = 0; index < 3; index++)
        {
            AssertEmpty202(await host.PostValidAsync());
        }

        host.Db!.Clock.Advance(TimeSpan.FromMinutes(20));
        var fourth = await host.PostValidAsync();

        await AssertProblemAsync(fourth, HttpStatusCode.TooManyRequests, "rate_limited");
        Assert.Equal(TimeSpan.FromMinutes(40), fourth.Headers.RetryAfter?.Delta);
        Assert.Equal(3, await host.CountAsync());
        AssertEmpty202(await host.PostValidAsync("203.0.113.200"));
    }

    [Fact]
    public async Task The_window_ends_an_hour_after_the_first_request_and_the_address_can_send_again()
    {
        await using var host = await StartAsync();
        for (var index = 0; index < 3; index++)
        {
            await host.PostValidAsync();
        }

        host.Db!.Clock.Advance(TimeSpan.FromMinutes(59));
        Assert.Equal(HttpStatusCode.TooManyRequests, (await host.PostValidAsync()).StatusCode);
        host.Db.Clock.Advance(TimeSpan.FromMinutes(1));

        AssertEmpty202(await host.PostValidAsync());
        Assert.Equal(4, await host.CountAsync());
    }

    [Fact]
    public async Task An_ipv6_visitor_is_counted_by_its_64_bit_prefix()
    {
        await using var host = await StartAsync();

        AssertEmpty202(await host.PostValidAsync("2001:db8:1:2:aaaa::1"));
        AssertEmpty202(await host.PostValidAsync("2001:db8:1:2:bbbb::2"));
        AssertEmpty202(await host.PostValidAsync("2001:db8:1:2:cccc::3"));
        await AssertProblemAsync(await host.PostValidAsync("2001:db8:1:2:dddd::4"), HttpStatusCode.TooManyRequests, "rate_limited");
        AssertEmpty202(await host.PostValidAsync("2001:db8:1:3::1"));
    }

    [Fact]
    public async Task The_counter_comes_before_the_honeypot_so_a_honeypot_request_over_the_limit_is_429()
    {
        await using var host = await StartAsync();
        for (var index = 0; index < 3; index++)
        {
            await host.PostValidAsync();
        }

        var response = await host.PostAsync(ContactHost.Json(website: "http://spam.test"));

        await AssertProblemAsync(response, HttpStatusCode.TooManyRequests, "rate_limited");
    }

    [Fact]
    public async Task A_filled_honeypot_is_202_keeps_nothing_calls_nothing_even_with_wrong_fields_and_is_counted()
    {
        await using var host = await StartAsync();
        var wrong = ContactHost.Json(name: "", email: "no", body: "x", token: null, website: "http://spam.test");

        AssertEmpty202(await host.PostAsync(wrong));
        AssertEmpty202(await host.PostAsync(wrong));
        AssertEmpty202(await host.PostAsync(wrong));
        var fourth = await host.PostAsync(wrong);

        Assert.Equal(0, await host.CountAsync());
        Assert.Empty(host.Turnstile.Calls);
        await AssertProblemAsync(fourth, HttpStatusCode.TooManyRequests, "rate_limited");
        Assert.Equal(["honeypot", "honeypot", "honeypot", "rate_limited"], host.Outcomes());
    }

    [Fact]
    public async Task A_honeypot_that_is_only_blanks_is_not_a_honeypot()
    {
        await using var host = await StartAsync();

        AssertEmpty202(await host.PostAsync(ContactHost.Json(website: "   ")));

        Assert.Equal(1, await host.CountAsync());
    }

    [Fact]
    public async Task Wrong_fields_are_422_with_every_field_and_code_and_the_bot_check_is_not_called()
    {
        await using var host = await StartAsync();

        var response = await host.PostAsync(ContactHost.Json(name: "   ", email: "a@b", body: "short", token: new string('t', 2049)));

        await AssertProblemAsync(response, HttpStatusCode.UnprocessableEntity, "validation_failed");
        var errors = (await ContactHost.JsonOf(response)).GetProperty("errors").EnumerateArray()
            .Select(error => error.GetProperty("field").GetString() + ":" + error.GetProperty("code").GetString())
            .ToList();
        Assert.Equal(["name:required", "email:invalid_format", "body:too_short", "turnstileToken:too_long"], errors);
        Assert.Empty(host.Turnstile.Calls);
        Assert.Equal(0, await host.CountAsync());
        Assert.Equal(["validation_failed"], host.Outcomes());
    }

    [Fact]
    public async Task The_limits_of_the_fields_hold_at_the_edges_with_vietnamese_text()
    {
        await using var host = await StartAsync(configure: factory => factory.Settings["Contact:PermitLimit"] = "50");
        var name100 = new string('ệ', 100);
        var body5000 = string.Concat(Enumerable.Repeat("Xin chào, tôi muốn liên hệ. ", 200))[..4999] + "!";

        AssertEmpty202(await host.PostAsync(ContactHost.Json(name: name100, body: body5000, token: new string('t', 2048))));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await host.PostAsync(ContactHost.Json(name: name100 + "e"))).StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await host.PostAsync(ContactHost.Json(body: body5000 + "x"))).StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await host.PostAsync(ContactHost.Json(body: new string('b', 9)))).StatusCode);
        AssertEmpty202(await host.PostAsync(ContactHost.Json(body: new string('b', 10))));

        Assert.Equal(1, await host.CountAsync($"name = '{name100}' AND length(body) = 5000"));
    }

    [Fact]
    public async Task A_rejected_token_is_403_turnstile_failed_and_nothing_is_stored()
    {
        await using var host = await StartAsync();
        host.Turnstile.Next = TurnstileResult.Rejected;

        var response = await host.PostValidAsync();

        await AssertProblemAsync(response, HttpStatusCode.Forbidden, "turnstile_failed");
        Assert.Equal(0, await host.CountAsync());
        Assert.Equal(["turnstile_rejected"], host.Outcomes());
    }

    [Fact]
    public async Task An_unavailable_bot_check_is_503_verification_unavailable_and_the_request_stays_counted()
    {
        await using var host = await StartAsync();
        host.Turnstile.Next = TurnstileResult.Unavailable;

        for (var index = 0; index < 3; index++)
        {
            await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.ServiceUnavailable, "verification_unavailable");
        }

        await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.TooManyRequests, "rate_limited");
        Assert.Equal(0, await host.CountAsync());
        Assert.Equal(["turnstile_unavailable", "turnstile_unavailable", "turnstile_unavailable", "rate_limited"], host.Outcomes());
    }

    [Fact]
    public async Task A_full_verifier_is_503_and_gives_the_counted_request_back()
    {
        await using var host = await StartAsync();
        host.Turnstile.Next = TurnstileResult.Capacity;

        for (var index = 0; index < 6; index++)
        {
            await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.ServiceUnavailable, "verification_unavailable");
        }

        host.Turnstile.Next = TurnstileResult.Passed;
        for (var index = 0; index < 3; index++)
        {
            AssertEmpty202(await host.PostValidAsync());
        }

        await AssertProblemAsync(await host.PostValidAsync(), HttpStatusCode.TooManyRequests, "rate_limited");
        Assert.Contains("turnstile_capacity", host.Outcomes());
    }

    [Fact]
    public async Task The_address_of_the_visitor_is_never_sent_to_the_bot_check()
    {
        await using var host = await StartAsync();

        await host.PostValidAsync();

        var call = Assert.Single(host.Turnstile.Calls);
        Assert.Null(call.RemoteIp);
    }

    [Fact]
    public async Task A_failed_write_is_503_storage_unavailable_and_leaves_no_row()
    {
        await using var host = await StartAsync();
        await postgres.ExecuteAsAdminAsync("DROP TABLE contact_messages", host.Db!.Database.Name);

        var response = await host.PostAsync(ContactHost.Json(name: NameMarker, email: EmailMarker, body: BodyMarker));

        await AssertProblemAsync(response, HttpStatusCode.ServiceUnavailable, "storage_unavailable");
        var text = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("contact_messages", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Npgsql", text, StringComparison.Ordinal);
        Assert.Equal(["storage_unavailable"], host.Outcomes());
        AssertNoPersonalData(host);
    }

    [Fact]
    public async Task No_name_email_text_or_address_reaches_the_log_for_any_outcome()
    {
        await using var host = await StartAsync();
        var json = ContactHost.Json(name: NameMarker, email: EmailMarker, body: BodyMarker, token: "token-marker-7741");

        await host.PostAsync(json, visitor: "203.0.113.77");
        await host.PostAsync(ContactHost.Json(name: NameMarker, email: "not-an-email-7741", body: BodyMarker), visitor: "203.0.113.78");
        await host.PostAsync(ContactHost.Json(name: NameMarker, email: EmailMarker, body: BodyMarker, website: "http://spam-marker-7741.test"), visitor: "203.0.113.79");
        await host.PostAsync("{" + NameMarker + ": broken", visitor: "203.0.113.80");
        await host.PostAsync(NameMarker + new string(' ', 40_000), visitor: "203.0.113.81");
        host.Turnstile.Next = TurnstileResult.Rejected;
        await host.PostAsync(json, visitor: "203.0.113.82");
        host.Turnstile.Next = TurnstileResult.Unavailable;
        await host.PostAsync(json, visitor: "203.0.113.83");
        for (var index = 0; index < 4; index++)
        {
            await host.PostAsync(json, visitor: "203.0.113.84");
        }

        AssertNoPersonalData(host);
        Assert.Contains("stored", host.Outcomes());
        Assert.Contains("rate_limited", host.Outcomes());
    }

    private static void AssertNoPersonalData(ContactHost host)
    {
        var log = host.Factory.Log.AllText;
        Assert.NotEmpty(host.Factory.Log.Events);
        foreach (var marker in new[] { NameMarker, EmailMarker, "marker-7741", "token-marker-7741", "spam-marker-7741", "203.0.113.7", "203.0.113.8" })
        {
            Assert.DoesNotContain(marker, log, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task Every_error_code_of_the_endpoint_is_in_the_list_of_codes_and_the_new_ones_appear()
    {
        await using var host = await StartAsync();
        var codes = new HashSet<string>();

        codes.Add((await ContactHost.CodeOf(await host.PostAsync("{broken")))!);
        codes.Add((await ContactHost.CodeOf(await host.PostAsync(ContactHost.Json(), null, null)))!);
        codes.Add((await ContactHost.CodeOf(await host.PostAsync(ContactHost.Json(email: "a@b"))))!);
        codes.Add((await ContactHost.CodeOf(await host.PostAsync(new string('x', 40_000))))!);
        host.Turnstile.Next = TurnstileResult.Rejected;
        codes.Add((await ContactHost.CodeOf(await host.PostValidAsync("203.0.113.21")))!);
        host.Turnstile.Next = TurnstileResult.Unavailable;
        codes.Add((await ContactHost.CodeOf(await host.PostValidAsync("203.0.113.22")))!);
        host.Turnstile.Next = TurnstileResult.Passed;
        await postgres.ExecuteAsAdminAsync("DROP TABLE contact_messages", host.Db!.Database.Name);
        codes.Add((await ContactHost.CodeOf(await host.PostValidAsync("203.0.113.23")))!);
        for (var index = 0; index < 4; index++)
        {
            await host.PostValidAsync("203.0.113.24");
        }

        codes.Add((await ContactHost.CodeOf(await host.PostValidAsync("203.0.113.24")))!);

        Assert.All(codes, code => Assert.Contains(code, ErrorCodes.All));
        Assert.True(codes.IsSupersetOf(["bad_request", "untrusted_client", "validation_failed", "request_too_large", "turnstile_failed", "verification_unavailable", "storage_unavailable", "rate_limited"]));
    }

    [Fact]
    public async Task The_document_lists_the_endpoint_with_its_name_and_the_listed_answers()
    {
        await using var host = await StartAsync();

        var text = await host.Client.GetStringAsync("/openapi/v1.json");

        using var document = JsonDocument.Parse(text);
        var post = document.RootElement.GetProperty("paths").GetProperty("/api/public/contact").GetProperty("post");
        Assert.Equal("submitContact", post.GetProperty("operationId").GetString());
        var statuses = post.GetProperty("responses").EnumerateObject().Select(property => property.Name).ToList();
        Assert.Subset(statuses.ToHashSet(), new HashSet<string> { "202", "400", "403", "404", "413", "422", "429", "503" });
        Assert.True(post.TryGetProperty("requestBody", out _));
    }

    private sealed class UnknownLengthContent(byte[] bytes) : HttpContent
    {
        protected override Task SerializeToStreamAsync(Stream stream, TransportContext? context) =>
            stream.WriteAsync(bytes).AsTask();

        protected override bool TryComputeLength(out long length)
        {
            length = 0;
            return false;
        }
    }
}
