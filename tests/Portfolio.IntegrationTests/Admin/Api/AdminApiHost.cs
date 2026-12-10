using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.TwoFactor;
using Portfolio.Infrastructure.Admin;
using Portfolio.IntegrationTests.Admin.Persistence;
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

    /// <summary>The permit limit of the <c>admin-login</c> policy, as a configuration key.</summary>
    public const string RateLimitPermitKey = "RateLimiting:Policies:admin-login:PermitLimit";

    private AdminApiHost(ApiFactory factory, ContentDb? db, FakeTurnstileVerifier turnstile)
    {
        Factory = factory;
        Db = db;
        Turnstile = turnstile;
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
        factory.Settings[AdminAuthSettings.EncryptionKeyKey] = NewEncryptionKey();
        var turnstile = new FakeTurnstileVerifier();
        SetTurnstileKeys(factory, turnstile);

        // The tests of the earlier Units send many requests and wrong codes: the defaults would answer 429 and 423.
        // The tests of the limits start from these values, so they remove or replace them in <c>configure</c>.
        factory.Settings[RateLimitPermitKey] = "1000";
        factory.Settings[AdminAuthSettings.MaxFailedAttemptsKey] = AdminAuthSettings.MaxFailedAttemptsCeiling.ToString(System.Globalization.CultureInfo.InvariantCulture);
        configure?.Invoke(factory);

        var outcome = await TwoFactorHarness.Seeder(db).SeedAsync(Email, Password, CancellationToken.None);
        Assert.Equal(SeedAdminOutcome.Created, outcome);
        return new AdminApiHost(factory, db, turnstile);
    }

    /// <summary>The host with no database at all: only for answers that must not need one.</summary>
    public static AdminApiHost StartWithoutDatabase(Action<ApiFactory>? configure = null)
    {
        var factory = new ApiFactory { Environment = "E2E" };
        factory.Settings[AdminAuthSettings.EncryptionKeyKey] = NewEncryptionKey();
        var turnstile = new FakeTurnstileVerifier();
        SetTurnstileKeys(factory, turnstile);
        configure?.Invoke(factory);
        return new AdminApiHost(factory, null, turnstile);
    }

    /// <summary>A key made again for every host: no key text exists in the repository.</summary>
    public static string NewEncryptionKey() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(AdminAuthSettings.EncryptionKeyBytes));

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

    /// <summary>The token every login sends unless a test says otherwise; the fake verifier decides what it means.</summary>
    public const string TurnstileToken = "test-turnstile-token";

    /// <summary>The login body with a token; pass <c>turnstileToken: null</c> for a body without the field.</summary>
    public static string LoginBody(string email = Email, string password = Password, string? turnstileToken = TurnstileToken) =>
        turnstileToken is null
            ? JsonSerializer.Serialize(new { email, password })
            : JsonSerializer.Serialize(new { email, password, turnstileToken });

    /// <summary>The fake of the bot check; set <see cref="FakeTurnstileVerifier.Next"/> to refuse the next login.</summary>
    public FakeTurnstileVerifier Turnstile { get; }

    /// <summary>The keys of the bot check for the E2E environment: the published test keys, which are not secrets.</summary>
    public static void SetTurnstileKeys(ApiFactory factory, FakeTurnstileVerifier turnstile)
    {
        factory.Settings[TurnstileSettings.SecretKeyKey] = TurnstileSettings.PublishedTestSecretKeys[0];
        factory.Settings[TurnstileSettings.SiteKeyKey] = "1x00000000000000000000AA";
        factory.TurnstileVerifier = turnstile;
    }

    /// <summary>The key of the app of this admin, once the setup went through the API.</summary>
    public byte[]? Secret { get; private set; }

    public IReadOnlyList<string> RecoveryCodes { get; private set; } = [];

    /// <summary>The app code for the time of the test clock.</summary>
    public string TotpNow() => TotpGenerator.Compute(Secret!, TotpGenerator.StepOf(Db!.Clock.GetUtcNow()));

    /// <summary>
    /// A full login through the API and returns the <c>pf_session=...</c> pair for a Cookie header. The
    /// first call sets two factor up (setup start, confirm, complete); every later call goes through the
    /// second step with an app code, after moving the clock two steps on so that the code is a new one.
    /// </summary>
    public async Task<string> LoginAsync()
    {
        var response = await Client.SendAsync(Post("/api/admin/auth/login", LoginBody()));
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"login answered {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
        var pending = PendingPair(response)!;
        Assert.Null(CookiePair(response));

        if ((await JsonOf(response)).GetProperty("next").GetString() == "setup")
        {
            return await SetUpAsync(pending);
        }

        Db!.Clock.Advance(TimeSpan.FromSeconds(2 * TotpGenerator.StepSeconds));
        var verified = await Client.SendAsync(Post(
            "/api/admin/auth/2fa/verify",
            JsonSerializer.Serialize(new { kind = "totp", code = TotpNow() }),
            cookie: pending));
        Assert.Equal(HttpStatusCode.NoContent, verified.StatusCode);
        return CookiePair(verified)!;
    }

    /// <summary>The three setup calls with a setup ticket; returns the session cookie pair.</summary>
    public async Task<string> SetUpAsync(string pendingCookie)
    {
        var started = await Client.SendAsync(Post("/api/admin/auth/2fa/setup/start", null, cookie: pendingCookie));
        Assert.Equal(HttpStatusCode.OK, started.StatusCode);
        Secret = Base32.Decode((await JsonOf(started)).GetProperty("secret").GetString()!);

        var confirmed = await Client.SendAsync(Post(
            "/api/admin/auth/2fa/setup/confirm",
            JsonSerializer.Serialize(new { code = TotpNow() }),
            cookie: pendingCookie));
        Assert.Equal(HttpStatusCode.OK, confirmed.StatusCode);
        RecoveryCodes = (await JsonOf(confirmed)).GetProperty("recoveryCodes").EnumerateArray()
            .Select(item => item.GetString()!)
            .ToList();

        var completed = await Client.SendAsync(Post(
            "/api/admin/auth/2fa/setup/complete",
            JsonSerializer.Serialize(new { acknowledged = true }),
            cookie: pendingCookie));
        Assert.Equal(HttpStatusCode.NoContent, completed.StatusCode);
        return CookiePair(completed)!;
    }

    public static string? CookiePair(HttpResponseMessage response) => Pair(response, "pf_session=");

    public static string? PendingPair(HttpResponseMessage response) => Pair(response, "pf_pending=");

    public static string? SetCookie(HttpResponseMessage response) => Header(response, "pf_session=");

    public static string? PendingSetCookie(HttpResponseMessage response) => Header(response, "pf_pending=");

    private static string? Pair(HttpResponseMessage response, string name) => Header(response, name)?.Split(';')[0];

    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues("Set-Cookie", out var values)
            ? values.FirstOrDefault(value => value.StartsWith(name, StringComparison.Ordinal))
            : null;

    public static async Task<JsonElement> JsonOf(HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>();

    public async ValueTask DisposeAsync()
    {
        Client.Dispose();
        await Factory.DisposeAsync();
    }
}
