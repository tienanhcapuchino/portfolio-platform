using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Persistence;

[Trait("Unit", "u1-skeleton")]
[Collection(PostgresCollection.Name)]
public sealed class MigrationTests(PostgresFixture postgres)
{
    [Fact]
    public async Task Migrating_an_empty_database_records_the_baseline_in_the_history_table()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var context = CreateContext(database);

        await context.Database.MigrateAsync();

        var applied = (await context.Database.GetAppliedMigrationsAsync()).ToList();
        Assert.EndsWith("_InitialBaseline", applied[0]);
        Assert.Equal(context.Database.GetMigrations(), applied);
        var columns = await postgres.ScalarAsync<string>(
            database.Name,
            "SELECT string_agg(column_name, ',' ORDER BY ordinal_position) FROM information_schema.columns "
            + "WHERE table_schema = 'public' AND table_name = '__ef_migrations_history'");
        Assert.Equal("migration_id,product_version", columns);
    }

    [Fact]
    public async Task The_baseline_creates_no_business_table()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var context = CreateContext(database);

        await context.GetService<IMigrator>().MigrateAsync(context.Database.GetMigrations().First());

        var tables = await postgres.ScalarAsync<long>(
            database.Name,
            "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'");
        Assert.Equal(1, tables);
    }

    [Fact]
    public async Task Running_the_migrations_again_changes_nothing_and_succeeds()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var context = CreateContext(database);
        await context.Database.MigrateAsync();

        await context.Database.MigrateAsync();

        Assert.Equal(context.Database.GetMigrations(), await context.Database.GetAppliedMigrationsAsync());
        Assert.Empty(await context.Database.GetPendingMigrationsAsync());
    }

    [Fact]
    public async Task A_migration_this_build_does_not_know_is_ignored()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var context = CreateContext(database);
        await context.Database.MigrateAsync();
        await postgres.ExecuteAsAdminAsync(
            "INSERT INTO __ef_migrations_history (migration_id, product_version) VALUES ('29990101000000_FromNewerBuild', '99.0.0')",
            database.Name);

        await context.Database.MigrateAsync();

        Assert.Empty(await context.Database.GetPendingMigrationsAsync());
    }

    [Fact]
    public async Task Migrating_with_a_wrong_password_fails()
    {
        var database = await postgres.CreateDatabaseAsync();
        var wrong = new NpgsqlConnectionStringBuilder(database.ConnectionString) { Password = PostgresFixture.NewPassword() };
        await using var context = CreateContext(database with { ConnectionString = wrong.ConnectionString });

        await Assert.ThrowsAnyAsync<Exception>(() => context.Database.MigrateAsync());
    }

    private static PortfolioDbContext CreateContext(TestDatabase database)
    {
        var options = new DbContextOptionsBuilder<PortfolioDbContext>();
        options.UsePortfolioDatabase(
            PortfolioConnectionString.Build(database.ConnectionString, PortfolioConnectionString.MigratorMaxPoolSize),
            TimeProvider.System);
        return new PortfolioDbContext(options.Options);
    }
}
