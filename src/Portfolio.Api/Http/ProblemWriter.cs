using Portfolio.Application.Errors;

namespace Portfolio.Api.Http;

/// <summary>The only place that writes an error body.</summary>
public static class ProblemWriter
{
    public static Task WriteAsync(
        HttpContext context,
        int status,
        string? code = null,
        IReadOnlyList<FieldError>? errors = null)
    {
        var problem = ProblemDocument.Create(
            status,
            code ?? ErrorMap.CodeForFrameworkStatus(status),
            RequestTrace.IdOf(context),
            errors);

        context.Response.StatusCode = status;
        return context.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: ProblemDocument.MediaType,
            context.RequestAborted);
    }
}
