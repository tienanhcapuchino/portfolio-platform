using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Net.Http.Headers;
using Microsoft.OpenApi;
using Portfolio.Api.Admin;
using Portfolio.Api.Http;
using Portfolio.Application.Errors;
using Portfolio.Application.Media;

namespace Portfolio.Api.Endpoints;

/// <summary>The body of the upload, for the OpenAPI document only: the endpoint reads the stream itself.</summary>
public sealed record MediaUploadForm(IFormFile File);

/// <summary>
/// The image library of the owner: <c>/api/admin/media*</c> (contract C6), in the admin group (a session, the CSRF check of a
/// change, no cache). An upload may be 5 MB plus 64 KB of multipart framing, not the 4 KB of the other admin endpoints
/// (NFR14.1); the body is read as a stream into one buffer of at most 5 MB, never to a file on disk. Only the id of an image, the
/// sizes and a fixed code are logged: no cookie, no key, no file name, no content (NFR6.7, NFR13.10).
/// </summary>
public sealed partial class MediaEndpoints : IEndpointModule
{
    /// <summary>5 MB for the file plus room for the multipart framing (performance design).</summary>
    public const int UploadBodyLimit = (5 * 1024 * 1024) + (64 * 1024);

    public const int SlowUploadMilliseconds = 5000;

    private const string PageParameter = "page";
    private const string PageSizeParameter = "pageSize";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/media", ListAsync)
            .Produces<MediaPage>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("listMedia")
            .WithSummary("The images, newest first, 24 a page (at most 100)")
            .WithDescription("Every image has its usageCount and its usages: each project, policy page or profile that uses it, once, so the library can link to them. 422 validation_failed when page or pageSize is not a whole number in range.")
            .AddOpenApiOperationTransformer((operation, _, _) =>
            {
                operation.Parameters ??= [];
                operation.Parameters.Add(Parameter(PageParameter, "1"));
                operation.Parameters.Add(Parameter(PageSizeParameter, "1", "100"));
                return Task.CompletedTask;
            });

