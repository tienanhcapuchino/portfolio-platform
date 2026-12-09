using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace Portfolio.Api.Admin;

public static class AdminAuthRegistration
{
    /// <summary>The default scheme: it authenticates nobody and costs nothing.</summary>
    public const string NobodyScheme = "Nobody";

    /// <summary>
    /// Adds the <c>AdminSession</c> scheme and the <c>AdminOnly</c> policy. The scheme is never the
    /// default one. With a single registered scheme the framework makes it the default, and the
    /// authentication middleware (the host adds it by itself) would run it for every request, public
    /// ones included: they carry the cookie, whose path is <c>/api/</c>. So the default is a scheme
    /// that authenticates nobody, and only the <c>AdminOnly</c> policy, which names the admin scheme,
    /// ever reaches the database.
    /// </summary>
    public static IServiceCollection AddPortfolioAdminSessionAuthentication(this IServiceCollection services)
    {
        services
            .AddAuthentication(NobodyScheme)
            .AddScheme<AuthenticationSchemeOptions, NobodyHandler>(NobodyScheme, configureOptions: null)
            .AddScheme<AuthenticationSchemeOptions, AdminSessionAuthenticationHandler>(
                AdminSessionAuthenticationHandler.SchemeName,
                configureOptions: null);

        services.AddAuthorizationBuilder()
            .AddPolicy(
                AdminSessionAuthenticationHandler.PolicyName,
                policy => policy
                    .AddAuthenticationSchemes(AdminSessionAuthenticationHandler.SchemeName)
                    .RequireAuthenticatedUser());
        return services;
    }

    private sealed class NobodyHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() =>
            Task.FromResult(AuthenticateResult.NoResult());
    }
}
