using System.Net;
using System.Text;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Admin;
using Portfolio.Application.Configuration;
using Portfolio.Application.Contact;
using Portfolio.Infrastructure.Admin;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Contact;

/// <summary>
/// Start-up checks of production (BR2.3, BR5.2, AC2.1.5) and the isolation of the admin login from a flood on the
/// form (NFR5.4, NFR5.5, NFR10.6).
/// </summary>
[Trait("Unit", "u1-contact-api")]
[Collection(PostgresCollection.Name)]
public sealed class ContactStartupAndIsolationTests(PostgresFixture postgres)
{
    private const string AdminLoginPath = "/api/admin/auth/login";

    private static ConfigurationException ConfigurationErrorOf(Action start)
    {
        var error = Assert.ThrowsAny<Exception>(start);
        return error as ConfigurationException
            ?? error.InnerException as ConfigurationException
            ?? throw new Xunit.Sdk.XunitException($"Expected a configuration error but got {error}");
    }

    [Theory]
    [InlineData("1")]
    [InlineData("1000")]
    public async Task Production_does_not_start_with_a_permit_limit_other_than_3(string limit)
    {
        await using var factory = new ApiFactory { Environment = "Production" };
        factory.Settings["Contact:Enabled"] = "true";
        factory.Settings["Turnstile:SecretKey"] = "test-secret-placeholder";
        factory.Settings["Contact:PermitLimit"] = limit;

        var error = ConfigurationErrorOf(() => factory.CreateClient());

        Assert.Contains("Contact__PermitLimit", error.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("test-secret-placeholder", error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Production_does_not_start_with_a_window_other_than_one_hour()
    {
        await using var factory = new ApiFactory { Environment = "Production" };
        factory.Settings["Contact:Window"] = "00:00:10";

        var error = ConfigurationErrorOf(() => factory.CreateClient());

        Assert.Contains("Contact__Window", error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task An_enabled_form_without_the_secret_key_does_not_start_and_a_disabled_one_does()
    {
        await using var without = new ApiFactory { Environment = "Production" };
        without.Settings["Contact:Enabled"] = "true";
        var error = ConfigurationErrorOf(() => without.CreateClient());
        Assert.Contains("Turnstile__SecretKey", error.Message, StringComparison.Ordinal);

        await using var disabled = new ApiFactory { Environment = "Production" };
        using var client = disabled.CreateClient();
        var response = await client.PostAsync(ContactHost.Path, new StringContent("{}", Encoding.UTF8, "application/json"));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Production_does_not_start_with_a_published_test_key_while_the_form_is_enabled()
    {
        await using var factory = new ApiFactory { Environment = "Production" };
        factory.Settings["Contact:Enabled"] = "true";
        factory.Settings["Turnstile:SecretKey"] = TurnstileSettings.PublishedTestSecretKeys[0];

        var error = ConfigurationErrorOf(() => factory.CreateClient());

        Assert.Contains("Turnstile__SecretKey", error.Message, StringComparison.Ordinal);
        Assert.DoesNotContain(TurnstileSettings.PublishedTestSecretKeys[0], error.Message, StringComparison.Ordinal);
    }

    /// <summary>Cloudflare saying that the token was made on one host.</summary>
    private sealed class HostnameHandler(string hostname) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent($$"""{"success":true,"hostname":"{{hostname}}"}""", Encoding.UTF8, "application/json"),
            });
    }

    [Theory]
    [InlineData("public.example.test", HttpStatusCode.Accepted, HttpStatusCode.Forbidden)]
    [InlineData("admin.example.test", HttpStatusCode.Forbidden, HttpStatusCode.OK)]
    public async Task The_form_and_the_admin_login_each_compare_their_own_host_name(
        string tokenHost,
        HttpStatusCode form,
        HttpStatusCode login)
    {
        // The real verifier, with the keys and the host name of the login; only the call to Cloudflare is answered here.
        var verifier = new TurnstileVerifier(
            new HttpClient(new HostnameHandler(tokenHost)),
            new TurnstileSettings(true, "test-secret-placeholder", "site-key", "admin.example.test"),
            NullLogger<TurnstileVerifier>.Instance);
        await using var host = await AdminApiHost.StartAsync(postgres, factory =>
        {
            factory.Settings["Contact:Enabled"] = "true";
            factory.Settings["Contact:ExpectedHostname"] = "public.example.test";
            factory.Settings["Turnstile:ExpectedHostname"] = "admin.example.test";
            factory.TurnstileVerifier = verifier;
        });

        var sent = await host.Client.SendAsync(ContactHost.Request(ContactHost.Json(), visitor: "203.0.113.9"));
        var signedIn = await host.Client.SendAsync(AdminApiHost.Post(AdminLoginPath, AdminApiHost.LoginBody()));

        Assert.Equal(form, sent.StatusCode);
        Assert.Equal(login, signedIn.StatusCode);
    }

    [Fact]
    public async Task Production_starts_with_the_default_limit_and_the_secret_key_and_the_settings_are_the_defaults()
    {
        await using var factory = new ApiFactory { Environment = "Production" };
        factory.Settings["Contact:Enabled"] = "true";
        factory.Settings["Turnstile:SecretKey"] = "test-secret-placeholder";

        using var client = factory.CreateClient();

        var settings = factory.Services.GetRequiredService<ContactSettings>();
        Assert.True(settings.Enabled);
        Assert.Equal(3, settings.PermitLimit);
        Assert.Equal(TimeSpan.FromHours(1), settings.Window);
    }

    /// <summary>Answers a bot check call at once for the admin login and holds the calls of the form until released.</summary>
    private sealed class HoldingHandler : HttpMessageHandler
    {
        private readonly TaskCompletionSource _release = new(TaskCreationOptions.RunContinuationsAsynchronously);
        private int _held;

        public int Held => Volatile.Read(ref _held);

        public void Release() => _release.TrySetResult();

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var form = await request.Content!.ReadAsStringAsync(cancellationToken);
            if (form.Contains("response=contact-token", StringComparison.Ordinal))
            {
                Interlocked.Increment(ref _held);
                await _release.Task.WaitAsync(cancellationToken);
            }

            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""{"success":true}""", Encoding.UTF8, "application/json"),
            };
        }
    }

    [Fact]
    public async Task A_flood_on_the_form_cannot_take_the_places_of_the_admin_login()
    {
        var handler = new HoldingHandler();
        var verifier = new TurnstileVerifier(
            new HttpClient(handler),
            new TurnstileSettings(true, "test-secret-placeholder", "site-key", null),
            NullLogger<TurnstileVerifier>.Instance);
        await using var host = await AdminApiHost.StartAsync(postgres, factory =>
        {
            factory.Settings["Contact:Enabled"] = "true";
            factory.TurnstileVerifier = verifier;
        });

        // Thirty visitors at once, each with a different address so that no counter stops them: ten get into the
        // gate of the form and hold their call; the other twenty are refused at once with 503.
        var flood = Enumerable.Range(1, 30)
            .Select(index => Task.Run(() => host.Client.SendAsync(
                ContactHost.Request(ContactHost.Json(token: "contact-token"), visitor: $"203.0.113.{index}"))))
            .ToList();
        await WaitUntilAsync(() => handler.Held == 10 && flood.Count(task => task.IsCompleted) == 20);

        var refused = flood.Where(task => task.IsCompleted).Select(task => task.Result).ToList();
        Assert.All(refused, response => Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode));
        Assert.All(refused, response => Assert.Equal("verification_unavailable", ContactHost.CodeOf(response).Result));

        // While the ten calls are held, the admin login still checks its token and goes on.
        var login = await host.Client.SendAsync(AdminApiHost.Post(AdminLoginPath, AdminApiHost.LoginBody()));
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        Assert.Equal("setup", (await AdminApiHost.JsonOf(login)).GetProperty("next").GetString());

        handler.Release();
        var finished = await Task.WhenAll(flood);
        Assert.Equal(10, finished.Count(response => response.StatusCode == HttpStatusCode.Accepted));
        Assert.Equal(20, finished.Count(response => response.StatusCode == HttpStatusCode.ServiceUnavailable));
    }

    [Fact]
    public async Task The_admin_login_treats_a_full_verifier_like_a_refusal_as_before()
    {
        await using var host = await AdminApiHost.StartAsync(postgres, factory => factory.Settings["Contact:Enabled"] = "true");
        host.Turnstile.Next = TurnstileResult.Capacity;

        var response = await host.Client.SendAsync(AdminApiHost.Post(AdminLoginPath, AdminApiHost.LoginBody()));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("turnstile_failed", (await AdminApiHost.JsonOf(response)).GetProperty("code").GetString());
    }

    private static async Task WaitUntilAsync(Func<bool> done)
    {
        var deadline = DateTime.UtcNow.AddSeconds(20);
        while (!done())
        {
            Assert.True(DateTime.UtcNow < deadline, "The condition did not hold in time.");
            await Task.Delay(10);
        }
    }
}
