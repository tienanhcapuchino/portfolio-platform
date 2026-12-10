using System.Net;
using System.Text.Json;
using Portfolio.Application.Admin;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Api;

/// <summary>The lockout (423) and the rate limit (429) of the five login endpoints, over real HTTP and PostgreSQL (BR20 to BR25, NFR1.21 to NFR1.28).</summary>
[Trait("Unit", "u3-lockout-limits")]
[Collection(PostgresCollection.Name)]
public sealed class LockoutApiTests(PostgresFixture postgres)
{
    private const string LoginPath = "/api/admin/auth/login";
    private const string VerifyPath = "/api/admin/auth/2fa/verify";
    private const string StartPath = "/api/admin/auth/2fa/setup/start";
    private const string ConfirmPath = "/api/admin/auth/2fa/setup/confirm";
    private const string CompletePath = "/api/admin/auth/2fa/setup/complete";

    // Marker values: none of them may appear in a log line or in the security trail.
    private const string WrongPasswordMarker = "marker-wrong-password-4f9a";
    private const string UnknownEmailMarker = "marker.unknown.email@example.test";

    private static string TotpBody(string code) => JsonSerializer.Serialize(new { kind = "totp", code });

    private static string RecoveryBody(string code) => JsonSerializer.Serialize(new { kind = "recovery", code });

    /// <summary>A host with the real defaults of the lockout (5 attempts, 60 minutes) and a rate limit that stays out of the way.</summary>
    private Task<AdminApiHost> StartLockableAsync() =>
        AdminApiHost.StartAsync(postgres, factory => factory.Settings.Remove(AdminAuthSettings.MaxFailedAttemptsKey));

