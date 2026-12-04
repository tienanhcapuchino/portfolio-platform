using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Npgsql;
using Portfolio.Application.Health;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>
/// Readiness of the database: reachable with the portfolio role, the role still unprivileged and
/// every migration known to this build applied. Migrations unknown to this build are ignored so a
/// rolled back image stays ready. Reads here are never retried.
/// </summary>
public sealed partial class DatabaseReadinessProbe(
    NpgsqlDataSource dataSource,
    TimeProvider timeProvider,
    ILogger<DatabaseReadinessProbe> logger) : IReadinessProbe
{
    public async Task<IReadOnlyList<HealthCheckEntry>> ProbeAsync(CancellationToken cancellationToken)
    {
        try
        {
            await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
            var violations = await RoleInspector.FindViolationsAsync(connection, cancellationToken);
            if (violations.Count > 0)
            {
                LogRoleViolation(string.Join(", ", violations));
            }

            var pending = await CountPendingMigrationsAsync(connection, cancellationToken);
            if (pending > 0)
            {
                LogPendingMigrations(pending);
            }

            return
            [
                new(ReadinessCheckNames.Database, true),
                new(ReadinessCheckNames.Role, violations.Count == 0),
                new(ReadinessCheckNames.Migrations, pending == 0),
            ];
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // Drop pooled connections so the next check opens a fresh one after an outage.
            dataSource.Clear();

            // Only the type and SQLSTATE: provider messages can name hosts and addresses.
            LogDatabaseUnreachable(exception.GetType().Name, (exception as PostgresException)?.SqlState ?? "-");
            return ReadinessCheckNames.All.Select(name => new HealthCheckEntry(name, false)).ToList();
        }
    }

    private async Task<int> CountPendingMigrationsAsync(NpgsqlConnection connection, CancellationToken cancellationToken)
    {
        var options = new DbContextOptionsBuilder<PortfolioDbContext>();
        options.UsePortfolioDatabase(connection, timeProvider);
        await using var context = new PortfolioDbContext(options.Options);
        return (await context.Database.GetPendingMigrationsAsync(cancellationToken)).Count();
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The database role breaks the least privilege rule: {Violations}")]
    private partial void LogRoleViolation(string violations);

    [LoggerMessage(Level = LogLevel.Warning, Message = "{PendingCount} database migrations are not applied")]
    private partial void LogPendingMigrations(int pendingCount);

    [LoggerMessage(Level = LogLevel.Warning, Message = "The database readiness check failed: {ErrorType} {SqlState}")]
    private partial void LogDatabaseUnreachable(string errorType, string sqlState);
}
