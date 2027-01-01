using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Admin;
using Portfolio.Api.Http;
using Portfolio.Application.Cv;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The colour sets of the CV for the owner (U12): <c>/api/admin/cv-palettes</c>. A change and a removal carry the version in
/// <c>If-Match</c>. The sets of the two templates are listed with the others and refuse both.
/// </summary>
public sealed class CvPaletteAdminEndpoints : IEndpointModule
{
    private const string Target = "cvPalette";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/cv-palettes", async (HttpContext http, [FromServices] CvPaletteService palettes) =>
                TypedResults.Ok(await palettes.ListAsync(http.RequestAborted)))
            .Produces(StatusCodes.Status401Unauthorized)
            .WithName("listCvPalettes")
            .WithSummary("The colour sets of the CV: those of the templates first, then those of the owner");

        group.MapPost("/cv-palettes", async (CvPaletteInput body, HttpContext http, [FromServices] CvPaletteService palettes) =>
                ContentWriteHttp.Respond(await palettes.CreateAsync(body, http.RequestAborted), Target, item => $"/api/admin/cv-palettes/{item.Id}"))
            .Errors(withVersion: false)
            .Produces<CvPaletteItem>(StatusCodes.Status201Created)
            .WithName("createCvPalette")
            .WithSummary("Keep a new colour set");

        group.MapPut("/cv-palettes/{id:guid}", async (Guid id, CvPaletteInput body, HttpContext http, [FromServices] CvPaletteService palettes) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await palettes.UpdateAsync(id, version, body, http.RequestAborted), Target)
                    : problem!)
            .Errors()
            .Produces<CvPaletteItem>(StatusCodes.Status200OK)
            .WithName("updateCvPalette")
            .WithSummary("Rename a colour set or replace its colours");

        group.MapDelete("/cv-palettes/{id:guid}", async (Guid id, HttpContext http, [FromServices] CvPaletteService palettes) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await palettes.DeleteAsync(id, version, http.RequestAborted), Target)
                    : problem!)
            .Errors()
            .Produces(StatusCodes.Status204NoContent)
            .WithName("deleteCvPalette")
            .WithSummary("Remove a colour set; a CV that uses its colours keeps them");
    }
}
