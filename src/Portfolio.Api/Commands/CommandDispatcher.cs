using Portfolio.Application.Configuration;
using Portfolio.Infrastructure.Logging;
using Serilog;

namespace Portfolio.Api.Commands;

/// <summary>
/// The command line tools of the api image (<c>seed-sample</c>, <c>seed-cv</c>, <c>seed-admin</c>,
/// <c>reset-admin-2fa</c>), run by hand on the server. A command never starts the web host: it reads
/// its settings from the environment of that one run, writes to its own logger and returns an exit code.
/// </summary>
internal static class CommandDispatcher
{
    /// <summary>Runs the command named by <paramref name="args"/>, if there is one.</summary>
    /// <returns>The exit code of the command, or null when the arguments name no command.</returns>
    public static Task<int?> TryRunAsync(IReadOnlyList<string> args)
    {
        ArgumentNullException.ThrowIfNull(args);

        if (SeedSampleCommand.IsRequested(args))
        {
            return RunAsync(
                SeedSampleCommand.Name,
                (configuration, logger) => SeedSampleCommand.RunAsync(
                    args,
                    Environment.GetEnvironmentVariable(SeedSampleCommand.EnvironmentVariable),
                    configuration[ApiSettings.ConnectionStringKey],
                    TimeProvider.System,
                    logger,
                    CancellationToken.None));
        }

        if (SeedDesignMockCommand.IsRequested(args))
        {
            return RunAsync(
                SeedDesignMockCommand.Name,
                (configuration, logger) => SeedDesignMockCommand.RunAsync(
                    args,
                    Environment.GetEnvironmentVariable(SeedDesignMockCommand.EnvironmentVariable),
                    configuration[ApiSettings.ConnectionStringKey],
                    key => configuration[key],
                    TimeProvider.System,
                    logger,
                    CancellationToken.None));
        }

        if (SeedCvCommand.IsRequested(args))
        {
            return RunAsync(
                SeedCvCommand.Name,
                (configuration, logger) => SeedCvCommand.RunAsync(
                    args,
                    configuration[ApiSettings.ConnectionStringKey],
                    TimeProvider.System,
                    logger,
                    CancellationToken.None));
        }

        if (SeedAdminCommand.IsRequested(args))
        {
            // Reads the account and the connection from the environment of this one run; the password is
            // never logged and the command does not depend on AdminAuth__Enabled.
            return RunAsync(
                SeedAdminCommand.Name,
                (configuration, logger) => SeedAdminCommand.RunAsync(
                    args,
                    key => configuration[key],
                    TimeProvider.System,
                    logger,
                    CancellationToken.None));
        }

        if (ResetAdmin2faCommand.IsRequested(args))
        {
            // Needs only the connection: no encryption key and no AdminAuth__Enabled; prints one fixed line.
            return RunAsync(
                ResetAdmin2faCommand.Name,
                (configuration, logger) => ResetAdmin2faCommand.RunAsync(
                    args,
                    key => configuration[key],
                    TimeProvider.System,
                    logger,
                    CancellationToken.None));
        }

        return Task.FromResult<int?>(null);
    }

    private static async Task<int?> RunAsync(string name, Func<IConfiguration, Microsoft.Extensions.Logging.ILogger, Task<int>> run)
    {
        var configuration = new ConfigurationBuilder().AddEnvironmentVariables().Build();
        using var logs = LoggerFactory.Create(logging => logging.AddSerilog(
            new LoggerConfiguration().ConfigurePortfolioLogging("api", null, null).CreateLogger(),
            dispose: true));

        return await run(configuration, logs.CreateLogger(name));
    }
}
