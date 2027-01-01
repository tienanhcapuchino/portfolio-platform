using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Admin;
using Portfolio.Api.Http;
using Portfolio.Application.Cv;
using Portfolio.Application.Errors;
using Portfolio.Domain.Content;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The CV layout for the owner (U12), per language: <c>/api/admin/cv-layout/{lang}</c>. The draft is saved under the version in
/// <c>If-Match</c> (0 for the first save). A publish needs two versions, the draft in <c>If-Match</c> and what is public in the
/// body, because either may have changed since the screen read them. A preview has its own rate limit.
/// </summary>
public sealed class CvLayoutAdminEndpoints : IEndpointModule
{
    public const string PreviewPolicyName = "admin-cv-preview";

    private const string Target = "cvLayout";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/cv-layout/{lang}", async (string lang, HttpContext http, [FromServices] CvLayoutService layouts) =>
                CvLanguages.TryParse(lang, out var language)
                    ? TypedResults.Ok(await layouts.GetAsync(language, http.RequestAborted))
                    : ContentWriteHttp.Invalid(nameof(lang)))
            .Produces<CvLayoutState>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .WithName("getCvLayout")
            .WithSummary("The CV layout of a language; the default at version 0 before the first save");

        group.MapPut("/cv-layout/{lang}", async (string lang, CvLayout body, HttpContext http, [FromServices] CvLayoutService layouts) =>
            {
                if (!CvLanguages.TryParse(lang, out var language))
                {
                    return ContentWriteHttp.Invalid(nameof(lang));
                }

                return ContentWriteHttp.TryReadVersion(http, out var version, out var problem, minimum: 0)
                    ? ContentWriteHttp.Respond(await layouts.SaveDraftAsync(language, version, body, http.RequestAborted), Target)
                    : problem!;
            })
            .Errors()
            .Produces<CvLayoutState>(StatusCodes.Status200OK)
            .WithName("updateCvLayout")
            .WithSummary("Save the draft of a CV layout");

        group.MapPost("/cv-layout/{lang}/publish", async (string lang, CvPublicationRequest body, HttpContext http, [FromServices] CvLayoutService layouts) =>
            {
                if (!CvLanguages.TryParse(lang, out var language))
                {
                    return ContentWriteHttp.Invalid(nameof(lang));
                }

                return ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await layouts.PublishAsync(language, version, body.PublishedVersion, http.RequestAborted), Target)
                    : problem!;
            })
            .Errors()
            .Produces<CvLayoutState>(StatusCodes.Status200OK)
            .WithName("publishCvLayout")
            .WithSummary("Make the draft the layout of the public PDF");

        group.MapPost("/cv-layout/{lang}/restore", async (string lang, CvPublicationRequest body, HttpContext http, [FromServices] CvLayoutService layouts) =>
                CvLanguages.TryParse(lang, out var language)
                    ? ContentWriteHttp.Respond(await layouts.RestoreAsync(language, body.PublishedVersion, http.RequestAborted), Target)
                    : ContentWriteHttp.Invalid(nameof(lang)))
            .Errors(withVersion: false)
            .Produces<CvLayoutState>(StatusCodes.Status200OK)
            .WithName("restoreCvLayout")
            .WithSummary("Bring back the layout that was public before");

        group.MapPost("/cv-layout/{lang}/preview", PreviewAsync)
            .RequireRateLimiting(PreviewPolicyName)
            .Errors(withVersion: false)
            .Produces<CvPreview>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("previewCvLayout")
            .WithSummary("The PDF of settings that need not be saved");
    }

    private static async Task<IResult> PreviewAsync(string lang, CvLayout body, HttpContext http, [FromServices] CvLayoutService layouts)
    {
        if (!CvLanguages.TryParse(lang, out var language))
        {
            return ContentWriteHttp.Invalid(nameof(lang));
        }

        var result = await layouts.PreviewAsync(language, body, http.RequestAborted);
        return result.Status switch
        {
            CvPreviewStatus.Ok => TypedResults.Ok(result.Preview),
            CvPreviewStatus.Unavailable => new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.CvUnavailable),
            CvPreviewStatus.Busy => new AdminProblem(StatusCodes.Status503ServiceUnavailable, ErrorCodes.CvRendererBusy),
            _ => new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed, result.Errors),
        };
    }
}
