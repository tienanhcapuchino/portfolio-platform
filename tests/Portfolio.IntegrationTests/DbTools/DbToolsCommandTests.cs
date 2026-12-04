using Portfolio.DbTools;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Support;
using Serilog;

namespace Portfolio.IntegrationTests.DbTools;

[Trait("Unit", "u1-skeleton")]
[Collection(PostgresCollection.Name)]
public sealed class DbToolsCommandTests(PostgresFixture postgres)
{
    private readonly CollectingSink _log = new();
    private readonly RecordingBundleRunner _bundle = new();

    [Theory]
    [InlineData("SUPERUSER", "SUPERUSER")]
    [InlineData("CREATEDB", "CREATEDB")]
    [InlineData("CREATEROLE", "CREATEROLE")]
    [InlineData("REPLICATION", "REPLICATION")]
    [InlineData("BYPASSRLS", "BYPASSRLS")]
    public async Task A_privileged_role_stops_the_migration_before_the_bundle(string attribute, string violation)
    {
        var database = await postgres.CreateDatabaseAsync(attribute);

        var exitCode = await Run(database.ConnectionString, "migrate");

        Assert.Equal(DbToolsApp.Failure, exitCode);
        Assert.Equal(0, _bundle.Calls);
        Assert.Contains(violation, _log.AllText);
    }

    [Fact]
    public async Task A_role_that_is_a_member_of_another_role_is_refused()
    {
        var database = await postgres.CreateDatabaseAsync();
        var group = PostgresFixture.NewName("grp");
        await postgres.ExecuteAsAdminAsync($"CREATE ROLE {group}; GRANT {group} TO {database.Role}");

        var exitCode = await Run(database.ConnectionString, "preflight");

        Assert.Equal(DbToolsApp.Failure, exitCode);
        Assert.Contains("MEMBER_OF_ANOTHER_ROLE", _log.AllText);
    }

    [Fact]
    public async Task An_unprivileged_role_runs_the_bundle_and_forwards_its_output()
    {
        var database = await postgres.CreateDatabaseAsync();

        var exitCode = await Run(database.ConnectionString, "migrate", "--bundle", "/tmp/bundle");

        Assert.Equal(DbToolsApp.Success, exitCode);
        Assert.Equal("/tmp/bundle", _bundle.Path);
        Assert.Contains("Applying migration", _log.AllText);
    }

    [Fact]
    public async Task A_failing_bundle_fails_the_command()
    {
        var database = await postgres.CreateDatabaseAsync();
        _bundle.ExitCode = 7;

        Assert.Equal(DbToolsApp.Failure, await Run(database.ConnectionString, "migrate"));
    }

    [Fact]
    public async Task A_missing_connection_variable_is_named()
    {
        var exitCode = await Run(null, "migrate");

        Assert.Equal(DbToolsApp.UsageError, exitCode);
        Assert.Contains(PortfolioConnectionString.EnvironmentVariable, _log.AllText);
        Assert.Equal(0, _bundle.Calls);
    }

    [Fact]
    public async Task An_unreachable_database_fails_and_points_to_the_preparation_step()
    {
        const string secret = "never-in-the-log-4711";

        var exitCode = await Run($"Host=127.0.0.1;Port=1;Database=portfolio;Username=portfolio;Password={secret}", "migrate");

        Assert.Equal(DbToolsApp.Failure, exitCode);
        Assert.Contains("deploy/README.md", _log.AllText);
        Assert.DoesNotContain(secret, _log.AllText);
    }

    [Fact]
    public async Task An_unknown_command_is_a_usage_error()
    {
        Assert.Equal(DbToolsApp.UsageError, await Run("Host=db", "drop-everything"));
    }

    private async Task<int> Run(string? connectionString, params string[] arguments)
    {
        await using var logger = new LoggerConfiguration().WriteTo.Sink(_log).CreateLogger();
        var app = new DbToolsApp(
            name => name == PortfolioConnectionString.EnvironmentVariable ? connectionString : null,
            logger,
            _bundle);
        return await app.RunAsync(arguments);
    }

    private sealed class RecordingBundleRunner : IBundleRunner
    {
        public int Calls { get; private set; }

        public int ExitCode { get; set; }

        public string? Path { get; private set; }

        public Task<int> RunAsync(string bundlePath, Action<string> onOutput, CancellationToken cancellationToken)
        {
            Calls++;
            Path = bundlePath;
            onOutput("Applying migration");
            return Task.FromResult(ExitCode);
        }
    }
}
