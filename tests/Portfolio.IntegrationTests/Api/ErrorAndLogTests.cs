using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Portfolio.IntegrationTests.Support;
using Serilog.Events;

namespace Portfolio.IntegrationTests.Api;

[Trait("Unit", "u1-skeleton")]
public sealed class ErrorAndLogTests
{
    private const string TraceId = "4bf92f3577b34da6a3ce929d0e0e4736";

    [Theory]
    [InlineData("GET", "/no-such-path", 404, "not_found")]
    [InlineData("POST", "/health", 405, "method_not_allowed")]
    [InlineData("GET", "/test/status/401", 401, "unauthenticated")]
    [InlineData("GET", "/test/status/403", 403, "forbidden")]
    [InlineData("GET", "/test/status/409", 409, "bad_request")]
    [InlineData("GET", "/test/status/502", 502, "internal_error")]
    [InlineData("GET", "/test/too-large", 413, "request_too_large")]
    public async Task Every_error_is_the_same_problem_document(string method, string path, int status, string code)
    {
        await using var factory = new ApiFactory();

        var response = await factory.CreateClient().SendAsync(new HttpRequestMessage(new HttpMethod(method), path));

        await AssertProblemAsync(response, status, code);
    }

    [Theory]
    [InlineData("application/json", "{not json", 400, "bad_request")]
    [InlineData("text/plain", "name", 415, "unsupported_media_type")]
    public async Task Rejected_request_bodies_use_the_problem_document(string type, string body, int status, string code)
    {
        await using var factory = new ApiFactory();

        var response = await factory.CreateClient().PostAsync("/test/echo", new StringContent(body, Encoding.UTF8, type));

        await AssertProblemAsync(response, status, code);
    }

    [Fact]
    public async Task An_unhandled_exception_hides_its_details_and_logs_them_with_the_same_trace_id()
    {
        await using var factory = new ApiFactory();

        var response = await factory.CreateClient().GetAsync("/test/throws");

        var problem = await AssertProblemAsync(response, 500, "internal_error");
        Assert.DoesNotContain("internal-detail-8812", problem.GetRawText());
        var error = Assert.Single(factory.Log.Events, e => e.Level == LogEventLevel.Error);
        Assert.Contains("internal-detail-8812", error.Exception!.ToString());
        Assert.Equal(problem.GetProperty("traceId").GetString(), Scalar(error, "traceId"));
    }

    [Fact]
    public async Task The_trace_id_of_the_caller_is_in_the_problem_and_in_the_request_summary()
    {
        await using var factory = new ApiFactory();
        var request = new HttpRequestMessage(HttpMethod.Get, "/no-such-path?token=query-secret");
        request.Headers.Add("traceparent", $"00-{TraceId}-00f067aa0ba902b7-01");

        var response = await factory.CreateClient().SendAsync(request);

        var problem = await AssertProblemAsync(response, 404, "not_found");
        Assert.Equal(TraceId, problem.GetProperty("traceId").GetString());
        var summary = Assert.Single(factory.Log.Events, e => e.Properties.ContainsKey("ElapsedMs"));
        Assert.Equal(LogEventLevel.Warning, summary.Level);
        Assert.Equal(TraceId, Scalar(summary, "traceId"));
        Assert.Equal("GET", Scalar(summary, "Method"));
        Assert.Equal("/no-such-path", Scalar(summary, "Path"));
        Assert.Equal("404", Scalar(summary, "Status"));
        Assert.Equal("api", Scalar(summary, "service"));
    }

    [Fact]
    public async Task A_successful_request_is_summarised_at_information_level()
    {
        await using var factory = new ApiFactory();

        await factory.CreateClient().GetAsync("/health");

        var summary = Assert.Single(factory.Log.Events, e => e.Properties.ContainsKey("ElapsedMs"));
        Assert.Equal(LogEventLevel.Information, summary.Level);
    }

    [Fact]
    public async Task Secrets_bodies_and_addresses_never_reach_the_log()
    {
        await using var factory = new ApiFactory();
        var request = new HttpRequestMessage(HttpMethod.Post, "/test/echo?password=query-secret-1")
        {
            Content = JsonContent.Create(new { name = "body-secret-2" }),
        };
        request.Headers.Add("Authorization", "Bearer token-secret-3");
        request.Headers.Add("Cookie", "session=cookie-secret-4");
        request.Headers.Add("CF-Connecting-IP", "203.0.113.77");
        request.Headers.Add(ApiFactory.ConnectionAddressHeader, "172.30.0.10");
        var client = factory.CreateClient();

        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(request)).StatusCode);
        await client.GetAsync("/health/ready");

        var log = factory.Log.AllText;
        foreach (var forbidden in new[]
                 {
                     "query-secret-1", "body-secret-2", "token-secret-3", "cookie-secret-4",
                     "203.0.113.77", "172.30.0.10", "unused-test-value",
                 })
        {
            Assert.DoesNotContain(forbidden, log);
        }
    }

    private static string? Scalar(LogEvent logEvent, string name) =>
        (logEvent.Properties[name] as ScalarValue)?.Value?.ToString();

    private static async Task<JsonElement> AssertProblemAsync(HttpResponseMessage response, int status, string code)
    {
        Assert.Equal(status, (int)response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType!.MediaType);
        var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal($"urn:portfolio:error:{code}", problem.GetProperty("type").GetString());
        Assert.Equal(code, problem.GetProperty("code").GetString());
        Assert.Equal(status, problem.GetProperty("status").GetInt32());
        Assert.NotEmpty(problem.GetProperty("title").GetString()!);
        Assert.NotEmpty(problem.GetProperty("traceId").GetString()!);
        Assert.False(problem.TryGetProperty("errors", out _));
        return problem;
    }
}
