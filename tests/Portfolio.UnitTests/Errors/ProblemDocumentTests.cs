using Portfolio.Application.Errors;

namespace Portfolio.UnitTests.Errors;

[Trait("Unit", "u1-skeleton")]
public sealed class ProblemDocumentTests
{
    [Theory]
    [InlineData(400, "bad_request")]
    [InlineData(401, "unauthenticated")]
    [InlineData(403, "forbidden")]
    [InlineData(404, "not_found")]
    [InlineData(405, "method_not_allowed")]
    [InlineData(413, "request_too_large")]
    [InlineData(415, "unsupported_media_type")]
    [InlineData(418, "bad_request")]
    [InlineData(429, "rate_limited")]
    [InlineData(500, "internal_error")]
    [InlineData(503, "internal_error")]
    public void Framework_errors_map_to_a_code(int status, string code)
    {
        Assert.Equal(code, ErrorMap.CodeForFrameworkStatus(status));
    }

    [Fact]
    public void A_problem_carries_the_urn_type_and_the_trace_id()
    {
        var problem = ProblemDocument.Create(422, ErrorCodes.ValidationFailed, "abc", [new FieldError("title", "required")]);

        Assert.Equal("urn:portfolio:error:validation_failed", problem.Type);
        Assert.Equal("Validation failed", problem.Title);
        Assert.Equal(422, problem.Status);
        Assert.Equal("abc", problem.TraceId);
        Assert.Equal("title", Assert.Single(problem.Errors!).Field);
    }

    [Theory]
    [InlineData(200, "not_found", "abc")]
    [InlineData(404, "", "abc")]
    [InlineData(404, "not_found", " ")]
    public void An_incomplete_problem_is_refused(int status, string code, string traceId)
    {
        Assert.ThrowsAny<ArgumentException>(() => ProblemDocument.Create(status, code, traceId));
    }

    [Fact]
    public void Codes_are_unique_and_every_framework_code_is_listed()
    {
        Assert.Equal(ErrorCodes.All.Count, ErrorCodes.All.Distinct().Count());
        Assert.All(Enumerable.Range(400, 200), status => Assert.Contains(ErrorMap.CodeForFrameworkStatus(status), ErrorCodes.All));
    }
}
