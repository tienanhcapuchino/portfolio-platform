using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Npgsql.EntityFrameworkCore.PostgreSQL.Infrastructure;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>The one place the EF Core provider is configured (api, migrator, readiness, tests).</summary>
public static class PortfolioDbOptions
{
    public static DbContextOptionsBuilder UsePortfolioDatabase(
        this DbContextOptionsBuilder options,
        NpgsqlDataSource dataSource,
        TimeProvider timeProvider) =>
        options.UseNpgsql(dataSource, Configure).UsePortfolioDefaults(timeProvider);

    public static DbContextOptionsBuilder UsePortfolioDatabase(
        this DbContextOptionsBuilder options,
        DbConnection connection,
        TimeProvider timeProvider) =>
        options.UseNpgsql(connection, Configure).UsePortfolioDefaults(timeProvider);

    public static DbContextOptionsBuilder UsePortfolioDatabase(
        this DbContextOptionsBuilder options,
        string connectionString,
        TimeProvider timeProvider) =>
        options.UseNpgsql(connectionString, Configure).UsePortfolioDefaults(timeProvider);

    private static void Configure(NpgsqlDbContextOptionsBuilder npgsql) =>
        npgsql.MigrationsHistoryTable(PortfolioDbContext.MigrationsHistoryTable);

    private static DbContextOptionsBuilder UsePortfolioDefaults(
        this DbContextOptionsBuilder options,
        TimeProvider timeProvider) =>
        options.UseSnakeCaseNamingConvention().AddInterceptors(new AuditingInterceptor(timeProvider));
}
