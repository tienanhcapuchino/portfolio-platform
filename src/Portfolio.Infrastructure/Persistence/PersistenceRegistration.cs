using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Portfolio.Application.Content;
using Portfolio.Application.Health;
using Portfolio.Infrastructure.Content;

namespace Portfolio.Infrastructure.Persistence;

public static class PersistenceRegistration
{
    /// <summary>Registers the pooled data source, the context, readiness and the read retry.</summary>
    public static IServiceCollection AddPortfolioPersistence(this IServiceCollection services, string connectionString)
    {
        services.AddSingleton(_ => new NpgsqlDataSourceBuilder(connectionString).Build());
        services.AddDbContext<PortfolioDbContext>((provider, options) => options.UsePortfolioDatabase(
            provider.GetRequiredService<NpgsqlDataSource>(),
            provider.GetRequiredService<TimeProvider>()));
        services.AddSingleton<IReadinessProbe, DatabaseReadinessProbe>();
        services.AddSingleton(provider => new ReadRetryPolicy(provider.GetRequiredService<TimeProvider>()));
        services.AddScoped<IPublicContentReader, PublicContentReader>();
        return services;
    }
}
