using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Admin;
using Portfolio.Api.Http;
using Portfolio.Application.Errors;
using Portfolio.Application.Media;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The cover of a project: <c>/api/admin/projects/cover-options</c> and <c>/api/admin/projects/{id}/cover</c> (contract C5c). The
/// path is its own so the project CRUD of U6 can define <c>/api/admin/projects</c> freely. A 404 says whether the project or the
/// image is gone (<c>target</c>), so the screen refreshes the right list (BR4.5).
/// </summary>
public sealed partial class ProjectCoverEndpoints : IEndpointModule
{
    public const string TargetProject = "project";
    public const string TargetMedia = "media";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/projects/cover-options", OptionsAsync)
            .Produces<IReadOnlyList<ProjectOption>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("listProjectCoverOptions")
            .WithSummary("The projects that can get a cover (not in the trash)");

        group.MapPut("/projects/{id:guid}/cover", SetAsync)
            .Produces<CoverResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status409Conflict)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("setProjectCover")
            .WithSummary("Set or replace the cover of a project")
            .WithDescription(
                "The project is checked before the image. 404 not_found with target project or media; 409 project_deleted for a project in the trash. "
                + "Setting the image that is already the cover succeeds and changes nothing. Needs the X-Portfolio-Admin: 1 header and the admin Origin.");

        group.MapDelete("/projects/{id:guid}/cover", RemoveAsync)
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("removeProjectCover")
            .WithSummary("Remove the cover of a project")
            .WithDescription("Also works for a project in the trash. 404 not_found only when the project does not exist. Needs the X-Portfolio-Admin: 1 header and the admin Origin.");
    }

    private static async Task<IResult> OptionsAsync(HttpContext http, [FromServices] ProjectCoverService covers) =>
        TypedResults.Ok(await covers.ListOptionsAsync(http.RequestAborted));

    private static async Task<IResult> SetAsync(
        Guid id,
        [FromBody] SetCoverRequest body,
        HttpContext http,
        [FromServices] ProjectCoverService covers,
        [FromServices] ILogger<ProjectCoverEndpoints> logger)
    {
        if (body.MediaId is not { } mediaId || mediaId == Guid.Empty)
        {
            return new AdminProblem(StatusCodes.Status400BadRequest, ErrorCodes.ValidationFailed, [new FieldError("mediaId", "required")]);
        }

        var outcome = await covers.SetCoverAsync(id, mediaId, http.RequestAborted);
        LogCover(logger, "set", id, outcome.Status.ToString());
        return outcome.Status switch
        {
            CoverStatus.Changed or CoverStatus.Unchanged => TypedResults.Ok(new CoverResponse(id, mediaId)),
            CoverStatus.ProjectDeleted => new AdminProblem(StatusCodes.Status409Conflict, ErrorCodes.ProjectDeleted),
            CoverStatus.MediaNotFound => new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: TargetMedia),
            _ => new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: TargetProject),
        };
    }

    private static async Task<IResult> RemoveAsync(
        Guid id,
        HttpContext http,
        [FromServices] ProjectCoverService covers,
        [FromServices] ILogger<ProjectCoverEndpoints> logger)
    {
        var outcome = await covers.RemoveCoverAsync(id, http.RequestAborted);
        LogCover(logger, "remove", id, outcome.Status.ToString());
        return outcome.Status == CoverStatus.ProjectNotFound
            ? new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: TargetProject)
            : TypedResults.NoContent();
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Project cover {Action}: project {ProjectId} {Outcome}")]
    private static partial void LogCover(ILogger logger, string action, Guid projectId, string outcome);
}
