using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Audit;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Application.Admin.TwoFactor;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Admin;

public static class AdminRegistration
{
    /// <summary>
    /// Registers the admin login services. They are registered whether or not the login is enabled:
    /// nothing uses them while the endpoints are not mapped (BR3.7). The encryption key exists only
    /// while the login is enabled, so the services that need it are built on first use, never at start.
    /// </summary>
    public static IServiceCollection AddPortfolioAdminAuth(
        this IServiceCollection services,
        AdminAuthSettings settings,
        TurnstileSettings turnstile)
    {
        ArgumentNullException.ThrowIfNull(settings);
        ArgumentNullException.ThrowIfNull(turnstile);

        services.AddSingleton(settings);
        services.AddSingleton(turnstile);
        // One long-lived client for the one address of siteverify (no redirects, a limit on the wait); the
        // verifier keeps the 5 second limit and the 20 calls at once itself (NFR1.31).
        services.AddSingleton<ITurnstileVerifier>(provider => new TurnstileVerifier(
            new HttpClient(new SocketsHttpHandler { AllowAutoRedirect = false, ConnectTimeout = TurnstileVerifier.RequestTimeout })
            {
                Timeout = TurnstileVerifier.RequestTimeout,
            },
            provider.GetRequiredService<TurnstileSettings>(),
            provider.GetRequiredService<ILogger<TurnstileVerifier>>()));
        services.AddSingleton(new PasswordHasher(settings.PasswordIterations));
        services.AddSingleton(provider => new TotpGenerator(provider.GetRequiredService<TimeProvider>()));
        services.AddSingleton(_ => new SecretProtector(RequiredKey(settings)));
        services.AddSingleton(_ => new RecoveryCodeHasher(RequiredKey(settings)));
        services.AddScoped<ISecurityAudit>(provider => new SecurityAudit(
            provider.GetRequiredService<PortfolioDbContext>(),
            provider.GetRequiredService<TimeProvider>(),
            provider.GetRequiredService<ILoggerFactory>().CreateLogger<SecurityAudit>()));
        services.AddScoped<LoginAttemptGuard>();
        services.AddScoped<IAdminIdentity, AdminIdentityService>();
        services.AddScoped<IAdminSessions, AdminSessionStore>();
        services.AddScoped<ISeedAdmin, SeedAdminService>();
        services.AddScoped<IResetAdminTwoFactor, ResetAdminTwoFactorService>();
        return services;
    }

    private static byte[] RequiredKey(AdminAuthSettings settings) =>
        settings.EncryptionKey ?? throw new InvalidOperationException("The admin encryption key is not configured.");
}
