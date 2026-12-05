using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Portfolio.Api.Http;
using Portfolio.Application.Configuration;
using Portfolio.Application.Network;
using Portfolio.Application.RateLimiting;

namespace Portfolio.Api.RateLimiting;

/// <summary>
/// Plugs the configured named policies into ASP.NET Core rate limiting. An endpoint opts in with
/// <c>RequireRateLimiting(name)</c>; requests are counted per policy, endpoint and client address.
/// </summary>
public static class RateLimitingRegistration
{
    public static IServiceCollection AddPortfolioRateLimiting(this IServiceCollection services, ApiSettings settings) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (rejected, _) =>
            {
                if (rejected.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    rejected.HttpContext.Response.Headers.RetryAfter =
                        ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
                }

                await ProblemWriter.WriteAsync(rejected.HttpContext, StatusCodes.Status429TooManyRequests);
            };

            foreach (var policy in settings.RateLimitPolicies)
            {
                options.AddPolicy(policy.Name, context =>
                {
                    var key = PartitionKey(context, policy, settings.TrustedProxies);
                    if (policy.Subjects == RateLimitSubjects.TrustedProxyOnly && !ComesThroughTrustedProxy(context, settings.TrustedProxies))
                    {
                        return RateLimitPartition.GetNoLimiter(key);
                    }

                    var timeProvider = context.RequestServices.GetRequiredService<TimeProvider>();
                    return RateLimitPartition.Get(
                        key,
                        _ => new AnchoredFixedWindowLimiter(policy.PermitLimit, policy.Window, timeProvider));
                });
            }
        });

    /// <summary>Stops start-up when an endpoint names a policy that has no configuration.</summary>
    public static void EnsureEndpointPoliciesAreConfigured(this IEndpointRouteBuilder endpoints, ApiSettings settings)
    {
        var configured = settings.RateLimitPolicies.Select(policy => policy.Name).ToHashSet(StringComparer.Ordinal);
        var missing = endpoints.DataSources
            .SelectMany(source => source.Endpoints)
            .Select(endpoint => endpoint.Metadata.GetMetadata<EnableRateLimitingAttribute>()?.PolicyName)
            .OfType<string>()
            .Where(name => !configured.Contains(name))
            .Distinct()
            .Select(name => $"rate limit policy '{name}' is used by an endpoint but has no configuration")
            .ToList();

        if (missing.Count > 0)
        {
            throw new ConfigurationException(missing);
        }
    }

    private static bool ComesThroughTrustedProxy(HttpContext context, TrustedProxies trustedProxies) =>
        context.Connection.RemoteIpAddress is { } remote && trustedProxies.Contains(remote);

    private static (string Policy, string Endpoint, string Client) PartitionKey(
        HttpContext context,
        RateLimitPolicy policy,
        TrustedProxies trustedProxies) =>
        (
            policy.Name,
            policy.Scope == RateLimitScope.Shared
                ? string.Empty
                : context.GetEndpoint()?.DisplayName ?? context.Request.Path.Value ?? "/",
            ClientAddress.Resolve(
                context.Connection.RemoteIpAddress,
                context.Request.Headers[ClientAddress.CloudflareHeader].ToString(),
                trustedProxies));
}