        group.MapPost("/media", UploadAsync)
            .WithMetadata(new AdminBodyLimit(UploadBodyLimit))
            .DisableAntiforgery()
            .Accepts<MediaUploadForm>("multipart/form-data")
            .Produces<MediaItem>(StatusCodes.Status201Created)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status415UnsupportedMediaType)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("uploadMedia")
            .WithSummary("Upload one image")
            .WithDescription(
                "multipart/form-data with one file field. The type is read from the content (JPEG, PNG, WebP, GIF); the image is turned into a WebP with the long edge at most 2000 pixels and no metadata. "
                + "400 validation_failed when the file is missing or not an image; 413 file_too_large above 5 MB (exactly 5 MB is accepted) or request_too_large; "
                + "415 unsupported_media_type for SVG and other types; 422 image_too_large_to_process or storage_quota_exceeded; "
                + "429 rate_limited with Retry-After when the processing slot is busy; 503 storage_unavailable when the store is down. "
                + "Needs the X-Portfolio-Admin: 1 header and the admin Origin.");

        Change(group.MapDelete("/media/{id:guid}", DeleteAsync))
            .Produces(StatusCodes.Status409Conflict)
            .WithName("deleteMedia")
            .WithSummary("Delete an image that is not used")
            .WithDescription("409 media_in_use with the list of usages (soft deleted projects included); 404 not_found. Needs the X-Portfolio-Admin: 1 header and the admin Origin.");

        group.MapGet("/media/{id:guid}/usages", UsagesAsync)
            .Produces<IReadOnlyList<MediaUsageItem>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("listMediaUsages")
            .WithSummary("Where an image is used");

        group.MapPut("/media/{id:guid}/alt", UpdateAltAsync)
            .Produces<MediaItem>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("updateMediaAlt")
            .WithSummary("Set the description of an image in both languages")
            .WithDescription("Each text has at most 300 characters; 400 validation_failed with the field name otherwise. Needs the X-Portfolio-Admin: 1 header and the admin Origin.");
    }

    private static OpenApiParameter Parameter(string name, string minimum, string? maximum = null) =>
        new()
        {
            Name = name,
            In = ParameterLocation.Query,
            Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Format = "int32", Minimum = minimum, Maximum = maximum },
        };

    private static RouteHandlerBuilder Change(RouteHandlerBuilder builder) =>
        builder
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status500InternalServerError);

    private static async Task<IResult> ListAsync(HttpContext http, [FromServices] MediaService media)
    {
        if (!TryReadInt(http, PageParameter, 1, 1, int.MaxValue, out var page))
        {
            return Invalid(PageParameter);
        }

        if (!TryReadInt(http, PageSizeParameter, MediaService.DefaultPageSize, 1, MediaService.MaxPageSize, out var pageSize))
        {
            return Invalid(PageSizeParameter);
        }

        return TypedResults.Ok(await media.ListAsync(page, pageSize, http.RequestAborted));
    }

    private static IResult Invalid(string field) =>
        new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed, [new FieldError(field, "invalid_value")]);

    private static bool TryReadInt(HttpContext http, string name, int fallback, int min, int max, out int value)
    {
        var values = http.Request.Query[name];
        value = fallback;
        if (values.Count == 0)
        {
            return true;
        }

        return values.Count == 1
            && int.TryParse(values[0], System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out value)
            && value >= min && value <= max;
    }

    private static async Task<IResult> UploadAsync(
        HttpContext http,
        [FromServices] MediaService media,
        [FromServices] ILogger<MediaEndpoints> logger)
    {
        var file = await ReadFileAsync(http.Request, http.RequestAborted);
        if (file is null)
        {
            RequestEvent.Set(http, "upload_invalid");
            return new AdminProblem(StatusCodes.Status400BadRequest, ErrorCodes.ValidationFailed, [new FieldError("file", "required")]);
        }

        var result = await media.UploadAsync(file.Content, file.FileName, http.RequestAborted);
        var metrics = result.Metrics;
        if (result.Item is { } item)
        {
            RequestEvent.Set(http, "upload_ok");
            LogUpload(logger, item.Id, "ok", metrics.InputBytes, metrics.OutputBytes, metrics.Pixels, metrics.ProcessMilliseconds, metrics.WaitMilliseconds, RequestTrace.IdOf(http));
            if (metrics.ProcessMilliseconds > SlowUploadMilliseconds)
            {
                LogSlowUpload(logger, metrics.ProcessMilliseconds, RequestTrace.IdOf(http));
            }

            return Results.Json(item, statusCode: StatusCodes.Status201Created);
        }

        var (status, code) = Describe(result.Failure!.Value);
        RequestEvent.Set(http, code);
        LogUpload(logger, null, code, metrics.InputBytes, metrics.OutputBytes, metrics.Pixels, metrics.ProcessMilliseconds, metrics.WaitMilliseconds, RequestTrace.IdOf(http));
        if (result.Failure == UploadFailure.Busy)
        {
            http.Response.Headers.RetryAfter = ((int)ConcurrencyGate.WaitLimit.TotalSeconds).ToString(System.Globalization.CultureInfo.InvariantCulture);
        }

        return new AdminProblem(
            status,
            code,
            result.Failure == UploadFailure.NotAnImage ? [new FieldError("file", "not_an_image")] : null);
    }

    private static (int Status, string Code) Describe(UploadFailure failure) => failure switch
    {
        UploadFailure.FileTooLarge => (StatusCodes.Status413PayloadTooLarge, ErrorCodes.FileTooLarge),
        UploadFailure.NotAnImage => (StatusCodes.Status400BadRequest, ErrorCodes.ValidationFailed),
        UploadFailure.UnsupportedType => (StatusCodes.Status415UnsupportedMediaType, ErrorCodes.UnsupportedMediaType),
        UploadFailure.TooLargeToProcess => (StatusCodes.Status422UnprocessableEntity, ErrorCodes.ImageTooLargeToProcess),
        UploadFailure.QuotaExceeded => (StatusCodes.Status422UnprocessableEntity, ErrorCodes.StorageQuotaExceeded),
        UploadFailure.Busy => (StatusCodes.Status429TooManyRequests, ErrorCodes.RateLimited),
        UploadFailure.StoreUnavailable => (StatusCodes.Status503ServiceUnavailable, ErrorCodes.StorageUnavailable),
        _ => (StatusCodes.Status500InternalServerError, ErrorCodes.InternalError),
    };

    private sealed record UploadedFile(byte[] Content, string? FileName);

    /// <summary>
    /// Reads the field named <c>file</c> from the multipart body into memory, at most 5 MB and one byte more (so the service can say
    /// the file is too large). Null when the body is not multipart, has no such field or is damaged.
    /// </summary>
    private static async Task<UploadedFile?> ReadFileAsync(HttpRequest request, CancellationToken cancellationToken)
    {
        if (!MediaTypeHeaderValue.TryParse(request.ContentType, out var contentType)
            || !contentType.MediaType.Equals("multipart/form-data", StringComparison.OrdinalIgnoreCase)
            || HeaderUtilities.RemoveQuotes(contentType.Boundary).Value is not { Length: > 0 and <= 200 } boundary)
        {
            return null;
        }

        try
        {
            var reader = new MultipartReader(boundary, request.Body) { BodyLengthLimit = UploadBodyLimit };
            while (await reader.ReadNextSectionAsync(cancellationToken) is { } section)
            {
                if (!ContentDispositionHeaderValue.TryParse(section.ContentDisposition, out var disposition)
                    || !disposition.IsFileDisposition()
                    || !string.Equals(HeaderUtilities.RemoveQuotes(disposition.Name).Value, "file", StringComparison.Ordinal))
                {
                    continue;
                }

                using var buffer = new MemoryStream();
                var chunk = new byte[81920];
                int read;
                while (buffer.Length <= MediaService.MaxFileBytes && (read = await section.Body.ReadAsync(chunk, cancellationToken)) > 0)
                {
                    await buffer.WriteAsync(chunk.AsMemory(0, read), cancellationToken);
                }

                var name = HeaderUtilities.RemoveQuotes(disposition.FileName).Value
                    ?? HeaderUtilities.RemoveQuotes(disposition.FileNameStar).Value;
                return new UploadedFile(buffer.ToArray(), name);
            }
        }
        catch (InvalidDataException)
        {
            return null;
        }
        catch (IOException) when (!cancellationToken.IsCancellationRequested)
        {
            return null;
        }

        return null;
    }

    private static async Task<IResult> DeleteAsync(Guid id, HttpContext http, [FromServices] MediaService media, [FromServices] ILogger<MediaEndpoints> logger)
    {
        var outcome = await media.DeleteAsync(id, http.RequestAborted);
        switch (outcome.Status)
        {
            case MediaDeleteStatus.Deleted:
                RequestEvent.Set(http, "media_deleted");
                LogDelete(logger, id, "deleted");
                return TypedResults.NoContent();
            case MediaDeleteStatus.InUse:
                RequestEvent.Set(http, ErrorCodes.MediaInUse);
                LogDelete(logger, id, "in_use");
                return new AdminProblem(
                    StatusCodes.Status409Conflict,
                    ErrorCodes.MediaInUse,
                    usages: outcome.Usages.Select(usage => new ProblemUsage(usage.Kind, usage.Id, usage.Title, usage.Deleted)).ToList());
            default:
                return new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound);
        }
    }

    private static async Task<IResult> UsagesAsync(Guid id, HttpContext http, [FromServices] MediaService media) =>
        await media.ListUsagesAsync(id, http.RequestAborted) is { } usages
            ? TypedResults.Ok(usages)
            : new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound);

    private static async Task<IResult> UpdateAltAsync(Guid id, [FromBody] SetAltRequest body, HttpContext http, [FromServices] MediaService media)
    {
        var result = await media.UpdateAltAsync(id, body.AltVi, body.AltEn, http.RequestAborted);
        return result.Status switch
        {
            AltStatus.Saved => TypedResults.Ok(result.Item),
            AltStatus.Invalid => new AdminProblem(
                StatusCodes.Status400BadRequest,
                ErrorCodes.ValidationFailed,
                result.InvalidFields.Select(field => new FieldError(field, "too_long")).ToList()),
            _ => new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound),
        };
    }

    [LoggerMessage(
        Level = LogLevel.Information,
        Message = "Media upload {Result}: image {MediaId}, {InputBytes} bytes in, {OutputBytes} out, {Pixels} pixels, processed in {ProcessMs} ms, waited {WaitMs} ms, trace {TraceId}")]
    private static partial void LogUpload(ILogger logger, Guid? mediaId, string result, long inputBytes, long outputBytes, long pixels, long processMs, long waitMs, string traceId);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Media upload was slow: {ProcessMs} ms of processing, trace {TraceId}")]
    private static partial void LogSlowUpload(ILogger logger, long processMs, string traceId);

    [LoggerMessage(Level = LogLevel.Information, Message = "Media delete: {MediaId} {Outcome}")]
    private static partial void LogDelete(ILogger logger, Guid mediaId, string outcome);
}
