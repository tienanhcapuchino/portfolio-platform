using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Branding;

namespace Portfolio.Infrastructure.Branding;

public static class BrandingRegistration
{
    /// <summary>
    /// The branding settings (U11): the repository and the service of one request. The usage registrar comes from
    /// <c>AddPortfolioMedia</c> and the refresher that tells the public site from <c>AddPortfolioAdminContent</c>.
    /// </summary>
    public static IServiceCollection AddPortfolioBranding(this IServiceCollection services)
    {
        services.AddScoped<IBrandingRepository, BrandingRepository>();
        services.AddScoped<BrandingService>();
        return services;
    }
}
