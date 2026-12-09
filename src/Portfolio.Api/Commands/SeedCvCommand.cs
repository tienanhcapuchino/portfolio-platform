using Microsoft.EntityFrameworkCore;
using Portfolio.Infrastructure.Content.Seeding;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Api.Commands;

/// <summary>
/// <c>seed-cv</c>: writes the owner's real content from the CV (<see cref="CvContent"/>). Unlike
/// <c>seed-sample</c> it is meant for production too, so it has no environment gate; it is still
/// only ever started by hand, never by the api, the migrator or a deploy. It only creates: a record
/// whose key exists is left alone, so running it again, or after editing in the admin, changes
/// nothing.
/// </summary>
public static partial class SeedCvCommand
{
    public const string Name = "seed-cv";

    public const int Succeeded = 0;
    public const int Refused = 1;
    public const int Failed = 2;

    public static bool IsRequested(IReadOnlyList<string> args) =>
        args.Count > 0 && string.Equals(args[0], Name, StringComparison.Ordinal);

    public static async Task<int> RunAsync(
        IReadOnlyList<string> args,
        string? connectionString,
        TimeProvider clock,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(args);
        ArgumentNullException.ThrowIfNull(clock);
        ArgumentNullException.ThrowIfNull(logger);

        if (args.Count > 1)
        {
            LogUnknownOption(logger, Name);
            return Refused;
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

            var result = await ContentSeeder.SeedAsync(db, CvContent.Build(clock.GetUtcNow()), cancellationToken);
            LogSeeded(logger, result.Created, result.Skipped);
            return Succeeded;
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The message of a provider error can name the database host; only the type is logged.
            LogFailed(logger, exception.GetType().Name);
            return Failed;
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Refused: {Command} takes no options; nothing was written")]
    private static partial void LogUnknownOption(ILogger logger, string command);

    [LoggerMessage(Level = LogLevel.Error, Message = "Missing required variable {Variable}; nothing was written")]
    private static partial void LogMissingConnection(ILogger logger, string variable);

    [LoggerMessage(Level = LogLevel.Information, Message = "CV content written: {Created} created, {Skipped} skipped because their key exists")]
    private static partial void LogSeeded(ILogger logger, int created, int skipped);

    [LoggerMessage(Level = LogLevel.Error, Message = "Writing the CV content failed with {ErrorType}; nothing was written")]
    private static partial void LogFailed(ILogger logger, string errorType);
}
