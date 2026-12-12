using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Admin;
using Portfolio.Api.Http;
using Portfolio.Application.Errors;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The public file of an image: <c>GET /api/public/media/{id}.webp</c> (contract C16). Only the WebP file that was made from the
/// upload exists; no path serves an original. The path is the id, so it never changes (BR2.1), and the answer never changes for
/// an id either, so it is cached for a year as <c>immutable</c> (NFR13.3). It has no session and no rate counter of its own: a
/// lookup of one row and one read of the store, behind a cache rule at Cloudflare. Not found for an id with no record, also when a
/// leftover file exists (BR3.5).
/// </summary>
public sealed class PublicMediaEndpoints : IEndpointModule
{
    public const string CacheControl = "public, max-age=31536000, immutable";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        endpoints.MapMethods(
                "/api/public/media/{id:guid}.webp",
                [HttpMethods.Get, HttpMethods.Head],
                ServeAsync)
            .WithTags("Media")
            .Produces(StatusCodes.Status200OK, contentType: MediaAsset.WebpContentType)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status500InternalServerError)
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("getPublicMediaFile")
            .WithSummary("The WebP file of an image")
            .WithDescription("Content-Type image/webp with Cache-Control public, max-age=31536000, immutable. 404 not_found for an unknown id; 503 storage_unavailable when the store is down.");
    }

    private static async Task<IResult> ServeAsync(Guid id, HttpContext http, [FromServices] MediaService media)
    {
        PublicFileResult opened;
        try
        {
            opened = await media.OpenPublicAsync(id, http.RequestAborted);
        }
        catch (MediaStoreException)
        {
            RequestEvent.Set(http, ErrorCodes.StorageUnavailable);
            return new AdminProblem(StatusCodes.Status503ServiceUnavailable, ErrorCodes.StorageUnavailable);
        }

        if (opened.File is null)
        {
            await opened.DisposeAsync();
            return PublicJson.NotFound();
        }

        return new FileResult(opened);
    }

    private sealed class FileResult(PublicFileResult opened) : IResult
    {
        public async Task ExecuteAsync(HttpContext httpContext)
        {
            await using (opened)
            {
                var file = opened.File!;
                var response = httpContext.Response;
                response.StatusCode = StatusCodes.Status200OK;
                response.ContentType = MediaAsset.WebpContentType;
                response.ContentLength = file.Length;
                response.Headers.CacheControl = CacheControl;
                if (!HttpMethods.IsHead(httpContext.Request.Method))
                {
                    await file.Content.CopyToAsync(response.Body, httpContext.RequestAborted);
                }
            }
        }
    }
}
