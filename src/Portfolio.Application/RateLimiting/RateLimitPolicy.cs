namespace Portfolio.Application.RateLimiting;

/// <summary>A named fixed window limit that endpoints of later Units opt into.</summary>
public sealed record RateLimitPolicy(string Name, int PermitLimit, TimeSpan Window);
