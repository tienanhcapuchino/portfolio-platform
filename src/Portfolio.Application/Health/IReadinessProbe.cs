namespace Portfolio.Application.Health;

/// <summary>One named readiness check. Nothing but the name and the verdict ever leaves the API.</summary>
public sealed record HealthCheckEntry(string Name, bool Healthy);

/// <summary>Runs the real readiness checks against external dependencies.</summary>
public interface IReadinessProbe
{
    Task<IReadOnlyList<HealthCheckEntry>> ProbeAsync(CancellationToken cancellationToken);
}
