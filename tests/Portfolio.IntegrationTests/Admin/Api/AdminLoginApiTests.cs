using System.Net;
using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Configuration;
using Portfolio.Infrastructure.Admin;
using Portfolio.IntegrationTests.Admin.Persistence;
using Portfolio.IntegrationTests.Support;
using Serilog.Events;

namespace Portfolio.IntegrationTests.Admin.Api;

[Trait("Unit", "u1-password-login")]
[Collection(PostgresCollection.Name)]
public sealed class AdminLoginApiTests(PostgresFixture postgres)
{
    private const string LoginPath = "/api/admin/auth/login";

    [Fact]
    public async Task A_right_password_answers_next_setup_with_a_ticket_cookie_and_never_a_session()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("setup", (await AdminApiHost.JsonOf(response)).GetProperty("next").GetString());
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        // BR19.1: the password step never opens a session.
        Assert.Null(AdminApiHost.SetCookie(response));
        var cookie = AdminApiHost.PendingSetCookie(response);
        Assert.NotNull(cookie);
        var flags = cookie.Split(';').Select(part => part.Trim().ToLowerInvariant()).ToList();
        Assert.Contains("httponly", flags);
        Assert.Contains("secure", flags);
        Assert.Contains("samesite=strict", flags);
        Assert.Contains("path=/api/admin/auth", flags);
        Assert.DoesNotContain(flags, flag => flag.StartsWith("domain=", StringComparison.Ordinal));
        Assert.Contains(flags, flag => flag.StartsWith("expires=", StringComparison.Ordinal));
        Assert.Contains("max-age=900", flags);
        // The value is only the random ticket: 43 characters of base64url.
        Assert.Matches("^pf_pending=[A-Za-z0-9_-]{43};", cookie);
        await using var context = host.Db!.NewContext();
        Assert.Equal(0, await context.AdminSessions.CountAsync());
    }

    [Fact]
    public async Task A_wrong_password_and_an_unknown_email_get_the_same_401_and_create_no_session()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var wrongPassword = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: "not-it")));
        var unknownEmail = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(email: "nobody@example.test")));

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        var first = await AdminApiHost.JsonOf(wrongPassword);
        var second = await AdminApiHost.JsonOf(unknownEmail);
        Assert.Equal("invalid_credentials", first.GetProperty("code").GetString());
        Assert.Equal(first.GetProperty("code").GetString(), second.GetProperty("code").GetString());
        Assert.Equal(first.GetProperty("title").GetString(), second.GetProperty("title").GetString());
        Assert.Equal(first.GetProperty("status").GetInt32(), second.GetProperty("status").GetInt32());
        Assert.Null(AdminApiHost.SetCookie(wrongPassword));
        Assert.Null(AdminApiHost.SetCookie(unknownEmail));
        await using var context = host.Db!.NewContext();
        Assert.Equal(0, await context.AdminSessions.CountAsync());
    }

    [Fact]
    public async Task An_email_in_other_case_and_with_blanks_logs_in()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(
            AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(email: "  OWNER@Example.Test ")));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData(false, "https://admin.example.test")]
    [InlineData(true, null)]
    [InlineData(true, "https://evil.example.test")]
    [InlineData(true, "null")]
    [InlineData(true, "https://admin.example.test:8443")]
    [InlineData(true, "http://admin.example.test")]
    public async Task A_post_without_the_header_or_with_a_wrong_or_missing_origin_is_403_and_does_nothing(
        bool signal,
        string? origin)
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(
            AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(), signal, origin));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        var problem = await AdminApiHost.JsonOf(response);
        Assert.Equal("forbidden", problem.GetProperty("code").GetString());
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        Assert.Null(AdminApiHost.SetCookie(response));
        await using var context = host.Db!.NewContext();
        Assert.Equal(0, await context.AdminSessions.CountAsync());
    }

    [Fact]
    public async Task A_second_origin_header_value_or_a_wrong_header_value_is_403()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var wrongValue = AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(), signal: false);
        wrongValue.Headers.Add("X-Portfolio-Admin", "yes");
        var twoOrigins = AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody());
        twoOrigins.Headers.Add("Origin", AdminApiHost.AllowedOrigin);

        Assert.Equal(HttpStatusCode.Forbidden, (await host.Client.SendAsync(wrongValue)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await host.Client.SendAsync(twoOrigins)).StatusCode);
    }

    [Fact]
    public async Task A_body_over_16_kb_is_413_and_a_field_that_is_too_long_is_422_before_any_hashing()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        // The login takes 16 KB since U4 (the token comes with it): 5000 characters are now a 422 and not a 413.
        var huge = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: new string('x', 17000))));
        var longEmail = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(email: new string('a', 250) + "@x.io")));
        var longPassword = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: new string('p', 1025))));

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, huge.StatusCode);
        Assert.Equal("request_too_large", (await AdminApiHost.JsonOf(huge)).GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.UnprocessableEntity, longEmail.StatusCode);
        Assert.Equal("too_long", (await AdminApiHost.JsonOf(longEmail)).GetProperty("errors")[0].GetProperty("code").GetString());
        Assert.Equal(HttpStatusCode.UnprocessableEntity, longPassword.StatusCode);
        Assert.Equal("password", (await AdminApiHost.JsonOf(longPassword)).GetProperty("errors")[0].GetProperty("field").GetString());
    }

    [Theory]
    [InlineData("{}", 422)]
    [InlineData("{\"email\":\"\",\"password\":\"\"}", 422)]
    [InlineData("{\"email\":\"not-an-email\",\"password\":\"x\"}", 422)]
    [InlineData("{\"email\":123,\"password\":true}", 422)]
    [InlineData("{broken", 400)]
    [InlineData("[]", 400)]
    [InlineData("", 400)]
    public async Task A_body_that_is_not_usable_is_400_or_422_and_names_no_credential_check(string body, int status)
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, body));

        Assert.Equal(status, (int)response.StatusCode);
        Assert.Equal(
            status == 422 ? "validation_failed" : "bad_request",
            (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task The_login_flag_off_makes_the_whole_admin_path_a_json_404()
    {
        await using var host = AdminApiHost.StartWithoutDatabase(factory => factory.Settings[AdminAuthSettings.EnabledKey] = "false");

        var session = await host.Client.SendAsync(AdminApiHost.Get("/api/admin/auth/session"));
        var login = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));

        foreach (var response in new[] { session, login })
        {
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
            Assert.Equal("not_found", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
            Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        }
    }

    [Fact]
    public async Task An_enabled_login_with_no_allowed_origin_stops_the_start_outside_development()
    {
        await using var factory = new ApiFactory { Environment = "E2E" };
        factory.Settings[AdminAuthSettings.EnabledKey] = "true";

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        var configuration = error as ConfigurationException ?? error.InnerException as ConfigurationException;
        Assert.NotNull(configuration);
        Assert.Contains("AdminAuth__AllowedOrigin", configuration.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Rounds_below_the_floor_stop_the_start_even_with_the_login_off()
    {
        await using var factory = new ApiFactory { Environment = "E2E" };
        factory.Settings[AdminAuthSettings.HashIterationsKey] = "1000";

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        Assert.True(error is ConfigurationException || error.InnerException is ConfigurationException);
    }

    [Fact]
    public async Task The_log_has_event_codes_but_never_a_password_an_email_or_a_token()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        const string sentinel = "MARKER-value-zqxj";
        const string markerEmail = "marker-email-zqxj@example.test";

        await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(markerEmail, sentinel)));
        await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: sentinel + "-wrong")));
        var cookie = await host.LoginAsync();
        var token = cookie["pf_session=".Length..];
        await host.Client.SendAsync(AdminApiHost.Get("/api/admin/auth/session", cookie));
        await host.Client.SendAsync(AdminApiHost.Get("/api/admin/auth/session", "pf_session=" + new string('A', 43)));

        var text = host.Factory.Log.AllText;
        Assert.DoesNotContain("zqxj", text, StringComparison.Ordinal);
        Assert.DoesNotContain(AdminApiHost.Password, text, StringComparison.Ordinal);
        Assert.DoesNotContain(token, text, StringComparison.Ordinal);
        Assert.DoesNotContain("pf_session", text, StringComparison.Ordinal);
        Assert.DoesNotContain("pf_pending", text, StringComparison.Ordinal);
        var summaries = host.Factory.Log.Events
            .Where(logEvent => logEvent.Properties.ContainsKey("EventCode"))
            .Select(logEvent => logEvent.Properties["EventCode"].ToString().Trim('"') + ":" + logEvent.Level)
            .ToHashSet(StringComparer.Ordinal);
        Assert.Contains("login_failed:Warning", summaries);
        Assert.Contains("login_setup:Information", summaries);
        Assert.Contains("session_expired:Warning", summaries);
        Assert.DoesNotContain(LogEventLevel.Error, host.Factory.Log.Events.Select(logEvent => logEvent.Level));
    }

    [Fact]
    public async Task Each_login_makes_a_new_session_with_a_new_token()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var first = await host.LoginAsync();
        var second = await host.LoginAsync();

        Assert.NotEqual(first, second);
        await using var context = host.Db!.NewContext();
        Assert.Equal(2, await context.AdminSessions.CountAsync());
        Assert.Equal(2, await context.AdminSessions.Select(session => session.TokenHash).Distinct().CountAsync());
        Assert.DoesNotContain(
            await context.AdminSessions.Select(session => session.TokenHash).ToListAsync(),
            hash => first.EndsWith(hash, StringComparison.Ordinal));
    }

    [Fact]
    public async Task The_seed_service_and_the_login_agree_on_the_hash()
    {
        const string secondValue = "other-value-3392";
        await using var host = await AdminApiHost.StartAsync(postgres);
        var changed = await TwoFactorHarness.Seeder(host.Db!).SeedAsync(AdminApiHost.Email, secondValue, CancellationToken.None);
        Assert.Equal(SeedAdminOutcome.PasswordChanged, changed);

        var old = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody()));
        var current = await host.Client.SendAsync(AdminApiHost.Post(LoginPath, AdminApiHost.LoginBody(password: secondValue)));

        Assert.Equal(HttpStatusCode.Unauthorized, old.StatusCode);
        Assert.Equal(HttpStatusCode.OK, current.StatusCode);
    }
}
