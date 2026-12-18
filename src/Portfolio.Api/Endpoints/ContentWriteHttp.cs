using System.Globalization;
using Portfolio.Api.Admin;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Endpoints;

/// <summary>What the content write endpoints share: reading <c>If-Match</c> and the page number, and the answer of a <see cref="WriteResult{T}"/>.</summary>
internal static class ContentWriteHttp
{
    /// <summary>The body limit of an endpoint that carries Markdown text of two languages (NFR2): 1 MiB.</summary>
    public const int ContentBodyLimit = 1024 * 1024;

    /// <summary>The body limit of the profile and an experience: long texts in two languages but no Markdown.</summary>
    public const int FormBodyLimit = 64 * 1024;

    public const int MaxPage = 100_000;

    /// <summary>
    /// The version in <c>If-Match</c>: a whole number, with or without quotes. A missing or wrong header is a 400 (contract C5).
    /// <paramref name="minimum"/> is 1 for an item that exists; the branding settings accept 0, the version of a record that is not
    /// saved yet (contract C12).
    /// </summary>
    public static bool TryReadVersion(HttpContext http, out int version, out IResult? problem, int minimum = 1)
    {
        version = 0;
        problem = null;
        var values = http.Request.Headers.IfMatch;
        var text = values.Count == 1 ? values[0]?.Trim().Trim('"') : null;
        if (text is not null && int.TryParse(text, NumberStyles.None, CultureInfo.InvariantCulture, out version) && version >= minimum)
        {
            return true;
        }

        problem = new AdminProblem(StatusCodes.Status400BadRequest, ErrorCodes.ValidationFailed, [new FieldError("If-Match", values.Count == 0 ? "required" : "invalid_value")]);
        return false;
    }

    public static bool TryReadPage(HttpContext http, out int page, out IResult? problem)
    {
        page = 1;
        problem = null;
        var values = http.Request.Query["page"];
        if (values.Count == 0)
        {
            return true;
        }

        if (values.Count == 1 && int.TryParse(values[0], NumberStyles.None, CultureInfo.InvariantCulture, out page) && page is >= 1 and <= MaxPage)
        {
            return true;
        }

        problem = new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed, [new FieldError("page", "invalid_value")]);
        return false;
    }

    /// <summary>The answer of a write. <paramref name="target"/> names what a 404 means (project, media); null when the path names only one thing.</summary>
    public static IResult Respond<T>(WriteResult<T> result, string? target = null, Func<T, string>? location = null) =>
        result.Status switch
        {
            WriteStatus.Ok => TypedResults.Ok(result.Value),
            WriteStatus.Created => location is null ? TypedResults.Ok(result.Value) : TypedResults.Created(location(result.Value!), result.Value),
            WriteStatus.Deleted => TypedResults.NoContent(),
            WriteStatus.NotFound => new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: target, current: result.Current),
            WriteStatus.MediaNotFound => new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: "media"),
            WriteStatus.VersionConflict => new AdminProblem(StatusCodes.Status409Conflict, ErrorCodes.VersionConflict, current: result.Current),
            WriteStatus.ProjectDeleted => new AdminProblem(StatusCodes.Status409Conflict, ErrorCodes.ProjectDeleted),
            WriteStatus.ProjectNotDeleted => new AdminProblem(StatusCodes.Status409Conflict, ErrorCodes.ProjectNotDeleted),
            WriteStatus.SlugTaken => new AdminProblem(StatusCodes.Status409Conflict, ErrorCodes.SlugTaken, conflict: result.Conflict),
            _ => new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed, result.Errors),
        };

    public static IResult Invalid(string field, string code = "invalid_value") =>
        new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed, [new FieldError(field, code)]);
}
