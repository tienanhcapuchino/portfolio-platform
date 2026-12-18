using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Admin;
using Portfolio.Api.Http;
using Portfolio.Application.Branding;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The public read of the look of the site: <c>GET /api/public/branding</c> (contract C11). Without a session, read only, and it answers
/// only what is needed to draw the site (no version, no time of change). The answer may be kept for 60 seconds (NFR22, D-P5): it is the
/// one public answer that is not <c>no-cache</c>, because the login page of the admin reads it on every load. It draws from the counter
/// of the other public reads (<c>public-read</c>). An unknown <c>lang</c> is <c>en</c>, never an error, so the login page cannot fail
/// because of a parameter.
/// </summary>
public sealed class BrandingEndpoints : IEndpointModule
{
    public const string CacheControl = "public, max-age=60";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/public")
            .RequireRateLimiting(ContentEndpoints.RateLimitPolicyName)
            .WithTags("Branding");

        group.MapGet("/branding", async (string? lang, HttpContext http, [FromServices] BrandingService branding) =>
            {
                var result = PublicJson.Respond(http, await branding.GetPublicAsync(lang, http.RequestAborted));

                // The body keeps its ETag, so a revalidation is cheap; only the lifetime differs from the other public reads.
                http.Response.Headers.CacheControl = CacheControl;
                return result;
            })
            .Produces<PublicBranding>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses()
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("getPublicBranding")
            .WithSummary("The logo, favicon, theme, site name and copyright the sites show")
            .WithDescription("lang is vi or en; any other value is en. Cache-Control public, max-age=60.");
    }
}

/// <summary>
/// The branding settings for the owner: <c>GET</c> and <c>PUT /api/admin/branding</c> (contract C12). One record, saved whole under a
/// version in <c>If-Match</c> (0 for the first save). A change needs the session, the CSRF signal and the admin origin like every
/// admin write; the body fits the default 4 KB limit.
/// </summary>
public sealed class BrandingAdminEndpoints : IEndpointModule
{
    private const string Target = "branding";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/branding", async (HttpContext http, [FromServices] BrandingService branding) =>
                TypedResults.Ok(await branding.GetAdminAsync(http.RequestAborted)))
            .Produces<BrandingSettingsDto>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .WithName("getAdminBranding")
            .WithSummary("The branding settings for the form; version 0 and every default before the first save");

        group.MapPut("/branding", async (BrandingSettingsRequest? body, HttpContext http, [FromServices] BrandingService branding) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem, minimum: 0)
                    ? ContentWriteHttp.Respond(
                        await branding.SaveAsync(
                            version,
                            body ?? new BrandingSettingsRequest(null, null, null, null, null, null, null, null, null),
                            http.RequestAborted),
                        Target)
                    : problem!)
            .Errors()
            .Produces<BrandingSettingsDto>(StatusCodes.Status200OK)
            .WithName("updateAdminBranding")
            .WithSummary("Save the whole branding settings")
            .WithDescription("If-Match is the version the form read (0 for the first save). 409 version_conflict carries the stored settings in current; 422 validation_failed lists every wrong field in errors[] (invalid_theme, invalid_display_mode, media_not_found, logo_light_required, favicon_not_square, favicon_too_small, too_long, unknown_placeholder with detail, invalid_characters).");
    }
}
