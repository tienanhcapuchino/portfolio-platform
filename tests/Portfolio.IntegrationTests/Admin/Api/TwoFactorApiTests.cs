using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.TwoFactor;
using Portfolio.IntegrationTests.Support;
using Serilog.Events;

namespace Portfolio.IntegrationTests.Admin.Api;

[Trait("Unit", "u2-two-factor")]
[Collection(PostgresCollection.Name)]
public sealed class TwoFactorApiTests(PostgresFixture postgres)
{
    private const string LoginPath = "/api/admin/auth/login";
    private const string VerifyPath = "/api/admin/auth/2fa/verify";
    private const string StartPath = "/api/admin/auth/2fa/setup/start";
    private const string ConfirmPath = "/api/admin/auth/2fa/setup/confirm";
    private const string CompletePath = "/api/admin/auth/2fa/setup/complete";
    private const string SessionPath = "/api/admin/auth/session";
    private const string LogoutPath = "/api/admin/auth/logout";

    private static string TotpBody(string code) => JsonSerializer.Serialize(new { kind = "totp", code });

    private static string RecoveryBody(string code) => JsonSerializer.Serialize(new { kind = "recovery", code });

    private static async Task<string> NewTicketAsync(AdminApiHost host)
    {
        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return AdminApiHost.PendingPair(response)!;
    }

    /// <summary>A host whose admin already finished the setup; the clock moved so the next app code is new.</summary>
    private async Task<AdminApiHost> EnrolledAsync()
    {
        var host = await AdminApiHost.StartAsync(postgres);
        await host.LoginAsync();
        host.Db!.Clock.Advance(TimeSpan.FromSeconds(60));
        return host;
    }

    private static async Task AssertSessionExpiredAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("session_expired", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        var cleared = AdminApiHost.PendingSetCookie(response);
        Assert.NotNull(cleared);
        Assert.StartsWith("pf_pending=;", cleared, StringComparison.Ordinal);
        Assert.Contains("max-age=0", cleared, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("path=/api/admin/auth", cleared, StringComparison.OrdinalIgnoreCase);
        Assert.Null(AdminApiHost.SetCookie(response));
    }

    [Fact]
    public async Task A_right_password_after_setup_answers_next_verify_and_still_opens_no_session()
    {
        await using var host = await EnrolledAsync();

        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));

