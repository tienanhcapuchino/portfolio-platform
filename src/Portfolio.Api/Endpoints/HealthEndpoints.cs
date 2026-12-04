using Portfolio.Application.Health;

namespace Portfolio.Api.Endpoints;

public sealed record LivenessResponse(string Status);

public sealed record ReadinessCheckResponse(string Name, string Status);

public sealed record ReadinessResponse(string Status, IReadOnlyList<ReadinessCheckResponse> Checks);

/// <summary>
/// Liveness depends on nothing outside the process. Readiness reflects the database; it only ever
/// names the checks and their verdict. Health endpoints are never rate limited.
/// </summary>
public sealed class HealthEndpoints : IEndpointModule
{
    private const string Healthy = "healthy";
    private const string Unhealthy = "unhealthy";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/health", (HttpContext context) =>
            {
                context.Response.Headers.CacheControl = "no-store";
                return TypedResults.Ok(new LivenessResponse(Healthy));
            })
            .WithName("getHealth")
            .WithTags("Health");

        endpoints.MapGet("/health/ready", async (HttpContext context, ReadinessService readiness) =>
            {
                var report = await readiness.GetAsync(context.RequestAborted);
                context.Response.Headers.CacheControl = "no-store";
                var body = new ReadinessResponse(
                    Verdict(report.IsHealthy),
                    report.Checks.Select(check => new ReadinessCheckResponse(check.Name, Verdict(check.Healthy))).ToList());
                return Results.Json(
                    body,
                    statusCode: report.IsHealthy ? StatusCodes.Status200OK : StatusCodes.Status503ServiceUnavailable);
            })
            .Produces<ReadinessResponse>(StatusCodes.Status200OK)
            .Produces<ReadinessResponse>(StatusCodes.Status503ServiceUnavailable)
            .WithName("getReadiness")
            .WithTags("Health");
    }

    private static string Verdict(bool healthy) => healthy ? Healthy : Unhealthy;
}
