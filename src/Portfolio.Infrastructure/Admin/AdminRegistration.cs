using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.Sessions;

namespace Portfolio.Infrastructure.Admin;

public static class AdminRegistration
{
    /// <summary>
    /// Registers the admin login services. They are registered whether or not the login is enabled:
    /// nothing uses them while the endpoints are not mapped (BR3.7).
    /// </summary>
    public static IServiceCollection AddPortfolioAdminAuth(this IServiceCollection services, AdminAuthSettings settings)
    {
        ArgumentNullException.ThrowIfNull(settings);

        services.AddSingleton(settings);
        services.AddSingleton(new PasswordHasher(settings.PasswordIterations));
        services.AddScoped<IAdminIdentity, AdminIdentityService>();
        services.AddScoped<IAdminSessions, AdminSessionStore>();
        services.AddScoped<ISeedAdmin, SeedAdminService>();
        return services;
    }
}
