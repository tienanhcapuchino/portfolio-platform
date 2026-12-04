using Microsoft.EntityFrameworkCore;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>
/// The portfolio database. U1 owns no business table; later Units add their entities and get
/// the shared conventions from <see cref="ModelConventions"/>.
/// </summary>
public class PortfolioDbContext : DbContext
{
    public const string MigrationsHistoryTable = "__ef_migrations_history";

    public PortfolioDbContext(DbContextOptions<PortfolioDbContext> options)
        : base(options)
    {
    }

    protected PortfolioDbContext(DbContextOptions options)
        : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyPortfolioConventions();
    }
}
