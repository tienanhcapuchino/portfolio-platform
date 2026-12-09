using System.Net;
using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Admin;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Api;

[Trait("Unit", "u1-password-login")]
[Collection(PostgresCollection.Name)]
public sealed class AdminSessionApiTests(PostgresFixture postgres)
{
    private const string SessionPath = "/api/admin/auth/session";
    private const string LogoutPath = "/api/admin/auth/logout";

    [Fact]
    public async Task A_valid_cookie_gets_the_session_with_no_store_and_the_fixed_two_factor_values()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();

        var response = await host.Client.SendAsync(AdminApiHost.Get(SessionPath, cookie));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        var body = await AdminApiHost.JsonOf(response);
        Assert.Equal(AdminApiHost.Email, body.GetProperty("email").GetString());
        Assert.False(body.GetProperty("twoFactorEnabled").GetBoolean());
        Assert.Equal(0, body.GetProperty("recoveryCodesRemaining").GetInt32());
        Assert.False(body.GetProperty("usedRecoveryCodeThisSession").GetBoolean());
        Assert.Equal(host.Db!.Clock.GetUtcNow().AddDays(7), body.GetProperty("expiresAt").GetDateTimeOffset());
    }

    [Fact]
    public async Task Without_a_cookie_the_answer_is_unauthenticated_and_no_cookie_is_touched()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(AdminApiHost.Get(SessionPath));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("unauthenticated", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        Assert.Null(AdminApiHost.SetCookie(response));
    }

    [Theory]
    [InlineData("unknown")]
    [InlineData("garbage")]
    public async Task A_cookie_that_names_no_session_is_session_expired_and_is_cleared(string kind)
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = kind == "unknown"
            ? "pf_session=" + new string('A', 43)
            : "pf_session=" + new string('x', 500);

        var response = await host.Client.SendAsync(AdminApiHost.Get(SessionPath, cookie));

        await AssertExpiredAsync(response);
    }

    [Fact]
    public async Task A_revoked_a_finished_and_an_idle_session_are_session_expired()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var revoked = await host.LoginAsync();
        var idle = await host.LoginAsync();
        var finished = await host.LoginAsync();
        Assert.Equal(HttpStatusCode.NoContent, (await host.Client.SendAsync(AdminApiHost.Post(LogoutPath, null, cookie: revoked))).StatusCode);

        await AssertExpiredAsync(await host.Client.SendAsync(AdminApiHost.Get(SessionPath, revoked)));

        // A request every six hours keeps a session from going idle; only its seventh day ends it.
        for (var step = 0; step < 27; step++)
        {
            host.Db!.Clock.Advance(TimeSpan.FromHours(6));
            Assert.Equal(HttpStatusCode.OK, (await host.Client.SendAsync(AdminApiHost.Get(SessionPath, finished))).StatusCode);
        }

        host.Db!.Clock.Advance(TimeSpan.FromHours(6));
        await AssertExpiredAsync(await host.Client.SendAsync(AdminApiHost.Get(SessionPath, finished)));
        await AssertExpiredAsync(await host.Client.SendAsync(AdminApiHost.Get(SessionPath, idle)));
    }

    private static async Task AssertExpiredAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("session_expired", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        var cleared = AdminApiHost.SetCookie(response);
        Assert.NotNull(cleared);
        Assert.StartsWith("pf_session=;", cleared, StringComparison.Ordinal);
        Assert.Contains("max-age=0", cleared, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("path=/api/", cleared, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task A_public_request_that_carries_the_cookie_never_looks_up_a_session()
    {
        // With no database at all, a lookup would fail with a 500; the answer shows none was made.
        await using var host = AdminApiHost.StartWithoutDatabase(factory =>
        {
            factory.Settings[AdminAuthSettings.EnabledKey] = "true";
            factory.Settings[AdminAuthSettings.AllowedOriginKey] = AdminApiHost.AllowedOrigin;
        });

        var response = await host.Client.SendAsync(AdminApiHost.Get("/health", "pf_session=" + new string('A', 43)));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Null(AdminApiHost.SetCookie(response));
    }

    [Fact]
    public async Task Logging_out_ends_the_session_clears_the_cookie_and_leaves_other_sessions()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var first = await host.LoginAsync();
        var second = await host.LoginAsync();

        var response = await host.Client.SendAsync(AdminApiHost.Post(LogoutPath, null, cookie: first));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var cleared = AdminApiHost.SetCookie(response);
        Assert.NotNull(cleared);
        Assert.Contains("max-age=0", cleared, StringComparison.OrdinalIgnoreCase);
        Assert.Equal("no-store", response.Headers.CacheControl?.ToString());
        await AssertExpiredAsync(await host.Client.SendAsync(AdminApiHost.Get(SessionPath, first)));
        Assert.Equal(HttpStatusCode.OK, (await host.Client.SendAsync(AdminApiHost.Get(SessionPath, second))).StatusCode);
        await using var context = host.Db!.NewContext();
        Assert.Equal(1, await context.AdminSessions.CountAsync(session => session.RevokedAt != null));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("pf_session=not-a-token")]
    [InlineData("pf_session=")]
    public async Task Logging_out_with_no_session_or_a_broken_cookie_is_still_204(string? cookie)
    {
        await using var host = await AdminApiHost.StartAsync(postgres);

        var response = await host.Client.SendAsync(AdminApiHost.Post(LogoutPath, null, cookie: cookie));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.NotNull(AdminApiHost.SetCookie(response));
    }

    [Fact]
    public async Task A_logout_without_the_csrf_signal_is_403_and_ends_nothing()
    {
        await using var host = await AdminApiHost.StartAsync(postgres);
        var cookie = await host.LoginAsync();

        var response = await host.Client.SendAsync(AdminApiHost.Post(LogoutPath, null, signal: false, cookie: cookie));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await host.Client.SendAsync(AdminApiHost.Get(SessionPath, cookie))).StatusCode);
    }
}
