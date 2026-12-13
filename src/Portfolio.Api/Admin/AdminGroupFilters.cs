using Microsoft.AspNetCore.Http.Features;
using Portfolio.Api.Http;
using Portfolio.Application.Admin;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Admin;

/// <summary>Endpoint metadata: this endpoint reads a body of at most <paramref name="Bytes"/> bytes (the login, BR32.2).</summary>
public sealed record AdminBodyLimit(int Bytes);

/// <summary>An error answer the admin endpoints and filters return.</summary>
public sealed class AdminProblem(
    int status,
    string code,
    IReadOnlyList<FieldError>? errors = null,
    IReadOnlyList<ProblemUsage>? usages = null,
    string? target = null,
    object? current = null,
    SlugConflict? conflict = null) : IResult
{
    public Task ExecuteAsync(HttpContext httpContext) => ProblemWriter.WriteAsync(httpContext, status, code, errors, usages, target, current, conflict);
}

public static class AdminGroup
{
    /// <summary>
    /// The one way an endpoint gets under <c>/api/admin</c>: a session is required (unless an endpoint allows
    /// anonymous) and <see cref="AdminRequestFilter"/> runs, so no module can forget either.
    /// </summary>
    public static RouteGroupBuilder MapAdminGroup(this IEndpointRouteBuilder endpoints) =>
        endpoints.MapGroup("/api/admin")
            .RequireAuthorization(AdminSessionAuthenticationHandler.PolicyName)
            .AddEndpointFilter<AdminRequestFilter>()
            .WithTags("Admin");
}

/// <summary>
/// The guard of the <c>/api/admin</c> group, run before the endpoint reads its body (NFR1.5, NFR1.8, NFR1.9):
/// a request that changes data needs the <c>X-Portfolio-Admin: 1</c> header and an <c>Origin</c> equal
/// to the configured admin origin, the body is limited to 4 KB, and the answer is never cached.
/// </summary>
public sealed class AdminRequestFilter(AdminAuthSettings settings) : IEndpointFilter
{
    public const string HeaderName = "X-Portfolio-Admin";

    public const string HeaderValue = "1";

    /// <summary>The body limit of every admin endpoint that does not name its own (NFR1.9).</summary>
    public const int DefaultMaxBodyBytes = 4096;

    /// <summary>
    /// The body limit of the endpoint of the request: the number an endpoint names with <see cref="AdminBodyLimit"/>,
    /// else <see cref="DefaultMaxBodyBytes"/>. The filter, the Kestrel limit and the loop that reads the body all use it.
    /// </summary>
    public static int MaxBodyBytesOf(HttpContext http) =>
        http.GetEndpoint()?.Metadata.GetMetadata<AdminBodyLimit>()?.Bytes ?? DefaultMaxBodyBytes;

    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        http.Response.Headers.CacheControl = "no-store";
        var maxBodyBytes = MaxBodyBytesOf(http);

        if (!IsSafeMethod(http.Request.Method) && !HasCsrfSignal(http.Request))
        {
            RequestEvent.Set(http, "csrf_rejected");
            return new AdminProblem(StatusCodes.Status403Forbidden, ErrorCodes.Forbidden);
        }

        if (http.Request.ContentLength > maxBodyBytes)
        {
            RequestEvent.Set(http, "body_too_large");
            return new AdminProblem(StatusCodes.Status413PayloadTooLarge, ErrorCodes.RequestTooLarge);
        }

        // Kestrel stops reading a longer body with a 413; the login also counts what it reads itself.
        if (http.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } limit)
        {
            limit.MaxRequestBodySize = maxBodyBytes;
        }

        return await next(context);
    }

    private static bool IsSafeMethod(string method) =>
        HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method);

    /// <summary>
    /// Both must hold, and the check is closed: a missing header, a missing configuration, the origin
    /// <c>null</c> or one with another port all fail. The origin is compared as text with the
    /// configured value, never derived from <c>Host</c> or <c>X-Forwarded-*</c>.
    /// </summary>
    private bool HasCsrfSignal(HttpRequest request)
    {
        var header = request.Headers[HeaderName];
        var origin = request.Headers.Origin;
        return header.Count == 1
            && string.Equals(header[0], HeaderValue, StringComparison.Ordinal)
            && settings.AllowedOrigin is { } allowed
            && origin.Count == 1
            && string.Equals(origin[0], allowed, StringComparison.Ordinal);
    }
}
