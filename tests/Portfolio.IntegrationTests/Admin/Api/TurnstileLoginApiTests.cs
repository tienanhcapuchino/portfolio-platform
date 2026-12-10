using System.Net;
using System.Text;
using System.Text.Json;
using Portfolio.Api.Admin;
using Portfolio.Application.Admin;
using Portfolio.Application.Configuration;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Api;

/// <summary>The bot check of step 1 of the login over real HTTP and PostgreSQL (BR32, NFR1.29 to NFR1.33).</summary>
[Trait("Unit", "u4-admin-shell")]
[Collection(PostgresCollection.Name)]
public sealed class TurnstileLoginApiTests(PostgresFixture postgres)
{
    private const string LoginPath = "/api/admin/auth/login";
    private const string StartPath = "/api/admin/auth/2fa/setup/start";
    private const string WrongPassword = "marker-wrong-password-2207";

    private async Task<int> CounterAsync(AdminApiHost host) =>
        await postgres.ScalarAsync<int>(host.Db!.Database.Name, "SELECT failed_attempts FROM admin_account");

    private async Task<long> CountAsync(AdminApiHost host, string table) =>
        await postgres.ScalarAsync<long>(host.Db!.Database.Name, $"SELECT count(*) FROM {table}");

    private static async Task AssertTurnstileFailedAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        Assert.Equal("turnstile_failed", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
        Assert.Null(AdminApiHost.SetCookie(response));
        Assert.Null(AdminApiHost.PendingSetCookie(response));
    }

