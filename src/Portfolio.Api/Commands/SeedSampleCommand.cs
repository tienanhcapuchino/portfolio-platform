using Microsoft.EntityFrameworkCore;
using Portfolio.Infrastructure.Content.Seeding;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Api.Commands;

/// <summary>
/// <c>seed-sample [--scale]</c>: writes the sample content (BR6.1 to BR6.3). It runs before the web
/// host is built and only when <c>ASPNETCORE_ENVIRONMENT</c> is set, explicitly, to Development,
/// Testing or E2E; anything else, an unset variable included, refuses and writes nothing. Nothing
/// else in the product starts it: not the api, not the migrator, not a deploy.
/// </summary>
public static partial class SeedSampleCommand
{
    public const string Name = "seed-sample";
    public const string ScaleOption = "--scale";
    public const string EnvironmentVariable = "ASPNETCORE_ENVIRONMENT";

    public const int Succeeded = 0;
    public const int Refused = 1;
    public const int Failed = 2;

    private static readonly string[] AllowedEnvironments = ["Development", "Testing", "E2E"];

    public static bool IsRequested(IReadOnlyList<string> args) =>
        args.Count > 0 && string.Equals(args[0], Name, StringComparison.Ordinal);

    /// <param name="args">The command line, starting with <see cref="Name"/>.</param>
    /// <param name="environment">The value of <see cref="EnvironmentVariable"/>, or null when unset.</param>
    /// <param name="connectionString">The configured PostgreSQL connection string, or null.</param>
    /// <returns>The exit code.</returns>
    public static async Task<int> RunAsync(
        IReadOnlyList<string> args,
        string? environment,
        string? connectionString,
        TimeProvider clock,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(args);
        ArgumentNullException.ThrowIfNull(clock);
        ArgumentNullException.ThrowIfNull(logger);

        if (environment is null || !AllowedEnvironments.Contains(environment, StringComparer.Ordinal))
        {
            LogRefusedEnvironment(logger, EnvironmentVariable, string.Join(", ", AllowedEnvironments));
            return Refused;
        }

        var scale = false;
        foreach (var option in args.Skip(1))
        {
            if (!string.Equals(option, ScaleOption, StringComparison.Ordinal))
            {
                LogUnknownOption(logger, Name, ScaleOption);
                return Refused;
            }

            scale = true;
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            LogMissingConnection(logger, PortfolioConnectionString.EnvironmentVariable);
            return Failed;
        }

        try
        {
            var options = new DbContextOptionsBuilder<PortfolioDbContext>();
            options.UsePortfolioDatabase(
                PortfolioConnectionString.Build(connectionString, PortfolioConnectionString.MigratorMaxPoolSize),
                clock);
            await using var db = new PortfolioDbContext(options.Options);

            var now = clock.GetUtcNow();
            var set = scale ? SampleContent.Scale(now) : SampleContent.Standard(now);
            var result = await ContentSeeder.SeedAsync(db, set, cancellationToken);
            LogSeeded(logger, scale ? "scale" : "standard", result.Created, result.Skipped);
            LogMessagesSeeded(logger, result.MessagesCreated, result.MessagesSkipped);
            return Succeeded;
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The message of a provider error can name the database host; only the type is logged.
            LogFailed(logger, exception.GetType().Name);
            return Failed;
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Refused: {Variable} must be set to one of {Allowed}; nothing was written")]
    private static partial void LogRefusedEnvironment(ILogger logger, string variable, string allowed);

    [LoggerMessage(Level = LogLevel.Error, Message = "Refused: {Command} takes only {Option}; nothing was written")]
    private static partial void LogUnknownOption(ILogger logger, string command, string option);

    [LoggerMessage(Level = LogLevel.Error, Message = "Missing required variable {Variable}; nothing was written")]
    private static partial void LogMissingConnection(ILogger logger, string variable);

    [LoggerMessage(Level = LogLevel.Information, Message = "Sample data ({Set}) written: {Created} created, {Skipped} skipped because their key exists")]
    private static partial void LogSeeded(ILogger logger, string set, int created, int skipped);

    [LoggerMessage(Level = LogLevel.Information, Message = "Sample contact messages: {Created} created, {Skipped} skipped because their sender exists")]
    private static partial void LogMessagesSeeded(ILogger logger, int created, int skipped);

    [LoggerMessage(Level = LogLevel.Error, Message = "Writing the sample data failed with {ErrorType}; nothing was written")]
    private static partial void LogFailed(ILogger logger, string errorType);
}
