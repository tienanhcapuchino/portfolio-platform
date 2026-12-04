using System.Text.Json.Serialization;

namespace Portfolio.Application.Errors;

/// <summary>A validation error of one field.</summary>
public sealed record FieldError(string Field, string Code);

/// <summary>The single error shape of the API (contract C10, schema name ProblemDetails).</summary>
public sealed record ProblemDocument(
    string Type,
    string Title,
    int Status,
    string Code,
    string TraceId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] IReadOnlyList<FieldError>? Errors = null)
{
    public const string MediaType = "application/problem+json";

    public const string TypePrefix = "urn:portfolio:error:";

    public static ProblemDocument Create(
        int status,
        string code,
        string traceId,
        IReadOnlyList<FieldError>? errors = null)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(status, 400);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(status, 599);
        ArgumentException.ThrowIfNullOrWhiteSpace(code);
        ArgumentException.ThrowIfNullOrWhiteSpace(traceId);

        return new ProblemDocument(TypePrefix + code, ErrorMap.TitleFor(code), status, code, traceId, errors);
    }
}
