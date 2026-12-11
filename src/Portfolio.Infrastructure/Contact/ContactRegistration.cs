using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Contact;

namespace Portfolio.Infrastructure.Contact;

public static class ContactRegistration
{
    /// <summary>
    /// The contact form: the settings, the counter and the gate of the bot check (one each per process), the
    /// storage and the submission service (one per request), and the two background services. The endpoint
    /// answers 404 while <see cref="ContactSettings.Enabled"/> is false, but the purge runs either way: messages
    /// that exist are deleted on time even if the form is turned off later (BR9.1).
    /// </summary>
    public static IServiceCollection AddPortfolioContact(this IServiceCollection services, ContactSettings settings)
    {
        ArgumentNullException.ThrowIfNull(settings);

        services.AddSingleton(settings);
        services.AddSingleton(provider => new ContactRateLimiter(
            settings.PermitLimit,
            settings.Window,
            settings.MaxTrackedClients,
            provider.GetRequiredService<TimeProvider>()));
        services.AddSingleton(_ => new ContactTurnstileGate(settings.TurnstileConcurrency));
        services.AddScoped<IContactMessageStore, ContactMessageStore>();
        services.AddScoped<ContactSubmissionService>();
        // The owner's inbox, also while the public form is off: messages already kept stay readable.
        services.AddScoped<IContactInboxStore, ContactInboxStore>();
        services.AddScoped<ContactInboxService>();
        services.AddHostedService<ContactPurgeService>();
        services.AddHostedService<ContactRateLimiterReporter>();
        return services;
    }
}
