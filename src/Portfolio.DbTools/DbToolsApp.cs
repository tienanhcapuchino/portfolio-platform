using Npgsql;
using Portfolio.Infrastructure.Persistence;
using Serilog;

namespace Portfolio.DbTools;

/// <summary>
/// Commands of the migrator image:
/// <c>preflight</c> checks the database role; <c>migrate [--bundle path]</c> runs the preflight
/// and then the EF Core migration bundle; <c>check-isolation</c> proves the portfolio login cannot
/// reach other databases. Exit codes: 0 success, 1 failure, 2 usage or configuration error.
/// </summary>
public sealed class DbToolsApp(Func<string, string?> environment, ILogger logger, IBundleRunner bundleRunner)
{
    public const int Success = 0;
    public const int Failure = 1;
    public const int UsageError = 2;
    public const string DefaultBundlePath = "/app/efbundle";

    public async Task<int> RunAsync(string[] arguments, CancellationToken cancellationToken = default)
    {
        var command = arguments.Length > 0 ? arguments[0] : string.Empty;
        if (command is not ("preflight" or "migrate" or "check-isolation"))
        {
            logger.Error("Usage: preflight | migrate [--bundle <path>] | check-isolation");
            return UsageError;
        }

        var configured = environment(PortfolioConnectionString.EnvironmentVariable);
        if (string.IsNullOrWhiteSpace(configured))
        {
            logger.Error("Missing required configuration variable {Variable}", PortfolioConnectionString.EnvironmentVariable);
            return UsageError;
        }

        string connectionString;
        try
        {
            connectionString = PortfolioConnectionString.Build(configured, PortfolioConnectionString.MigratorMaxPoolSize);
        }
        catch (InvalidOperationException exception)
        {
            logger.Error("{Reason}", exception.Message);
            return UsageError;
        }

        return command switch
        {
            "preflight" => await PreflightAsync(connectionString, cancellationToken),
            "migrate" => await MigrateAsync(connectionString, BundlePath(arguments), cancellationToken),
            _ => await CheckIsolationAsync(connectionString, cancellationToken),
        };
    }

    private static string BundlePath(string[] arguments)
    {
        var index = Array.IndexOf(arguments, "--bundle");
        return index >= 0 && index + 1 < arguments.Length ? arguments[index + 1] : DefaultBundlePath;
    }

    private async Task<int> PreflightAsync(string connectionString, CancellationToken cancellationToken)
    {
        IReadOnlyList<string> violations;
        try
        {
            await using var connection = new NpgsqlConnection(connectionString);
            await connection.OpenAsync(cancellationToken);
            violations = await RoleInspector.FindViolationsAsync(connection, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.Error(
                "Cannot reach the portfolio database ({ErrorType} {SqlState}). Check the database preparation step in deploy/README.md",
                exception.GetType().Name,
                (exception as PostgresException)?.SqlState ?? "-");
            return Failure;
        }

        if (violations.Count > 0)
        {
            logger.Error("Refusing to continue: the database role has {Violations}", string.Join(", ", violations));
            return Failure;
        }

        logger.Information("The database role satisfies the least privilege rule");
        return Success;
    }

    private async Task<int> MigrateAsync(string connectionString, string bundlePath, CancellationToken cancellationToken)
    {
        var preflight = await PreflightAsync(connectionString, cancellationToken);
        if (preflight != Success)
        {
            return preflight;
        }

        try
        {
            var exitCode = await bundleRunner.RunAsync(
                bundlePath,
                line => logger.Information("migration bundle: {Line}", line),
                cancellationToken);
            if (exitCode != 0)
            {
                logger.Error("The migration bundle failed with exit code {ExitCode}", exitCode);
                return Failure;
            }
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.Error(exception, "The migration bundle could not be run");
            return Failure;
        }

        logger.Information("Database migrations are up to date");
        return Success;
    }

    private async Task<int> CheckIsolationAsync(string connectionString, CancellationToken cancellationToken)
    {
        var report = await IsolationCheck.RunAsync(connectionString, cancellationToken);
        if (!report.BaselineSucceeded)
        {
            logger.Error("Isolation check FAILED: could not sign in to the portfolio database ({Detail})", report.BaselineDetail);
            return Failure;
        }

        foreach (var attempt in report.Attempts)
        {
            logger.Information("Isolation check: database {Database}: {Outcome} ({Detail})", attempt.Database, attempt.Outcome, attempt.Detail);
        }

        if (!report.Passed)
        {
            logger.Error("Isolation check FAILED: every other database must reject the portfolio login by an authentication rule");
            return Failure;
        }

        logger.Information("Isolation check passed for {Count} other databases", report.Attempts.Count);
        return Success;
    }
}
