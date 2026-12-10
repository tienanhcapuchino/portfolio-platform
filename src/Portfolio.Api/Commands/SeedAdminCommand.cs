using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Configuration;
using Portfolio.Infrastructure.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Api.Commands;

/// <summary>
/// <c>seed-admin</c>: creates the one admin account from <c>ADMIN_SEED_EMAIL</c> and
/// <c>ADMIN_SEED_PASSWORD</c>, or changes its password when the email is the same (BR1.1 to BR1.6).
/// It never prints, logs or stores the password: the messages only say what was done. It runs
/// before the web host is built, whether or not the admin login is enabled, and only by hand
/// (<c>release.sh seed-admin</c> on the server).
/// </summary>
/// <remarks>
/// Exit codes: 0 done, 1 an unexpected failure (for example no database), 2 wrong input or
/// configuration, 3 an account with another email exists.
/// </remarks>
public static partial class SeedAdminCommand
{
    public const string Name = "seed-admin";
    public const string EmailVariable = "ADMIN_SEED_EMAIL";
    public const string PasswordVariable = "ADMIN_SEED_PASSWORD";

    public const int Succeeded = 0;
    public const int Failed = 1;
    public const int InvalidInput = 2;
    public const int OtherAccountExists = 3;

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

        // Nothing is read from or written to the database before every input is known to be good.
        var email = read(EmailVariable);
        var password = read(PasswordVariable);
        var valid = true;
        if (!EmailAddressRule.IsValid(email))
        {
            LogBadEmail(logger, EmailVariable, Portfolio.Domain.Admin.AdminAccount.EmailMaxLength);
            valid = false;
        }

        if (string.IsNullOrEmpty(password))
        {
            LogMissingPassword(logger, PasswordVariable);
            valid = false;
        }

        AdminAuthSettings? settings = null;
        try
        {
            settings = AdminAuthSettings.LoadForCommand(read);
        }
        catch (ConfigurationException exception)
        {
            foreach (var problem in exception.Problems)
            {
                LogConfigurationProblem(logger, problem);
            }

            valid = false;
        }

        var connectionString = read(ApiSettings.ConnectionStringKey);
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            LogMissingConnection(logger, PortfolioConnectionString.EnvironmentVariable);
            valid = false;
        }

        if (!valid)
        {
            return InvalidInput;
        }

        try
        {
            var options = new DbContextOptionsBuilder<PortfolioDbContext>();
            options.UsePortfolioDatabase(
                PortfolioConnectionString.Build(connectionString!, PortfolioConnectionString.MigratorMaxPoolSize),
                clock);
            await using var db = new PortfolioDbContext(options.Options);

            var seed = new SeedAdminService(db, new PasswordHasher(settings!.PasswordIterations), clock, new SecurityAudit(db, clock, NullLogger.Instance));
            switch (await seed.SeedAsync(email!, password!, cancellationToken))
            {
                case SeedAdminOutcome.Created:
                    LogCreated(logger);
                    return Succeeded;
                case SeedAdminOutcome.PasswordChanged:
                    LogPasswordChanged(logger);
                    return Succeeded;
                default:
                    LogOtherAccount(logger);
                    return OtherAccountExists;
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

    [LoggerMessage(Level = LogLevel.Error, Message = "Variable {Variable} is missing, empty or not an email address of at most {MaxLength} characters; nothing was written")]
    private static partial void LogBadEmail(ILogger logger, string variable, int maxLength);

    [LoggerMessage(Level = LogLevel.Error, Message = "Variable {Variable} is missing or empty; nothing was written")]
    private static partial void LogMissingPassword(ILogger logger, string variable);

    [LoggerMessage(Level = LogLevel.Error, Message = "Configuration problem: {Problem}; nothing was written")]
    private static partial void LogConfigurationProblem(ILogger logger, string problem);

    [LoggerMessage(Level = LogLevel.Error, Message = "Missing required variable {Variable}; nothing was written")]
    private static partial void LogMissingConnection(ILogger logger, string variable);

    [LoggerMessage(Level = LogLevel.Information, Message = "Admin account created")]
    private static partial void LogCreated(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "Admin password changed")]
    private static partial void LogPasswordChanged(ILogger logger);

    [LoggerMessage(Level = LogLevel.Error, Message = "An admin account with another email already exists; there is only one admin account and nothing was written")]
    private static partial void LogOtherAccount(ILogger logger);

    [LoggerMessage(Level = LogLevel.Error, Message = "Writing the admin account failed with {ErrorType}; nothing was written")]
    private static partial void LogFailed(ILogger logger, string errorType);
}
