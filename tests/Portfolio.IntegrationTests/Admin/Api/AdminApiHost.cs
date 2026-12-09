using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Infrastructure.Admin;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Api;

/// <summary>
/// The real API in the E2E environment with the admin login enabled, on a migrated database with
/// the one test account. The client does not keep cookies: a test sends the cookie it wants.
/// </summary>
public sealed class AdminApiHost : IAsyncDisposable
{
    public const string AllowedOrigin = "https://admin.example.test";
    public const string Email = "owner@example.test";
    public const string Password = "fake-password-for-tests";

    private AdminApiHost(ApiFactory factory, ContentDb? db)
    {
        Factory = factory;
        Db = db;
        Client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false, AllowAutoRedirect = false });
    }

    public ApiFactory Factory { get; }

    public ContentDb? Db { get; }

    public HttpClient Client { get; }

    /// <summary>A migrated database, the account seeded and the login enabled.</summary>
    public static async Task<AdminApiHost> StartAsync(PostgresFixture postgres, Action<ApiFactory>? configure = null)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var factory = new ApiFactory { Environment = "E2E", Clock = db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        factory.Settings[AdminAuthSettings.EnabledKey] = "true";
        factory.Settings[AdminAuthSettings.AllowedOriginKey] = AllowedOrigin;
        configure?.Invoke(factory);

        var outcome = await new SeedAdminService(
            db.NewContext(),
            new PasswordHasher(AdminAuthSettings.MinPasswordIterations),
            db.Clock).SeedAsync(Email, Password, CancellationToken.None);
        Assert.Equal(SeedAdminOutcome.Created, outcome);
        return new AdminApiHost(factory, db);
    }

    /// <summary>The host with no database at all: only for answers that must not need one.</summary>
    public static AdminApiHost StartWithoutDatabase(Action<ApiFactory>? configure = null)
    {
        var factory = new ApiFactory { Environment = "E2E" };
        configure?.Invoke(factory);
        return new AdminApiHost(factory, null);
    }

    public static HttpRequestMessage Post(string path, string? json, bool signal = true, string? origin = AllowedOrigin, string? cookie = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, path);
        if (json is not null)
        {
            request.Content = new StringContent(json, Encoding.UTF8, "application/json");
        }

        if (signal)
        {
            request.Headers.Add("X-Portfolio-Admin", "1");
        }

        if (origin is not null)
        {
            request.Headers.Add("Origin", origin);
        }

        if (cookie is not null)
        {
            request.Headers.Add("Cookie", cookie);
        }

        return request;
    }

    public static HttpRequestMessage Get(string path, string? cookie = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, path);
        if (cookie is not null)
        {
            request.Headers.Add("Cookie", cookie);
        }

        return request;
    }

    public static string LoginBody(string email = Email, string password = Password) =>
        JsonSerializer.Serialize(new { email, password });

    /// <summary>Logs in and returns the <c>pf_session=...</c> pair for a Cookie header.</summary>
    public async Task<string> LoginAsync()
    {
        var response = await Client.SendAsync(Post("/api/admin/auth/login", LoginBody()));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return CookiePair(response)!;
    }

    public static string? CookiePair(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Set-Cookie", out var values)
            ? values.FirstOrDefault(value => value.StartsWith("pf_session=", StringComparison.Ordinal))?.Split(';')[0]
            : null;

    public static string? SetCookie(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Set-Cookie", out var values)
            ? values.FirstOrDefault(value => value.StartsWith("pf_session=", StringComparison.Ordinal))
            : null;

    public static async Task<JsonElement> JsonOf(HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>();

    public async ValueTask DisposeAsync()
    {
        Client.Dispose();
        await Factory.DisposeAsync();
    }
}
