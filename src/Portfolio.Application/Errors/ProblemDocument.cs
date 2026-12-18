using System.Text.Json.Serialization;

namespace Portfolio.Application.Errors;

/// <summary>
/// A validation error of one field. <c>Detail</c> is an optional extra (U11: the pair of braces that is not a known placeholder);
/// it is additive, so a client that does not know it ignores it.
/// </summary>
public sealed record FieldError(
    string Field,
    string Code,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Lang = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Line = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Column = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Component = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Detail = null);

/// <summary>Who holds a slug, in the body of <c>slug_taken</c>: <c>location</c> is <c>list</c> or <c>trash</c> (BR1.6).</summary>
public sealed record SlugConflict(string Kind, Guid Id, string Title, string Location);

/// <summary>A place that uses an image, in the body of <c>media_in_use</c>: <c>{ kind, id, title, deleted }</c> (contract C6).</summary>
public sealed record ProblemUsage(string Kind, Guid Id, string Title, bool Deleted);

/// <summary>The single error shape of the API (contract C10, schema name ProblemDetails).</summary>
public sealed record ProblemDocument(
    string Type,
    string Title,
    int Status,
    string Code,
    string TraceId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<FieldError>? Errors = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<ProblemUsage>? Usages = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Target = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] object? Current = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] SlugConflict? Conflict = null)
{
    public const string MediaType = "application/problem+json";

    public const string TypePrefix = "urn:portfolio:error:";

    /// <param name="usages">Only for <c>media_in_use</c>: where the image is used.</param>
    /// <param name="current">Only for <c>version_conflict</c>: the stored item, so the screen can show it next to the text being written (BR9.3).</param>
    /// <param name="conflict">Only for <c>slug_taken</c>: who holds the slug.</param>
    /// <param name="target">Only for a 404 of a cover change: <c>media</c> or <c>project</c>, to refresh the right list.</param>
    public static ProblemDocument Create(
        int status,
        string code,
        string traceId,
        IReadOnlyList<FieldError>? errors = null,
        IReadOnlyList<ProblemUsage>? usages = null,
        string? target = null,
        object? current = null,
        SlugConflict? conflict = null)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(status, 400);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(status, 599);
        ArgumentException.ThrowIfNullOrWhiteSpace(code);
        ArgumentException.ThrowIfNullOrWhiteSpace(traceId);

        return new ProblemDocument(TypePrefix + code, ErrorMap.TitleFor(code), status, code, traceId, errors, usages, target, current, conflict);
    }
}
