using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Contact;

/// <summary>
/// The real API in the test server with the contact form on, on a migrated database of its own and the clock
/// the tests move. The connection address and <c>CF-Connecting-IP</c> are set per request; the bot check is a fake.
/// Personal data in the tests are made-up strings that are easy to find in a log.
/// </summary>
internal sealed class ContactHost : IAsyncDisposable
{
    public const string Proxy = "172.30.0.10";
    public const string VisitorIp = "203.0.113.9";
    public const string Path = "/api/public/contact";

    private readonly PostgresFixture _postgres;

    private ContactHost(PostgresFixture postgres, ApiFactory factory, ContentDb? db, FakeTurnstileVerifier turnstile)
    {
        _postgres = postgres;
        Factory = factory;
        Db = db;
        Turnstile = turnstile;
        Client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false, AllowAutoRedirect = false });
    }

    public ApiFactory Factory { get; }

    public ContentDb? Db { get; }

    public FakeTurnstileVerifier Turnstile { get; }

    public HttpClient Client { get; }

    public static async Task<ContactHost> StartAsync(PostgresFixture postgres, Action<ApiFactory>? configure = null, bool enabled = true)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var turnstile = new FakeTurnstileVerifier();
        var factory = new ApiFactory { Clock = db.Clock, TurnstileVerifier = turnstile };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        factory.Settings["Contact:Enabled"] = enabled ? "true" : "false";
        // Not a real key: the check is the fake above. An enabled form needs the setting to start.
        factory.Settings["Turnstile:SecretKey"] = "test-secret-placeholder";
        configure?.Invoke(factory);
        return new ContactHost(postgres, factory, db, turnstile);
    }

    public static string Json(
        string name = "test-name-1",
        string email = "visitor@example.test",
        string body = "A message of enough length.",
        string? token = "test-token",
        string? website = null)
    {
        var fields = new Dictionary<string, object?> { ["name"] = name, ["email"] = email, ["body"] = body };
        if (token is not null)
        {
            fields["turnstileToken"] = token;
        }

        if (website is not null)
        {
            fields["website"] = website;
        }

        return JsonSerializer.Serialize(fields);
    }

    /// <summary>A request from a visitor behind the trusted proxy; pass <c>null</c> to leave a header out.</summary>
    public static HttpRequestMessage Request(string? json, string? visitor = VisitorIp, string? connection = Proxy, HttpContent? content = null)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, Path)
        {
            Content = content ?? (json is null ? null : new StringContent(json, Encoding.UTF8, "application/json")),
        };
        if (connection is not null)
        {
            request.Headers.Add(ApiFactory.ConnectionAddressHeader, connection);
        }

        if (visitor is not null)
        {
            request.Headers.Add("CF-Connecting-IP", visitor);
        }

        return request;
    }

    public Task<HttpResponseMessage> PostAsync(string? json, string? visitor = VisitorIp, string? connection = Proxy) =>
        Client.SendAsync(Request(json, visitor, connection));

    public Task<HttpResponseMessage> PostValidAsync(string? visitor = VisitorIp) => PostAsync(Json(), visitor);

    public async Task<long> CountAsync(string where = "true") =>
        await _postgres.ScalarAsync<long>(Db!.Database.Name, $"SELECT count(*) FROM contact_messages WHERE {where}");

    /// <summary>The body as JSON; the text is read as a string so that a test can read the same body again.</summary>
    public static async Task<JsonElement> JsonOf(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.Clone();
    }

    public static async Task<string?> CodeOf(HttpResponseMessage response) =>
        (await JsonOf(response)).GetProperty("code").GetString();

    /// <summary>The fixed <c>outcome</c> words the request lines carried so far, in order.</summary>
    public List<string> Outcomes() => Factory.Log.Events
        .Where(logEvent => logEvent.Properties.ContainsKey("EventCode"))
        .Select(logEvent => logEvent.Properties["EventCode"].ToString().Trim('"'))
        .ToList();

    public async ValueTask DisposeAsync()
    {
        Client.Dispose();
        await Factory.DisposeAsync();
    }
}
