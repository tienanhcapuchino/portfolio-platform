using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Revalidation;

namespace Portfolio.Infrastructure.Revalidation;

public static class RevalidationRegistration
{
    /// <summary>
    /// Replaces the no-op notifier with the real call when the settings exist; without them the
    /// no-op notifier stays.
    /// </summary>
    public static IServiceCollection AddPortfolioRevalidation(this IServiceCollection services, RevalidationSettings? settings)
    {
        if (settings is null)
        {
            services.TryAddSingleton<IRevalidationNotifier, NoOpRevalidationNotifier>();
            return services;
        }

        services.AddSingleton(settings);
        services.AddSingleton<IRevalidationNotifier>(provider => new HttpRevalidationNotifier(
            new HttpClient(new SocketsHttpHandler { AllowAutoRedirect = false, ConnectTimeout = RevalidationSettings.RequestTimeout })
            {
                // The notifier sets a timeout for each try; this one only has to be larger.
                Timeout = TimeSpan.FromSeconds(30),
            },
            settings,
            provider.GetRequiredService<TimeProvider>(),
            provider.GetRequiredService<ILogger<HttpRevalidationNotifier>>()));
        return services;
    }
}
