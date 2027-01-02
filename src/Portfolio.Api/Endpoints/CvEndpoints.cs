using Portfolio.Api.Http;
using Portfolio.Application.Cv;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The CV: the PDF download with its own rate limit (PS31 to PS35) and the flags of the languages
/// a CV can be made in (PS36). The browser calls the download straight at the API through the
/// tunnel route for <c>/api/public/</c>; the web only reads the flags.
/// </summary>
public sealed class CvEndpoints : IEndpointModule
{
    public const string DownloadPolicyName = "cv-download";

    private const string LanguageParameterName = "lang";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/public/cv.pdf", DownloadAsync)
            .RequireRateLimiting(DownloadPolicyName)
            .WithTags("Content")
            .Produces(StatusCodes.Status200OK, contentType: "application/pdf")
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("downloadCv")
            .WithSummary("The CV as a PDF in one language");

        endpoints.MapGet("/api/public/cv/availability", AvailabilityAsync)
            .RequireRateLimiting(ContentEndpoints.RateLimitPolicyName)
            .WithTags("Content")
            .Produces<CvAvailabilityResponse>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses()
            .WithName("getCvAvailability")
            .WithSummary("Which languages a CV can be made in");
    }

    private static async Task<IResult> DownloadAsync(
        HttpContext http,
        ICvDataReader reader,
        ICvLayoutRepository layouts,
        ICvPdfService service,
        ICvDownloadedPublisher publisher,
        TimeProvider clock)
    {
        var languageValues = http.Request.Query[LanguageParameterName];
        if (languageValues.Count != 1 || !CvLanguages.TryParse(languageValues[0], out var language))
        {
            return PublicJson.Invalid(LanguageParameterName);
        }

        // The same rule as the availability flag decides whether there is a CV (PS36).
        var source = await reader.ReadAsync(http.RequestAborted);
        var data = CvAvailability.Build(source, language, await layouts.GetPublishedAsync(language, http.RequestAborted));
        if (data is null)
        {
            return new Problem(StatusCodes.Status404NotFound, ErrorCodes.CvUnavailable);
        }

        var document = await service.GetAsync(data, http.RequestAborted);

        var headers = http.Response.Headers;
        headers.ContentDisposition = $"attachment; filename=\"{document.FileName}\"";
        headers.CacheControl = "no-store";
        headers.XContentTypeOptions = "nosniff";

        // The event is for a whole download (PS33): not for a request that asks for a part, and
        // only once the answer has been sent. A receiver that fails is logged by the publisher.
        if (!http.Request.Headers.ContainsKey("Range"))
        {
            var utm = UtmCampaign.Normalize(http.Request.Query[UtmCampaign.ParameterName].ToString());
            http.Response.OnCompleted(async () =>
            {
                if (!http.RequestAborted.IsCancellationRequested)
                {
                    await publisher.PublishAsync(
                        new CvDownloaded(CvLanguages.Code(language), utm, clock.GetUtcNow()),
                        CancellationToken.None);
                }
            });
        }

        return Results.Bytes(document.Content, "application/pdf");
    }

    private static async Task<IResult> AvailabilityAsync(HttpContext http, ICvDataReader reader)
    {
        var source = await reader.ReadAsync(http.RequestAborted);
        return PublicJson.Respond(
            http,
            new CvAvailabilityResponse(
                CvAvailability.IsAvailable(source, CvLanguage.En),
                CvAvailability.IsAvailable(source, CvLanguage.Vi)));
    }

    private sealed class Problem(int status, string code) : IResult
    {
        public Task ExecuteAsync(HttpContext httpContext) => ProblemWriter.WriteAsync(httpContext, status, code);
    }
}
