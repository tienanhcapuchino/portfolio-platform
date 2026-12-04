using Npgsql;
using Portfolio.DbTools;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Support;
using Serilog;

namespace Portfolio.IntegrationTests.DbTools;

/// <summary>Uses its own server because it edits pg_hba.conf.</summary>
[Trait("Unit", "u1-skeleton")]
public sealed class IsolationCheckTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task It_passes_when_every_other_database_rejects_the_login_by_rule()
    {
        var database = await postgres.CreateDatabaseAsync();
        await PrependHbaRulesAsync(
            $"host {database.Name} {database.Role} all scram-sha-256",
            $"host all {database.Role} all reject");

        var report = await IsolationCheck.RunAsync(database.ConnectionString, CancellationToken.None);

        Assert.True(report.Passed);
        Assert.Contains(report.Attempts, a => a.Database == "postgres");
        Assert.All(report.Attempts, a => Assert.Equal(AttemptOutcome.RejectedByAuthenticationRule, a.Outcome));
    }

    [Fact]
    public async Task It_fails_when_another_database_lets_the_login_in()
    {
        var database = await postgres.CreateDatabaseAsync();

        var report = await IsolationCheck.RunAsync(database.ConnectionString, CancellationToken.None);

        Assert.False(report.Passed);
        Assert.Contains(report.Attempts, a => a.Database == "postgres" && a.Outcome == AttemptOutcome.Connected);
    }

    [Fact]
    public async Task It_fails_when_the_refusal_is_not_an_authentication_rule()
    {
        var database = await postgres.CreateDatabaseAsync();
        var locked = PostgresFixture.NewName("locked");
        await postgres.ExecuteAsAdminAsync($"CREATE DATABASE {locked}");
        await postgres.ExecuteAsAdminAsync($"REVOKE CONNECT ON DATABASE {locked} FROM PUBLIC");
        await PrependHbaRulesAsync(
            $"host {database.Name},{locked} {database.Role} all scram-sha-256",
            $"host all {database.Role} all reject");

        var report = await IsolationCheck.RunAsync(database.ConnectionString, CancellationToken.None);

        Assert.False(report.Passed);
        var attempt = Assert.Single(report.Attempts, a => a.Database == locked);
        Assert.Equal(AttemptOutcome.Inconclusive, attempt.Outcome);
    }

    [Fact]
    public async Task It_fails_when_the_portfolio_login_itself_does_not_work()
    {
        var database = await postgres.CreateDatabaseAsync();
        var wrong = new NpgsqlConnectionStringBuilder(database.ConnectionString) { Password = PostgresFixture.NewPassword() };
        var log = new CollectingSink();
        await using var logger = new LoggerConfiguration().WriteTo.Sink(log).CreateLogger();
        var app = new DbToolsApp(
            name => name == PortfolioConnectionString.EnvironmentVariable ? wrong.ConnectionString : null,
            logger,
            new ProcessBundleRunner());

        var exitCode = await app.RunAsync(["check-isolation"]);

        Assert.Equal(DbToolsApp.Failure, exitCode);
        Assert.Contains("could not sign in", log.AllText);
    }

    private async Task PrependHbaRulesAsync(params string[] rules)
    {
        var lines = string.Join("\\n", rules);
        var result = await postgres.Container.ExecAsync(
        [
            "sh", "-c",
            $"f=\"$PGDATA/pg_hba.conf\"; {{ printf '{lines}\\n'; cat \"$f\"; }} > /tmp/hba && cat /tmp/hba > \"$f\"",
        ]);
        Assert.True(result.ExitCode == 0, result.Stderr);
        await postgres.ExecuteAsAdminAsync("SELECT pg_reload_conf()");
        await Task.Delay(TimeSpan.FromMilliseconds(500));
    }
}