        Assert.Equal("verify", (await AdminApiHost.JsonOf(response)).GetProperty("next").GetString());
        Assert.Null(AdminApiHost.SetCookie(response));
        Assert.Contains("max-age=300", AdminApiHost.PendingSetCookie(response), StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task A_right_app_code_opens_the_session_with_every_flag_ends_the_ticket_and_reports_the_state()
    {
        await using var host = await EnrolledAsync();
        var ticket = await NewTicketAsync(host);

        var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()), cookie: ticket));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        var cookie = AdminApiHost.SetCookie(response)!;
        var flags = cookie.Split(';').Select(part => part.Trim().ToLowerInvariant()).ToList();
        Assert.Contains("httponly", flags);
        Assert.Contains("secure", flags);
        Assert.Contains("samesite=strict", flags);
        Assert.Contains("path=/api/", flags);
        Assert.Matches("^pf_session=[A-Za-z0-9_-]{43};", cookie);
        Assert.Contains("max-age=0", AdminApiHost.PendingSetCookie(response)!, StringComparison.OrdinalIgnoreCase);

        var session = await AdminApiHost.JsonOf(
            await host.Client.SendAsync(AdminApiHost.Get(SessionPath, AdminApiHost.CookiePair(response))));
        Assert.True(session.GetProperty("twoFactorEnabled").GetBoolean());
        Assert.Equal(10, session.GetProperty("recoveryCodesRemaining").GetInt32());
        Assert.False(session.GetProperty("usedRecoveryCodeThisSession").GetBoolean());

        // The ticket was spent: the same cookie cannot be used again.
        await AssertSessionExpiredAsync(await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()), cookie: ticket)));
    }

    [Fact]
    public async Task Every_code_that_is_not_accepted_gets_the_same_401_and_keeps_the_ticket()
    {
        await using var host = await EnrolledAsync();
        var ticket = await NewTicketAsync(host);
        var right = host.TotpNow();
        var used = host.RecoveryCodes[0];
        var spent = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody(used), cookie: ticket));
        Assert.Equal(HttpStatusCode.NoContent, spent.StatusCode);
        var second = await NewTicketAsync(host);

        var attempts = new[]
        {
            TotpBody("000000"),
            TotpBody("12345"),
            TotpBody("abcdef"),
            TotpBody(new string('9', 64)),
            RecoveryBody(used),
            RecoveryBody("ABCDE-FGHJK"),
            RecoveryBody("short"),
        };
        var bodies = new List<string>();
        foreach (var body in attempts)
        {
            var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, body, cookie: second));

            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
            Assert.Null(AdminApiHost.PendingSetCookie(response));
            bodies.Add((await response.Content.ReadAsStringAsync()).Replace(
                    (await AdminApiHost.JsonOf(response)).GetProperty("traceId").GetString() ?? string.Empty,
                    string.Empty,
                    StringComparison.Ordinal));
        }

        Assert.Single(bodies.Distinct());
        Assert.Contains("invalid_code", bodies[0], StringComparison.Ordinal);

        // A wrong code does not end the ticket (BR11.3): the right code still works.
        var ok = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(right), cookie: second));
        Assert.Equal(HttpStatusCode.NoContent, ok.StatusCode);
    }

    [Fact]
    public async Task A_recovery_code_opens_a_session_marked_as_such_and_works_only_once()
    {
        await using var host = await EnrolledAsync();
        var ticket = await NewTicketAsync(host);
        var code = host.RecoveryCodes[2].ToLowerInvariant();

        var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody(code), cookie: ticket));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var session = await AdminApiHost.JsonOf(
            await host.Client.SendAsync(AdminApiHost.Get(SessionPath, AdminApiHost.CookiePair(response))));
        Assert.True(session.GetProperty("usedRecoveryCodeThisSession").GetBoolean());
        Assert.Equal(9, session.GetProperty("recoveryCodesRemaining").GetInt32());

        var again = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody(code), cookie: await NewTicketAsync(host)));
        Assert.Equal(HttpStatusCode.Unauthorized, again.StatusCode);
        Assert.Equal("invalid_code", (await AdminApiHost.JsonOf(again)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task The_app_code_of_the_setup_cannot_be_replayed_at_the_second_step()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        await host.LoginAsync();
        var ticket = await NewTicketAsync(host);

        var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()), cookie: ticket));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("invalid_code", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
    }

    [Theory]
    [InlineData("none")]
    [InlineData("garbage")]
    [InlineData("unknown")]
    [InlineData("expired")]
    [InlineData("wrong-purpose")]
    public async Task A_missing_unknown_over_or_wrong_purpose_ticket_is_session_expired_and_the_cookie_is_cleared(string kind)
    {
        await using var host = await EnrolledAsync();
        var cookie = kind switch
        {
            "none" => null,
            "garbage" => "pf_pending=" + new string('x', 500),
            "unknown" => "pf_pending=" + new string('A', 43),
            "expired" => await ExpiredTicketAsync(host),
            _ => await NewTicketAsync(host),
        };

        // The ticket of an account that has two factor is for the second step: a setup endpoint refuses it.
        var path = kind == "wrong-purpose" ? StartPath : VerifyPath;
        var response = await host.Client.SendAsync(AdminApiHost.Post(path, TotpBody(host.TotpNow()), cookie: cookie));

        await AssertSessionExpiredAsync(response);
    }

    private static async Task<string> ExpiredTicketAsync(AdminApiHost host)
    {
        var ticket = await NewTicketAsync(host);
        host.Db!.Clock.Advance(TimeSpan.FromMinutes(5));
        return ticket;
    }

    [Fact]
    public async Task The_setup_gives_ten_codes_once_and_turns_two_factor_on_only_at_the_end()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var ticket = await NewTicketAsync(host);

        var started = await AdminApiHost.JsonOf(await host.Client.SendAsync(AdminApiHost.Post(StartPath, null, cookie: ticket)));
        var secret = started.GetProperty("secret").GetString()!;
        Assert.Matches("^[A-Z2-7]{32}$", secret);
        Assert.StartsWith("otpauth://totp/Portfolio%20Admin:", started.GetProperty("otpauthUri").GetString(), StringComparison.Ordinal);
        Assert.Contains($"secret={secret}", started.GetProperty("otpauthUri").GetString(), StringComparison.Ordinal);
        var key = Base32.Decode(secret)!;
        string Now() => TotpGenerator.Compute(key, TotpGenerator.StepOf(host.Db!.Clock.GetUtcNow()));

        // Complete before confirm, a wrong code and a missing acknowledgement change nothing.
        Assert.Equal(
            HttpStatusCode.UnprocessableEntity,
            (await host.Client.SendAsync(AdminApiHost.Post(CompletePath, "{\"acknowledged\":true}", cookie: ticket))).StatusCode);
        var wrong = await host.Client.SendAsync(AdminApiHost.Post(ConfirmPath, "{\"code\":\"000000\"}", cookie: ticket));
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal("invalid_code", (await AdminApiHost.JsonOf(wrong)).GetProperty("code").GetString());

        var confirmed = await host.Client.SendAsync(AdminApiHost.Post(ConfirmPath, JsonSerializer.Serialize(new { code = Now() }), cookie: ticket));
        Assert.Equal(HttpStatusCode.OK, confirmed.StatusCode);
        var codes = (await AdminApiHost.JsonOf(confirmed)).GetProperty("recoveryCodes").EnumerateArray().Select(item => item.GetString()!).ToList();
        Assert.Equal(10, codes.Distinct().Count());
        Assert.All(codes, code => Assert.Matches("^[23456789A-HJKMNP-Z]{5}-[23456789A-HJKMNP-Z]{5}$", code));
        await using (var context = host.Db!.NewContext())
        {
            Assert.Equal(0, await context.TotpCredentials.CountAsync());
            Assert.Equal(0, await context.RecoveryCodes.CountAsync());
        }

        // The codes are never given a second time: confirm again is a 422.
        var again = await host.Client.SendAsync(AdminApiHost.Post(ConfirmPath, JsonSerializer.Serialize(new { code = Now() }), cookie: ticket));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, again.StatusCode);
        Assert.Equal("validation_failed", (await AdminApiHost.JsonOf(again)).GetProperty("code").GetString());

        foreach (var body in new[] { "{}", "{\"acknowledged\":false}", "{\"acknowledged\":\"true\"}" })
        {
            var refused = await host.Client.SendAsync(AdminApiHost.Post(CompletePath, body, cookie: ticket));
            Assert.Equal(HttpStatusCode.UnprocessableEntity, refused.StatusCode);
        }

        var completed = await host.Client.SendAsync(AdminApiHost.Post(CompletePath, "{\"acknowledged\":true}", cookie: ticket));
        Assert.Equal(HttpStatusCode.NoContent, completed.StatusCode);
        Assert.NotNull(AdminApiHost.CookiePair(completed));
        await using var after = host.Db!.NewContext();
        Assert.Equal(1, await after.TotpCredentials.CountAsync());
        Assert.Equal(10, await after.RecoveryCodes.CountAsync());
        Assert.Equal(0, await after.PendingLogins.CountAsync());
    }

    [Fact]
    public async Task Starting_the_setup_again_gives_a_new_key_and_an_expired_setup_ticket_loses_everything()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var ticket = await NewTicketAsync(host);
        var first = (await AdminApiHost.JsonOf(await host.Client.SendAsync(AdminApiHost.Post(StartPath, null, cookie: ticket)))).GetProperty("secret").GetString();
        var second = (await AdminApiHost.JsonOf(await host.Client.SendAsync(AdminApiHost.Post(StartPath, null, cookie: ticket)))).GetProperty("secret").GetString();
        Assert.NotEqual(first, second);

        host.Db!.Clock.Advance(TimeSpan.FromMinutes(15));

        await AssertSessionExpiredAsync(await host.Client.SendAsync(AdminApiHost.Post(CompletePath, "{\"acknowledged\":true}", cookie: ticket)));
        await using var context = host.Db.NewContext();
        Assert.Equal(0, await context.TotpCredentials.CountAsync());
        Assert.Equal(0, await context.RecoveryCodes.CountAsync());
    }

    [Theory]
    [InlineData(LoginPath)]
    [InlineData(VerifyPath)]
    [InlineData(StartPath)]
    [InlineData(ConfirmPath)]
    [InlineData(CompletePath)]
    public async Task The_login_endpoints_need_the_csrf_signal_and_the_admin_origin(string path)
    {
        await using var host = await EnrolledAsync();
        var ticket = await NewTicketAsync(host);

        var noHeader = await host.Client.SendAsync(AdminApiHost.Post(path, "{}", signal: false, cookie: ticket));
        var wrongOrigin = await host.Client.SendAsync(AdminApiHost.Post(path, "{}", origin: "https://evil.example.test", cookie: ticket));

        Assert.Equal(HttpStatusCode.Forbidden, noHeader.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, wrongOrigin.StatusCode);
        Assert.Equal("no-store", noHeader.Headers.CacheControl?.ToString());
        // The ticket was not touched by a refused request.
        var ok = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()), cookie: ticket));
        Assert.Equal(HttpStatusCode.NoContent, ok.StatusCode);
    }

    [Fact]
    public async Task Bodies_that_are_too_large_or_badly_shaped_are_413_400_or_422_and_the_ticket_is_checked_first()
    {
        await using var host = await EnrolledAsync();
        var ticket = await NewTicketAsync(host);

        var huge = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(new string('1', 5000)), cookie: ticket));
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, huge.StatusCode);
        Assert.Equal("request_too_large", (await AdminApiHost.JsonOf(huge)).GetProperty("code").GetString());

        foreach (var body in new[]
        {
            JsonSerializer.Serialize(new { kind = "sms", code = "123456" }),
            JsonSerializer.Serialize(new { kind = "totp", code = "" }),
            JsonSerializer.Serialize(new { kind = "totp", code = "   " }),
            JsonSerializer.Serialize(new { kind = "totp", code = new string('1', 65) }),
            "{\"kind\":\"totp\"}",
            "{\"kind\":1,\"code\":2}",
        })
        {
            var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, body, cookie: ticket));
            Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
            Assert.Equal("validation_failed", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
        }

        foreach (var body in new[] { "{broken", "[]", string.Empty })
        {
            var response = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, body, cookie: ticket));
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        // The input checks come before the lock gate and the ticket (BR21.1): a bad body is a 422 even with no ticket,
        // and a good body with no ticket is the 401.
        var noTicketBadBody = await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, "{}", cookie: null));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, noTicketBadBody.StatusCode);
        await AssertSessionExpiredAsync(await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody("123456"), cookie: null)));
    }

    [Fact]
    public async Task Logging_out_deletes_the_ticket_and_clears_both_cookies()
    {
        await using var host = await EnrolledAsync();
        var ticket = await NewTicketAsync(host);

        var response = await host.Client.SendAsync(AdminApiHost.Post(LogoutPath, null, cookie: ticket));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Contains("max-age=0", AdminApiHost.PendingSetCookie(response)!, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("max-age=0", AdminApiHost.SetCookie(response)!, StringComparison.OrdinalIgnoreCase);
        await using var context = host.Db!.NewContext();
        Assert.Equal(0, await context.PendingLogins.CountAsync());
        await AssertSessionExpiredAsync(await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()), cookie: ticket)));
    }

    [Fact]
    public async Task The_log_never_holds_a_key_a_code_a_ticket_or_a_cookie_name_of_the_second_step()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        await host.LoginAsync();
        host.Db!.Clock.Advance(TimeSpan.FromSeconds(60));
        var ticket = await NewTicketAsync(host);
        var token = ticket["pf_pending=".Length..];
        var secret = Base32.Encode(host.Secret!);
        var app = host.TotpNow();
        await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody("MARKER-code-zqxj"), cookie: ticket));
        await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody("MARKER-recovery-zqxj"), cookie: ticket));
        await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, RecoveryBody(host.RecoveryCodes[0]), cookie: ticket));
        await host.Client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(app), cookie: ticket));

        var text = host.Factory.Log.AllText;

        Assert.DoesNotContain("zqxj", text, StringComparison.Ordinal);
        Assert.DoesNotContain(token, text, StringComparison.Ordinal);
        Assert.DoesNotContain(secret, text, StringComparison.Ordinal);
        Assert.DoesNotContain(host.Factory.Settings[AdminAuthSettings.EncryptionKeyKey], text, StringComparison.Ordinal);
        Assert.DoesNotContain("pf_pending", text, StringComparison.Ordinal);
        foreach (var code in host.RecoveryCodes)
        {
            Assert.DoesNotContain(code, text, StringComparison.Ordinal);
        }

        var summaries = host.Factory.Log.Events
            .Where(logEvent => logEvent.Properties.ContainsKey("EventCode"))
            .Select(logEvent => logEvent.Properties["EventCode"].ToString().Trim('"'))
            .ToHashSet(StringComparer.Ordinal);
        Assert.Contains("verify_invalid_code", summaries);
        Assert.Contains("setup_completed", summaries);
    }

    [Fact]
    public async Task A_wrong_encryption_key_makes_the_app_code_step_a_500_without_data_and_keeps_the_ticket()
    {
        await using var host = await EnrolledAsync();
        await using var wrong = new ApiFactory { Environment = "E2E", Clock = host.Db!.Clock };
        wrong.Settings["ConnectionStrings:Portfolio"] = host.Db.Database.ConnectionString;
        wrong.Settings[AdminAuthSettings.EnabledKey] = "true";
        wrong.Settings[AdminAuthSettings.AllowedOriginKey] = AdminApiHost.AllowedOrigin;
        wrong.Settings[AdminAuthSettings.EncryptionKeyKey] = AdminApiHost.NewEncryptionKey();
        AdminApiHost.SetTurnstileKeys(wrong, new FakeTurnstileVerifier());
        using var client = wrong.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false, AllowAutoRedirect = false });
        var login = await client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        var ticket = AdminApiHost.PendingPair(login)!;

        var response = await client.SendAsync(AdminApiHost.Post(VerifyPath, TotpBody(host.TotpNow()), cookie: ticket));

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("internal_error", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
        Assert.Null(AdminApiHost.SetCookie(response));
        var errors = wrong.Log.Events.Where(logEvent => logEvent.Level == LogEventLevel.Error).ToList();
        Assert.Contains(errors, logEvent => logEvent.RenderMessage().Contains("could not be decrypted", StringComparison.Ordinal));
        Assert.All(errors, logEvent => Assert.Null(logEvent.Exception));
        await using var context = host.Db.NewContext();
        Assert.Equal(1, await context.PendingLogins.CountAsync());
        Assert.Equal(0, await context.AdminSessions.CountAsync(session => session.UsedRecoveryCode));
    }
}