    [Fact]
    public async Task A_token_the_check_accepts_goes_on_to_step_two_and_the_verifier_gets_the_token()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("setup", (await AdminApiHost.JsonOf(response)).GetProperty("next").GetString());
        Assert.Equal(AdminApiHost.TurnstileToken, Assert.Single(host.Turnstile.Calls).Token);
    }

    [Fact]
    public async Task The_verifier_gets_the_trusted_client_address_and_none_from_a_forged_header()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var trusted = AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: WrongPassword));
        trusted.Headers.Add(ApiFactory.ConnectionAddressHeader, "172.30.0.10");
        trusted.Headers.Add("CF-Connecting-IP", "203.0.113.9");
        var forged = AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: WrongPassword));
        forged.Headers.Add(ApiFactory.ConnectionAddressHeader, "198.51.100.4");
        forged.Headers.Add("CF-Connecting-IP", "203.0.113.9");
        await host.Client.SendAsync(trusted);
        await host.Client.SendAsync(forged);

        Assert.Equal("203.0.113.9", host.Turnstile.Calls[0].RemoteIp);
        Assert.Equal("198.51.100.4", host.Turnstile.Calls[1].RemoteIp);
    }

    [Theory]
    [InlineData(TurnstileResult.Rejected)]
    [InlineData(TurnstileResult.Unavailable)]
    public async Task A_refused_or_unavailable_check_is_403_turnstile_failed_and_counts_nothing(TurnstileResult result)
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var first = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        var ticket = AdminApiHost.PendingPair(first)!;
        var pendingBefore = await CountAsync(host, "pending_logins");
        var eventsBefore = await CountAsync(host, "security_events");
        host.Turnstile.Next = result;

        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: WrongPassword), cookie: ticket));

        await AssertTurnstileFailedAsync(response);
        Assert.Equal(0, await CounterAsync(host));
        Assert.Equal(eventsBefore, await CountAsync(host, "security_events"));
        Assert.Equal(pendingBefore, await CountAsync(host, "pending_logins"));

        // The ticket of the earlier login still works: the refusal did not clear it.
        host.Turnstile.Next = TurnstileResult.Passed;
        var started = await host.Client.SendAsync(AdminApiHost.Post(StartPath, null, cookie: ticket));
        Assert.Equal(HttpStatusCode.OK, started.StatusCode);
    }

    [Fact]
    public async Task The_checks_of_the_input_come_before_the_bot_check()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        host.Turnstile.Next = TurnstileResult.Rejected;

        var noSignal = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(), signal: false));
        var malformed = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, "{not json"));
        var invalid = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(email: "not-an-email")));
        var tooLarge = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: new string('x', 17000))));

        Assert.Equal("forbidden", (await AdminApiHost.JsonOf(noSignal)).GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, malformed.StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, invalid.StatusCode);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, tooLarge.StatusCode);
        Assert.Empty(host.Turnstile.Calls);
    }

    [Fact]
    public async Task The_bot_check_comes_before_the_lock_gate_and_the_hashing()
    {
        await using var host = await AdminApiHost.StartAsync(postgres, factory => factory.Settings.Remove(AdminAuthSettings.MaxFailedAttemptsKey));
        for (var wrong = 1; wrong <= 5; wrong++)
        {
            await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: WrongPassword)));
        }

        host.Turnstile.Next = TurnstileResult.Rejected;
        var refused = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        host.Turnstile.Next = TurnstileResult.Passed;
        var locked = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));

        await AssertTurnstileFailedAsync(refused);
        Assert.Equal(HttpStatusCode.Locked, locked.StatusCode);
        Assert.Equal(5, await CounterAsync(host));
    }

    [Fact]
    public async Task A_wrong_password_with_a_refused_token_is_not_counted()
    {
        await using var host = await AdminApiHost.StartAsync(postgres, factory => factory.Settings.Remove(AdminAuthSettings.MaxFailedAttemptsKey));
        var eventsBefore = await CountAsync(host, "security_events");
        host.Turnstile.Next = TurnstileResult.Rejected;

        for (var attempt = 1; attempt <= 8; attempt++)
        {
            await AssertTurnstileFailedAsync(await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: WrongPassword))));
        }

        Assert.Equal(0, await CounterAsync(host));
        Assert.Equal(eventsBefore, await CountAsync(host, "security_events"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task A_missing_or_empty_token_is_403_without_a_call_to_the_check(string? token)
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(turnstileToken: token)));

        await AssertTurnstileFailedAsync(response);
        Assert.Empty(host.Turnstile.Calls);
    }

    [Fact]
    public async Task A_token_that_is_not_a_string_is_403()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var body = JsonSerializer.Serialize(new { email = AdminApiHost.Email, password = AdminApiHost.Password, turnstileToken = 12345 });

        await AssertTurnstileFailedAsync(await host.Client.SendAsync(AdminApiHost.Post(LoginPath, body)));
        Assert.Empty(host.Turnstile.Calls);
    }

    [Fact]
    public async Task A_token_of_2048_characters_goes_to_the_check_and_one_of_2049_is_403()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var edge = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(turnstileToken: new string('t', 2048))));
        var over = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(turnstileToken: new string('t', 2049))));

        Assert.Equal(HttpStatusCode.OK, edge.StatusCode);
        await AssertTurnstileFailedAsync(over);
        Assert.Single(host.Turnstile.Calls);
    }

    [Fact]
    public async Task The_login_reads_a_body_of_exactly_16_kb_and_refuses_one_byte_more_with_413()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var exact = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, BodyOf(AdminApiHost.LoginBody(), AdminApiLimit)));
        var over = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, BodyOf(AdminApiHost.LoginBody(), AdminApiLimit + 1)));

        Assert.Equal(HttpStatusCode.OK, exact.StatusCode);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, over.StatusCode);
        Assert.Equal("request_too_large", (await AdminApiHost.JsonOf(over)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task The_other_admin_endpoints_keep_the_4_kb_limit()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var ticket = AdminApiHost.PendingPair(await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody())))!;

        var over = await host.Client.SendAsync(AdminApiHost.Post(
            "/api/admin/auth/2fa/verify",
            BodyOf("""{"kind":"totp","code":"000000"}""", AdminRequestFilter.DefaultMaxBodyBytes + 1),
            cookie: ticket));

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, over.StatusCode);
        Assert.Equal(4096, AdminRequestFilter.DefaultMaxBodyBytes);
        Assert.Equal(16384, AdminAuthEndpoints.LoginMaxBodyBytes);
    }

    [Fact]
    public async Task The_second_step_and_the_setup_ask_for_no_token()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        await host.LoginAsync();
        host.Db!.Clock.Advance(TimeSpan.FromSeconds(120));
        await host.LoginAsync();

        // Two logins: only the two password steps reached the check; setup and verify did not.
        Assert.Equal(2, host.Turnstile.Calls.Count);
    }

    [Fact]
    public async Task With_the_check_off_in_development_the_login_ignores_the_token_from_the_start()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using var factory = new ApiFactory { Environment = "Development", Clock = db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        factory.Settings[AdminAuthSettings.EnabledKey] = "true";
        factory.Settings[AdminAuthSettings.AllowedOriginKey] = AdminApiHost.AllowedOrigin;
        factory.Settings[AdminAuthSettings.EncryptionKeyKey] = AdminApiHost.NewEncryptionKey();
        factory.Settings[TurnstileSettings.EnabledKey] = "false";
        var fake = new FakeTurnstileVerifier { Next = TurnstileResult.Rejected };
        factory.TurnstileVerifier = fake;
        using var client = factory.CreateClient();

        // No account exists: 401 means the check did not stand in the way, and without any token field at all.
        var response = await client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(turnstileToken: null)));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Empty(fake.Calls);
    }

    [Fact]
    public void Production_does_not_start_with_the_login_on_and_a_key_missing()
    {
        using var factory = ProductionFactory(secret: null, site: "0x4-site-key-marker");

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        var configuration = error as ConfigurationException ?? error.InnerException as ConfigurationException;
        Assert.NotNull(configuration);
        Assert.Contains("Turnstile__SecretKey", configuration.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("0x4-site-key-marker", configuration.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void Production_does_not_start_without_the_site_key_or_with_a_published_test_secret()
    {
        using var withoutSite = ProductionFactory(secret: "0x4-secret-key-marker", site: null);
        using var withTestKey = ProductionFactory(secret: TurnstileSettings.PublishedTestSecretKeys[0], site: "0x4-site-key-marker");

        var noSite = Assert.ThrowsAny<Exception>(() => withoutSite.CreateClient());
        var testKey = Assert.ThrowsAny<Exception>(() => withTestKey.CreateClient());

        Assert.Contains("Turnstile__SiteKey", (noSite as ConfigurationException ?? noSite.InnerException as ConfigurationException)!.Message, StringComparison.Ordinal);
        var testKeyMessage = (testKey as ConfigurationException ?? testKey.InnerException as ConfigurationException)!.Message;
        Assert.Contains("Turnstile__SecretKey", testKeyMessage, StringComparison.Ordinal);
        Assert.DoesNotContain(TurnstileSettings.PublishedTestSecretKeys[0], testKeyMessage, StringComparison.Ordinal);
    }

    [Fact]
    public void Production_does_not_start_with_the_check_turned_off()
    {
        using var factory = ProductionFactory(secret: "0x4-secret-key-marker", site: "0x4-site-key-marker", enabled: "false");

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        var configuration = error as ConfigurationException ?? error.InnerException as ConfigurationException;
        Assert.NotNull(configuration);
        Assert.Contains("Turnstile__Enabled", configuration.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void Production_starts_with_both_keys_and_no_key_text_appears_in_the_log()
    {
        using var factory = ProductionFactory(secret: "0x4-secret-key-marker", site: "0x4-site-key-marker");

        using var client = factory.CreateClient();

        Assert.DoesNotContain(
            factory.Log.Events,
            logEvent => logEvent.RenderMessage().Contains("0x4-secret-key-marker", StringComparison.Ordinal));
    }

    private const int AdminApiLimit = AdminAuthEndpoints.LoginMaxBodyBytes;

    /// <summary>The JSON of <paramref name="json"/> with a padding field so that the body is exactly <paramref name="bytes"/> bytes.</summary>
    private static string BodyOf(string json, int bytes)
    {
        const string Start = ",\"pad\":\"";
        const string End = "\"}";
        var head = json[..^1] + Start;
        var padding = bytes - Encoding.UTF8.GetByteCount(head) - End.Length;
        Assert.True(padding > 0);
        return head + new string('p', padding) + End;
    }

    private static ApiFactory ProductionFactory(string? secret, string? site, string enabled = "true")
    {
        var factory = new ApiFactory { Environment = "Production" };
        factory.Settings[AdminAuthSettings.EnabledKey] = "true";
        factory.Settings[AdminAuthSettings.AllowedOriginKey] = AdminApiHost.AllowedOrigin;
        factory.Settings[AdminAuthSettings.EncryptionKeyKey] = AdminApiHost.NewEncryptionKey();
        factory.Settings[TurnstileSettings.EnabledKey] = enabled;
        if (secret is not null)
        {
            factory.Settings[TurnstileSettings.SecretKeyKey] = secret;
        }

        if (site is not null)
        {
            factory.Settings[TurnstileSettings.SiteKeyKey] = site;
        }

        return factory;
    }
}
