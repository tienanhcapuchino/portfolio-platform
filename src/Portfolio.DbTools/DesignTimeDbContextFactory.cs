using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.DbTools;

/// <summary>
/// Used by <c>dotnet ef</c> and by the migration bundle inside the migrator image. The bundle
/// reads the connection string from the environment so it never appears on a command line.
/// </summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<PortfolioDbContext>
{
    private const string DesignTimeOnly = "Host=localhost;Database=portfolio;Username=portfolio";

    public PortfolioDbContext CreateDbContext(string[] args)
    {
        var configured = Environment.GetEnvironmentVariable(PortfolioConnectionString.EnvironmentVariable);
        var connectionString = PortfolioConnectionString.Build(
            string.IsNullOrWhiteSpace(configured) ? DesignTimeOnly : configured,
            PortfolioConnectionString.MigratorMaxPoolSize);

        var options = new DbContextOptionsBuilder<PortfolioDbContext>();
        options.UsePortfolioDatabase(connectionString, TimeProvider.System);
        return new PortfolioDbContext(options.Options);
    }
}
