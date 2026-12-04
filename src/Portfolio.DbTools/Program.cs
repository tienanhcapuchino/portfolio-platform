using Portfolio.Infrastructure.Logging;
using Serilog;

namespace Portfolio.DbTools;

// An explicit namespaced entry point: a global "Program" would clash with the API's in the tests.
internal static class DbToolsEntryPoint
{
    private static async Task<int> Main(string[] args)
    {
        // The isolation check only prints to the console: database names of other applications on
        // the shared instance do not belong in the portfolio log store.
        var isolation = args is ["check-isolation", ..];

        await using var logger = new LoggerConfiguration()
            .ConfigurePortfolioLogging(
                "migrator",
                isolation ? null : Environment.GetEnvironmentVariable("Seq__Url"),
                Environment.GetEnvironmentVariable("Seq__ApiKey"))
            .CreateLogger();

        return await new DbToolsApp(Environment.GetEnvironmentVariable, logger, new ProcessBundleRunner()).RunAsync(args);
    }
}
