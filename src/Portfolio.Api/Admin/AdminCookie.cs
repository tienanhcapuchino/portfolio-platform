using Portfolio.Application.Admin;

namespace Portfolio.Api.Admin;

/// <summary>
/// The session cookie (BR4.1): <c>pf_session</c>, <c>HttpOnly</c>, <c>SameSite=Strict</c>,
/// <c>Path=/api/</c>, no <c>Domain</c>, <c>Secure</c> unless the configuration turns it off (only the
/// local test stack, which runs on HTTP). Its value is only the random token.
/// </summary>
public static class AdminCookie
{
    public const string Name = "pf_session";

    public const string Path = "/api/";

    public static void Set(HttpContext context, AdminAuthSettings settings, string token, DateTimeOffset expiresAt) =>
        context.Response.Cookies.Append(Name, token, Options(settings, expiresAt, maxAge: null));

    /// <summary>Sets the cookie to end at once: <c>Max-Age=0</c> and a date in the past.</summary>
    public static void Clear(HttpContext context, AdminAuthSettings settings) =>
        context.Response.Cookies.Append(Name, string.Empty, Options(settings, DateTimeOffset.UnixEpoch, TimeSpan.Zero));

    public static string? TokenOf(HttpRequest request) =>
        request.Cookies.TryGetValue(Name, out var value) ? value : null;

    private static CookieOptions Options(AdminAuthSettings settings, DateTimeOffset expires, TimeSpan? maxAge) => new()
    {
        HttpOnly = true,
        Secure = settings.SecureCookie,
        SameSite = SameSiteMode.Strict,
        Path = Path,
        Expires = expires,
        MaxAge = maxAge,
        IsEssential = true,
    };
}
