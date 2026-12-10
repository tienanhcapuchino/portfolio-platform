using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Configuration;
using Portfolio.Infrastructure.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Api.Commands;

/// <summary>
/// <c>reset-admin-2fa</c>: removes two factor of the one admin account (the key, the recovery codes and
/// any pending ticket) and ends every session, so the next login sets two factor up again (BR16). It
/// runs by hand on the server (<c>release.sh reset-admin-2fa</c>), needs only the connection, never
/// the encryption key, never depends on <c>AdminAuth__Enabled</c>, and prints one fixed line with no
/// email, key or code in it.
/// </summary>
/// <remarks>
/// Exit codes: 0 reset or two factor was not on, 1 an unexpected failure (for example no database),
/// 2 wrong input (an option, or no connection configured), 3 there is no admin account.
/// </remarks>
public static partial class ResetAdmin2faCommand
{
    public const string Name = "reset-admin-2fa";

    public const int Succeeded = 0;
    public const int Failed = 1;
    public const int InvalidInput = 2;
    public const int NoAccount = 3;

    public static bool IsRequested(IReadOnlyList<string> args) =>
        args.Count > 0 && string.Equals(args[0], Name, StringComparison.Ordinal);

    /// <param name="args">The command line, starting with <see cref="Name"/>.</param>
    /// <param name="read">Returns the value of a variable or configuration key, or null.</param>
    public static async Task<int> RunAsync(
        IReadOnlyList<string> args,
        Func<string, string?> read,
        TimeProvider clock,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(args);
        ArgumentNullException.ThrowIfNull(read);
        ArgumentNullException.ThrowIfNull(clock);
        ArgumentNullException.ThrowIfNull(logger);

        if (args.Count > 1)
        {
            LogUnknownOption(logger, Name);
            return InvalidInput;
        }

        var connectionString = read(ApiSettings.ConnectionStringKey);
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            LogMissingConnection(logger, PortfolioConnectionString.EnvironmentVariable);
            return InvalidInput;
        }

        try
        {
            var options = new DbContextOptionsBuilder<PortfolioDbContext>();
            options.UsePortfolioDatabase(
                PortfolioConnectionString.Build(connectionString, PortfolioConnectionString.MigratorMaxPoolSize),
                clock);
            await using var db = new PortfolioDbContext(options.Options);

            switch (await new ResetAdminTwoFactorService(db, clock, new SecurityAudit(db, clock, NullLogger.Instance)).ResetAsync(cancellationToken))
            {
                case ResetTwoFactorOutcome.Reset:
                    LogReset(logger);
                    return Succeeded;
                case ResetTwoFactorOutcome.NotEnabled:
                    LogNotEnabled(logger);
                    return Succeeded;
                default:
                    LogNoAccount(logger);
                    return NoAccount;
            }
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

    [LoggerMessage(Level = LogLevel.Information, Message = "2FA reset")]
    private static partial void LogReset(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "2FA was not enabled")]
    private static partial void LogNotEnabled(ILogger logger);

    [LoggerMessage(Level = LogLevel.Error, Message = "There is no admin account; nothing was written")]
    private static partial void LogNoAccount(ILogger logger);

    [LoggerMessage(Level = LogLevel.Error, Message = "Resetting two factor failed with {ErrorType}; nothing was written")]
    private static partial void LogFailed(ILogger logger, string errorType);
}
