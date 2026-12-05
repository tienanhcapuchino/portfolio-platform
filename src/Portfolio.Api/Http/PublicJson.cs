using System.Security.Cryptography;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Unicode;
using Microsoft.Net.Http.Headers;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Http;

/// <summary>
/// Success and error answers of the public read endpoints. A success body is serialised once so the
/// ETag is the SHA-256 of exactly the bytes sent (BR4.5); the same data gives the same body.
/// </summary>
public static class PublicJson
{
    public const string ContentType = "application/json";

    // Vietnamese text stays readable UTF-8; only the characters HTML cares about are escaped.
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        Encoder = JavaScriptEncoder.Create(new TextEncoderSettings(UnicodeRanges.All)),
    };

    public static IResult Respond<T>(HttpContext http, T value)
    {
        var body = JsonSerializer.SerializeToUtf8Bytes(value, Options);
        var tag = new EntityTagHeaderValue($"\"{Convert.ToHexStringLower(SHA256.HashData(body))}\"");

        var headers = http.Response.Headers;
        headers.ETag = tag.ToString();
        headers.CacheControl = "no-cache";

        if (Matches(http.Request.GetTypedHeaders().IfNoneMatch, tag))
        {
            return Results.StatusCode(StatusCodes.Status304NotModified);
        }

        return Results.Bytes(body, $"{ContentType}; charset=utf-8");
    }

    public static IResult NotFound() =>
        new ProblemResult(StatusCodes.Status404NotFound, ErrorCodes.NotFound);

    public static IResult Invalid(string field) =>
        new ProblemResult(
            StatusCodes.Status422UnprocessableEntity,
            ErrorCodes.ValidationFailed,
            [new FieldError(field, "invalid_value")]);

    /// <summary>The weak comparison of If-None-Match: a list of tags, or <c>*</c>.</summary>
    private static bool Matches(IList<EntityTagHeaderValue>? candidates, EntityTagHeaderValue current)
    {
        if (candidates is null)
        {
            return false;
        }

        foreach (var candidate in candidates)
        {
            if (candidate.Equals(EntityTagHeaderValue.Any) || candidate.Compare(current, useStrongComparison: false))
            {
                return true;
            }
        }

        return false;
    }

    private sealed class ProblemResult(int status, string code, IReadOnlyList<FieldError>? errors = null) : IResult
    {
        public Task ExecuteAsync(HttpContext httpContext) => ProblemWriter.WriteAsync(httpContext, status, code, errors);
    }
}

/// <summary>Declares the statuses every public read can answer with, for the OpenAPI document.</summary>
public static class PublicReadDocumentation
{
    public static RouteHandlerBuilder WithPublicReadResponses(
        this RouteHandlerBuilder builder,
        bool notFound = false,
        bool validation = false)
    {
        builder.Produces(StatusCodes.Status304NotModified);
        if (notFound)
        {
            builder.Produces(StatusCodes.Status404NotFound);
        }

        if (validation)
        {
            builder.Produces(StatusCodes.Status422UnprocessableEntity);
        }

        return builder
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError);
    }
}
