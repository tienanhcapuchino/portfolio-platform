using System.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Portfolio.Application.Health;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Persistence;

[Trait("Unit", "u1-skeleton")]
[Collection(PostgresCollection.Name)]
public sealed class DataAccessTests(PostgresFixture postgres)
{
    [Fact]
    public async Task An_exhausted_pool_fails_after_the_open_timeout_and_is_not_retried()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var dataSource = NpgsqlDataSource.Create(PortfolioConnectionString.Build(database.ConnectionString, 1));
        await using var held = await dataSource.OpenConnectionAsync();
        var attempts = 0;
        var watch = Stopwatch.StartNew();

        var error = await Assert.ThrowsAnyAsync<NpgsqlException>(() => new ReadRetryPolicy(TimeProvider.System)
            .ExecuteReadAsync(async token =>
            {
                attempts++;
                await using var second = await dataSource.OpenConnectionAsync(token);
                return true;
            }));

        Assert.IsType<TimeoutException>(error.InnerException);
        Assert.Equal(1, attempts);
        Assert.InRange(watch.Elapsed, TimeSpan.FromSeconds(2.5), TimeSpan.FromSeconds(6));
    }

    [Fact]
    public async Task Readiness_reports_missing_migrations_until_they_are_applied()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var dataSource = NpgsqlDataSource.Create(PortfolioConnectionString.Build(database.ConnectionString, 5));
        var probe = new DatabaseReadinessProbe(dataSource, TimeProvider.System, NullLogger<DatabaseReadinessProbe>.Instance);

        var before = await probe.ProbeAsync(CancellationToken.None);
        await MigrateAsync(dataSource);
        var after = await probe.ProbeAsync(CancellationToken.None);

        Assert.False(Healthy(before, ReadinessCheckNames.Migrations));
        Assert.True(Healthy(before, ReadinessCheckNames.Database));
        Assert.All(after, check => Assert.True(check.Healthy, check.Name));
    }

    [Fact]
    public async Task Readiness_refuses_a_privileged_role()
    {
        var database = await postgres.CreateDatabaseAsync("CREATEDB");
        await using var dataSource = NpgsqlDataSource.Create(PortfolioConnectionString.Build(database.ConnectionString, 5));
        await MigrateAsync(dataSource);

        var checks = await new DatabaseReadinessProbe(dataSource, TimeProvider.System, NullLogger<DatabaseReadinessProbe>.Instance)
            .ProbeAsync(CancellationToken.None);

        Assert.False(Healthy(checks, ReadinessCheckNames.Role));
        Assert.True(Healthy(checks, ReadinessCheckNames.Migrations));
    }

    [Fact]
    public async Task Readiness_recovers_with_a_fresh_connection_after_the_database_returns()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var dataSource = NpgsqlDataSource.Create(PortfolioConnectionString.Build(database.ConnectionString, 5));
        await MigrateAsync(dataSource);
        var probe = new DatabaseReadinessProbe(dataSource, TimeProvider.System, NullLogger<DatabaseReadinessProbe>.Instance);
        Assert.All(await probe.ProbeAsync(CancellationToken.None), check => Assert.True(check.Healthy));

        await postgres.ExecuteAsAdminAsync($"ALTER DATABASE {database.Name} ALLOW_CONNECTIONS false");
        await postgres.ExecuteAsAdminAsync(
            $"SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '{database.Name}'");
        var during = await probe.ProbeAsync(CancellationToken.None);
        await postgres.ExecuteAsAdminAsync($"ALTER DATABASE {database.Name} ALLOW_CONNECTIONS true");
        var after = await probe.ProbeAsync(CancellationToken.None);

        Assert.False(Healthy(during, ReadinessCheckNames.Database));
        Assert.All(after, check => Assert.True(check.Healthy, check.Name));
    }

    private static bool Healthy(IReadOnlyList<HealthCheckEntry> checks, string name) =>
        checks.Single(check => check.Name == name).Healthy;

    private static async Task MigrateAsync(NpgsqlDataSource dataSource)
    {
        var options = new DbContextOptionsBuilder<PortfolioDbContext>();
        options.UsePortfolioDatabase(dataSource, TimeProvider.System);
        await using var context = new PortfolioDbContext(options.Options);
        await context.Database.MigrateAsync();
    }
}
