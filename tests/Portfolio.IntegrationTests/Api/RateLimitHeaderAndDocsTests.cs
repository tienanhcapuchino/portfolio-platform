using System.Net;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Time.Testing;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Api;

[Trait("Unit", "u1-skeleton")]
public sealed partial class RateLimitHeaderAndDocsTests
{
    private const string Proxy = "172.30.0.10";

    [Fact]
    public async Task Over_the_limit_in_mid_window_answers_429_with_the_remaining_seconds()
    {
        var clock = new FakeTimeProvider(DateTimeOffset.UtcNow);
        await using var factory = new ApiFactory { Clock = clock };
        var client = factory.CreateClient();
        await Send(client, "/test/limited", Proxy, "203.0.113.1");
        await Send(client, "/test/limited", Proxy, "203.0.113.1");
        clock.Advance(TimeSpan.FromSeconds(20));

        var rejected = await Send(client, "/test/limited", Proxy, "203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
        Assert.Equal(TimeSpan.FromSeconds(40), rejected.Headers.RetryAfter!.Delta);
        Assert.Contains("urn:portfolio:error:rate_limited", await rejected.Content.ReadAsStringAsync());

        clock.Advance(TimeSpan.FromSeconds(40));
        Assert.Equal(HttpStatusCode.OK, (await Send(client, "/test/limited", Proxy, "203.0.113.1")).StatusCode);
    }

    [Fact]
    public async Task Requests_are_counted_per_endpoint_and_per_client_address()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        await Send(client, "/test/limited", Proxy, "203.0.113.1");
        await Send(client, "/test/limited", Proxy, "203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, (await Send(client, "/test/limited", Proxy, "203.0.113.1")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Send(client, "/test/limited-too", Proxy, "203.0.113.1")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Send(client, "/test/limited", Proxy, "203.0.113.2")).StatusCode);
    }

    [Fact]
    public async Task A_forged_client_header_from_an_untrusted_connection_does_not_buy_new_permits()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();
        await Send(client, "/test/limited", "172.30.0.150", "203.0.113.1");
        await Send(client, "/test/limited", "172.30.0.150", "203.0.113.2");

        var third = await Send(client, "/test/limited", "172.30.0.150", "203.0.113.3");

        Assert.Equal(HttpStatusCode.TooManyRequests, third.StatusCode);
    }

    [Fact]
    public async Task Health_endpoints_are_never_limited()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        for (var i = 0; i < 20; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await Send(client, "/health", Proxy, "203.0.113.1")).StatusCode);
        }
    }

    [Theory]
    [InlineData("/health")]
    [InlineData("/no-such-path")]
    [InlineData("/test/throws")]
    public async Task Every_response_carries_the_security_headers(string path)
    {
        await using var factory = new ApiFactory();

        var response = await factory.CreateClient().GetAsync(path);

        Assert.Equal("default-src 'none'; frame-ancestors 'none'", Header(response, "Content-Security-Policy"));
        Assert.Equal("max-age=31536000", Header(response, "Strict-Transport-Security"));
        Assert.Equal("nosniff", Header(response, "X-Content-Type-Options"));
        Assert.Equal("no-referrer", Header(response, "Referrer-Policy"));
        Assert.Equal("camera=(), microphone=(), geolocation=(), payment=()", Header(response, "Permissions-Policy"));
        Assert.Equal("DENY", Header(response, "X-Frame-Options"));
        Assert.False(response.Headers.Contains("Server"));
    }

    [Theory]
    [InlineData("/openapi/v1.json")]
    [InlineData("/scalar")]
    [InlineData("/scalar/v1")]
    [InlineData("/scalar/scalar.js")]
    public async Task Api_documentation_is_not_mapped_in_production(string path)
    {
        await using var factory = new ApiFactory { Environment = "Production" };

        var response = await factory.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("default-src 'none'; frame-ancestors 'none'", Header(response, "Content-Security-Policy"));
    }

    [Fact]
    public async Task Outside_production_the_documentation_is_served_by_the_api_alone()
    {
        await using var factory = new ApiFactory();
        var client = factory.CreateClient();

        var document = await client.GetStringAsync("/openapi/v1.json");
        var page = await client.GetAsync("/scalar/v1");
        var html = await page.Content.ReadAsStringAsync();

        Assert.Contains("\"/health/ready\"", document);
        Assert.Equal(HttpStatusCode.OK, page.StatusCode);
        Assert.StartsWith("default-src 'self'; script-src 'self' 'unsafe-inline'", Header(page, "Content-Security-Policy"));
        Assert.DoesNotMatch(ExternalSource(), html);
        var sources = ScriptSource().Matches(html).Select(match => match.Groups[1].Value).ToList();
        Assert.NotEmpty(sources);
        foreach (var source in sources)
        {
            var script = await client.GetAsync(new Uri(new Uri(client.BaseAddress!, "/scalar/v1"), source));
            Assert.Equal(HttpStatusCode.OK, script.StatusCode);
        }
    }

    [Theory]
    [InlineData("ConnectionStrings:Portfolio", "", "ConnectionStrings__Portfolio")]
    [InlineData("ClientAddress:TrustedProxies", "", "ClientAddress__TrustedProxies")]
    [InlineData("RateLimiting:Policies:probe:PermitLimit", "0", "'probe'")]
    public void An_invalid_configuration_stops_start_up_and_names_the_problem(string key, string value, string named)
    {
        using var factory = new ApiFactory { Environment = "Production", Settings = { [key] = value } };

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        Assert.Contains(named, error.ToString());
        Assert.DoesNotContain("unused-test-value", error.ToString());
    }

    [Fact]
    public void An_endpoint_using_an_unconfigured_policy_stops_start_up()
    {
        using var factory = new ApiFactory();
        factory.Settings.Remove($"RateLimiting:Policies:{ApiFactory.PolicyName}:PermitLimit");
        factory.Settings.Remove($"RateLimiting:Policies:{ApiFactory.PolicyName}:Window");

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        Assert.Contains("'probe'", error.ToString());
    }

    private static Task<HttpResponseMessage> Send(HttpClient client, string path, string connection, string visitor)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Add(ApiFactory.ConnectionAddressHeader, connection);
        request.Headers.Add("CF-Connecting-IP", visitor);
        return client.SendAsync(request);
    }

    private static string? Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values) || response.Content.Headers.TryGetValues(name, out values)
            ? string.Join(",", values)
            : null;

    [GeneratedRegex("(src|href)=\"(https?:)?//", RegexOptions.IgnoreCase)]
    private static partial Regex ExternalSource();

    [GeneratedRegex("<script[^>]+src=\"([^\"]+)\"", RegexOptions.IgnoreCase)]
    private static partial Regex ScriptSource();
}