    private static async Task<HttpResponseMessage> WrongLoginAsync(AdminApiHost host, string password = WrongPasswordMarker) =>
        await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: password)));

    private static async Task<string> NewTicketAsync(AdminApiHost host)
    {
        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return AdminApiHost.PendingPair(response)!;
    }

    private static async Task AssertLockedAsync(HttpResponseMessage response, int expectedRetryAfter = 3600)
    {
        Assert.Equal(HttpStatusCode.Locked, response.StatusCode);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        Assert.Equal(expectedRetryAfter.ToString(System.Globalization.CultureInfo.InvariantCulture), Assert.Single(response.Headers.GetValues("Retry-After")));
        var cleared = AdminApiHost.PendingSetCookie(response);
        Assert.NotNull(cleared);
        Assert.StartsWith("pf_pending=;", cleared, StringComparison.Ordinal);
        Assert.Contains("max-age=0", cleared, StringComparison.OrdinalIgnoreCase);
        Assert.Null(AdminApiHost.SetCookie(response));

        var body = await AdminApiHost.JsonOf(response);
        Assert.Equal("account_locked", body.GetProperty("code").GetString());
        // No email, count, time or reason in the body (NFR1.23).
        var text = body.GetRawText();
        Assert.DoesNotContain("@", text, StringComparison.Ordinal);
        Assert.DoesNotContain("attempt", text, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("until", text, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task The_fifth_wrong_password_is_423_with_retry_after_and_the_four_before_are_401()
    {
        await using var host = await StartLockableAsync();

        for (var wrong = 1; wrong <= 4; wrong++)
        {
            var response = await WrongLoginAsync(host);
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }

        await AssertLockedAsync(await WrongLoginAsync(host));
        Assert.Equal(1, await EventCountAsync(host, "account_locked"));
    }

    [Fact]
    public async Task A_right_password_while_locked_is_still_423_and_nothing_changes()
    {
        await using var host = await StartLockableAsync();
        for (var wrong = 1; wrong <= 5; wrong++)
        {
            await WrongLoginAsync(host);
        }

        var right = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        var otherEmail = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(email: UnknownEmailMarker)));

        await AssertLockedAsync(right);
        await AssertLockedAsync(otherEmail);
        Assert.Equal(5, await CounterAsync(host));
        Assert.Equal(0, await CountAsync(host, "pending_logins"));
    }

    [Fact]
    public async Task A_lockout_ends_by_itself_and_retry_after_counts_down()
    {
        await using var host = await StartLockableAsync();
        for (var wrong = 1; wrong <= 5; wrong++)
        {
            await WrongLoginAsync(host);
        }

        host.Db!.Clock.Advance(TimeSpan.FromMinutes(30) + TimeSpan.FromMilliseconds(500));
        await AssertLockedAsync(await WrongLoginAsync(host), expectedRetryAfter: 1800);

        host.Db.Clock.Advance(TimeSpan.FromMinutes(30));
        var after = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        Assert.Equal(HttpStatusCode.OK, after.StatusCode);
        Assert.Equal(5, await CounterAsync(host));
    }

    [Fact]
    public async Task Five_wrong_app_codes_lock_and_the_ticket_cookie_is_cleared_and_a_late_request_is_423_not_401()
    {
        await using var host = await StartLockableAsync();
        await host.LoginAsync();
        host.Db!.Clock.Advance(TimeSpan.FromSeconds(60));
        var ticket = await NewTicketAsync(host);

        for (var wrong = 1; wrong <= 4; wrong++)
        {
            var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(WrongTotp(host)), cookie: ticket));
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
            Assert.Null(AdminApiHost.PendingSetCookie(response));
        }

        await AssertLockedAsync(await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(WrongTotp(host)), cookie: ticket)));

        // The old cookie names a ticket that is gone; a right code is 423 and never session_expired.
        await AssertLockedAsync(await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()), cookie: ticket)));
        await AssertLockedAsync(await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()))));
        Assert.Equal(1, await EventCountAsync(host, "account_locked"));
    }

    [Fact]
    public async Task Five_wrong_recovery_codes_lock()
    {
        await using var host = await StartLockableAsync();
        await host.LoginAsync();
        host.Db!.Clock.Advance(TimeSpan.FromSeconds(60));
        var ticket = await NewTicketAsync(host);

        for (var wrong = 1; wrong <= 4; wrong++)
        {
            var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody("ABCDE-FGHJK"), cookie: ticket));
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }

        await AssertLockedAsync(await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody("ABCDE-FGHJK"), cookie: ticket)));
        var right = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody(host.RecoveryCodes[0]), cookie: ticket));
        await AssertLockedAsync(right);
    }

    [Fact]
    public async Task The_setup_steps_answer_423_while_locked_and_a_wrong_confirm_code_counts()
    {
        await using var host = await StartLockableAsync();
        var first = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        var ticket = AdminApiHost.PendingPair(first)!;
        Assert.Equal(HttpStatusCode.OK, (await host.Client.SendAsync(AdminApiHost.Post(StartPath, null, cookie: ticket))).StatusCode);

        for (var wrong = 1; wrong <= 4; wrong++)
        {
            var response = await host.Client.SendAsync(AdminApiHost.Post(ConfirmPath, JsonSerializer.Serialize(new { code = "000000" }), cookie: ticket));
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }

        await AssertLockedAsync(await host.Client.SendAsync(AdminApiHost.Post(ConfirmPath, JsonSerializer.Serialize(new { code = "000000" }), cookie: ticket)));
        await AssertLockedAsync(await host.Client.SendAsync(AdminApiHost.Post(StartPath, null, cookie: ticket)));
        await AssertLockedAsync(await host.Client.SendAsync(AdminApiHost.Post(CompletePath, JsonSerializer.Serialize(new { acknowledged = true }), cookie: ticket)));
    }

    [Fact]
    public async Task An_unknown_email_is_a_401_like_a_wrong_password_and_counts_against_the_account()
    {
        await using var host = await StartLockableAsync();

        var unknown = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(email: UnknownEmailMarker)));
        var wrong = await WrongLoginAsync(host);

        Assert.Equal(HttpStatusCode.Unauthorized, unknown.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal(2, await CounterAsync(host));
    }

    [Fact]
    public async Task With_no_account_a_wrong_login_is_401_and_nothing_is_locked()
    {
        var db = await Content.ContentDb.CreateAsync(postgres);
        var factory = new ApiFactory { Environment = "E2E", Clock = db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        factory.Settings[AdminAuthSettings.EnabledKey] = "true";
        factory.Settings[AdminAuthSettings.AllowedOriginKey] = AdminApiHost.AllowedOrigin;
        factory.Settings[AdminAuthSettings.EncryptionKeyKey] = AdminApiHost.NewEncryptionKey();
        factory.Settings[AdminApiHost.RateLimitPermitKey] = "1000";
        AdminApiHost.SetTurnstileKeys(factory, new FakeTurnstileVerifier());
        using var client = factory.CreateClient();

        for (var attempt = 1; attempt <= 6; attempt++)
        {
            var response = await client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }
    }

    [Fact]
    public async Task More_than_ten_requests_a_minute_to_one_login_endpoint_are_429_with_retry_after()
    {
        await using var host = await AdminApiHost.StartAsync(postgres, factory => factory.Settings.Remove(AdminApiHost.RateLimitPermitKey));

        // The default is the policy of appsettings.json: 10 a minute for each endpoint. Wrong codes stay below the lockout.
        for (var request = 1; request <= 10; request++)
        {
            var allowed = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody("000000")));
            Assert.NotEqual(HttpStatusCode.TooManyRequests, allowed.StatusCode);
        }

        var limited = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody("000000")));

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.True(int.Parse(Assert.Single(limited.Headers.GetValues("Retry-After")), System.Globalization.CultureInfo.InvariantCulture) is >= 1 and <= 60);
        Assert.Equal("rate_limited", (await AdminApiHost.JsonOf(limited)).GetProperty("code").GetString());

        // The count is per endpoint: another endpoint still answers.
        var other = await host.Client.SendAsync(AdminApiHost.Post(StartPath, null));
        Assert.NotEqual(HttpStatusCode.TooManyRequests, other.StatusCode);

        // A new window lets requests through again.
        host.Db!.Clock.Advance(TimeSpan.FromSeconds(61));
        var later = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody("000000")));
        Assert.NotEqual(HttpStatusCode.TooManyRequests, later.StatusCode);
    }

    [Fact]
    public async Task The_rate_limit_answers_before_csrf_body_size_and_json_checks()
    {
        await using var host = await AdminApiHost.StartAsync(postgres, factory => factory.Settings.Remove(AdminApiHost.RateLimitPermitKey));
        for (var request = 1; request <= 10; request++)
        {
            await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: WrongPasswordMarker + request)));
            host.Db!.Clock.Advance(TimeSpan.Zero);
        }

        var noSignal = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(), signal: false));
        var tooLarge = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, new string('x', 5000)));
        var notJson = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, "{not json"));

        Assert.Equal(HttpStatusCode.TooManyRequests, noSignal.StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, tooLarge.StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, notJson.StatusCode);
    }

    [Fact]
    public async Task Logs_and_the_security_trail_hold_no_password_code_ticket_cookie_email_or_address()
    {
        await using var host = await StartLockableAsync();
        await host.LoginAsync();
        host.Db!.Clock.Advance(TimeSpan.FromSeconds(60));
        var ticket = await NewTicketAsync(host);
        var ticketValue = ticket["pf_pending=".Length..];
        await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(email: UnknownEmailMarker, password: WrongPasswordMarker)));
        for (var wrong = 1; wrong <= 5; wrong++)
        {
            await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody("123456"), cookie: ticket));
        }

        var lines = host.Factory.Log.Events
            .Select(logEvent => logEvent.RenderMessage() + " " + string.Join(' ', logEvent.Properties.Select(pair => pair.Key + "=" + pair.Value)))
            .ToList();
        var trail = await PostgresText(host, "SELECT coalesce(string_agg(to_json(e)::text, ' '), '') FROM security_events e");

        foreach (var forbidden in new[] { WrongPasswordMarker, UnknownEmailMarker, AdminApiHost.Email, AdminApiHost.Password, ticketValue, "123456", "127.0.0.1" })
        {
            Assert.DoesNotContain(lines, line => line.Contains(forbidden, StringComparison.Ordinal));
            Assert.DoesNotContain(forbidden, trail, StringComparison.Ordinal);
        }

        Assert.Contains(lines, line => line.Contains("account_locked", StringComparison.Ordinal) && line.Contains("AdminAuthEvent", StringComparison.Ordinal));
        Assert.Contains("account_locked", trail, StringComparison.Ordinal);
    }

    [Fact]
    public void The_production_compose_keeps_the_trusted_proxy_and_the_e2e_overlay_raises_the_limit_and_shortens_the_lock()
    {
        var production = File.ReadAllText(RepoFile("deploy", "docker-compose.yml"));
        var overlay = File.ReadAllText(RepoFile("deploy", "docker-compose.e2e.yml"));

        Assert.Contains("ClientAddress__TrustedProxies", production, StringComparison.Ordinal);
        Assert.DoesNotContain("admin-login", production, StringComparison.Ordinal);
        Assert.DoesNotContain("AdminAuth__LockDuration", production, StringComparison.Ordinal);
        Assert.Contains("RateLimiting__Policies__admin-login__PermitLimit: '1000'", overlay, StringComparison.Ordinal);
        Assert.Contains("AdminAuth__LockDuration: '00:01:00'", overlay, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_e2e_overlay_values_are_read_by_the_api_as_a_limit_of_1000_and_a_lock_of_one_minute()
    {
        await using var host = await AdminApiHost.StartAsync(
            postgres,
            factory =>
            {
                factory.Settings[AdminApiHost.RateLimitPermitKey] = "1000";
                factory.Settings[AdminAuthSettings.LockDurationKey] = "00:01:00";
                factory.Settings.Remove(AdminAuthSettings.MaxFailedAttemptsKey);
            });
        for (var wrong = 1; wrong <= 5; wrong++)
        {
            await WrongLoginAsync(host);
        }

        await AssertLockedAsync(await WrongLoginAsync(host), expectedRetryAfter: 60);
        for (var request = 1; request <= 12; request++)
        {
            Assert.NotEqual(HttpStatusCode.TooManyRequests, (await WrongLoginAsync(host)).StatusCode);
        }
    }

    private static string WrongTotp(AdminApiHost host)
    {
        var step = Portfolio.Application.Admin.TwoFactor.TotpGenerator.StepOf(host.Db!.Clock.GetUtcNow());
        var accepted = Enumerable.Range(-3, 7)
            .Select(offset => Portfolio.Application.Admin.TwoFactor.TotpGenerator.Compute(host.Secret!, step + offset))
            .ToHashSet(StringComparer.Ordinal);
        return Enumerable.Range(0, 1_000_000)
            .Select(value => value.ToString("D6", System.Globalization.CultureInfo.InvariantCulture))
            .First(code => !accepted.Contains(code));
    }

    private static string RepoFile(params string[] parts)
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "Portfolio.slnx")))
        {
            directory = directory.Parent;
        }

        return Path.Combine([directory?.FullName ?? throw new InvalidOperationException("The repository root was not found."), .. parts]);
    }

    private async Task<int> CounterAsync(AdminApiHost host) =>
        await postgres.ScalarAsync<int>(host.Db!.Database.Name, "SELECT failed_attempts FROM admin_account");

    private async Task<long> EventCountAsync(AdminApiHost host, string type) =>
        await postgres.ScalarAsync<long>(host.Db!.Database.Name, $"SELECT count(*) FROM security_events WHERE type = '{type}'");

    private async Task<long> CountAsync(AdminApiHost host, string table) =>
        await postgres.ScalarAsync<long>(host.Db!.Database.Name, $"SELECT count(*) FROM {table}");

    private async Task<string> PostgresText(AdminApiHost host, string sql) =>
        await postgres.ScalarAsync<string>(host.Db!.Database.Name, sql) ?? string.Empty;
}
