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
        context.Response.Cookies.Append(Name, token, Options(settings, Path, expiresAt, maxAge: null));

    /// <summary>Sets the cookie to end at once: <c>Max-Age=0</c> and a date in the past.</summary>
    public static void Clear(HttpContext context, AdminAuthSettings settings) =>
        context.Response.Cookies.Append(Name, string.Empty, Options(settings, Path, DateTimeOffset.UnixEpoch, TimeSpan.Zero));

    public static string? TokenOf(HttpRequest request) =>
        request.Cookies.TryGetValue(Name, out var value) ? value : null;

    /// <summary>The same flags for every cookie of the admin login; only the name, path and lifetime differ.</summary>
    internal static CookieOptions Options(AdminAuthSettings settings, string path, DateTimeOffset expires, TimeSpan? maxAge) => new()
    {
        HttpOnly = true,
        Secure = settings.SecureCookie,
        SameSite = SameSiteMode.Strict,
        Path = path,
        Expires = expires,
        MaxAge = maxAge,
        IsEssential = true,
    };
}

/// <summary>
/// The ticket cookie of the second step and the setup (BR11): <c>pf_pending</c>, the same flags as the
/// session cookie but <c>Path=/api/admin/auth</c>, so it is sent to the login endpoints and nowhere else,
/// and it ends when the ticket does.
/// </summary>
public static class AdminPendingCookie
{
    public const string Name = "pf_pending";

    public const string Path = "/api/admin/auth";

    public static void Set(HttpContext context, AdminAuthSettings settings, string token, DateTimeOffset expiresAt, DateTimeOffset now) =>
        context.Response.Cookies.Append(
            Name,
            token,
            AdminCookie.Options(settings, Path, expiresAt, expiresAt - now));

    public static void Clear(HttpContext context, AdminAuthSettings settings) =>
        context.Response.Cookies.Append(
            Name,
            string.Empty,
            AdminCookie.Options(settings, Path, DateTimeOffset.UnixEpoch, TimeSpan.Zero));

    public static string? TokenOf(HttpRequest request) =>
        request.Cookies.TryGetValue(Name, out var value) ? value : null;
}
