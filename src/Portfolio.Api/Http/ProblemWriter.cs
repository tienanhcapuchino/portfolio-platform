using Portfolio.Application.Errors;

namespace Portfolio.Api.Http;

/// <summary>The only place that writes an error body.</summary>
public static class ProblemWriter
{
    public static Task WriteAsync(
        HttpContext context,
        int status,
        string? code = null,
        IReadOnlyList<FieldError>? errors = null,
        IReadOnlyList<ProblemUsage>? usages = null,
        string? target = null,
        object? current = null,
        SlugConflict? conflict = null)
    {
        var problem = ProblemDocument.Create(
            status,
            code ?? ErrorMap.CodeForFrameworkStatus(status),
            RequestTrace.IdOf(context),
            errors,
            usages,
            target,
            current,
            conflict);

        context.Response.StatusCode = status;

        // No cache may keep an error: the next request can succeed.
        context.Response.Headers.CacheControl = "no-store";
        return context.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: ProblemDocument.MediaType,
            context.RequestAborted);
    }
}
