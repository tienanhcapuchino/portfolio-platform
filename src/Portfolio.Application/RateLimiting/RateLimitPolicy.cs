namespace Portfolio.Application.RateLimiting;

/// <summary>How the counter of a policy is shared between the endpoints that use it.</summary>
public enum RateLimitScope
{
    /// <summary>Each endpoint has its own counter (the default).</summary>
    PerEndpoint,

    /// <summary>All endpoints that use the policy draw from one counter.</summary>
    Shared,
}

/// <summary>Which requests a policy counts.</summary>
public enum RateLimitSubjects
{
    /// <summary>Every request (the default).</summary>
    All,

    /// <summary>
    /// Only requests that reach the api through a trusted proxy. A call that comes straight from
    /// the Compose network (the web server side calls, a load generator) is not counted.
    /// </summary>
    TrustedProxyOnly,
}

/// <summary>A named fixed window limit that endpoints opt into.</summary>
public sealed record RateLimitPolicy(
    string Name,
    int PermitLimit,
    TimeSpan Window,
    RateLimitScope Scope = RateLimitScope.PerEndpoint,
    RateLimitSubjects Subjects = RateLimitSubjects.All);
