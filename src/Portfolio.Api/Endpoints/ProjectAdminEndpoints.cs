using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Admin;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// Projects for the admin screens: <c>/api/admin/projects*</c> (contract C5). One resource per kind, the version in <c>If-Match</c>,
/// a 409 with the stored item for a stale version, 409 <c>project_deleted</c> / <c>project_not_deleted</c> for the state. The
/// project cover path of the media library (<c>/projects/{id}/cover</c>, <c>/projects/cover-options</c>) is a different module.
/// No body, title or summary is ever logged.
/// </summary>
public sealed class ProjectAdminEndpoints : IEndpointModule
{
    private const string Project = "project";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/projects", ListAsync)
            .AddOpenApiOperationTransformer(ListQuery.PageAndState)
            .Produces<AdminPage<ProjectListItem>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .WithName("listAdminProjects")
            .WithSummary("The projects, 20 a page, newest change first; state=trash lists the trash");

        group.MapGet("/projects/{id:guid}", GetAsync)
            .Produces<ProjectDto>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status404NotFound)
            .WithName("getAdminProject")
            .WithSummary("One project with both languages, also one in the trash");

        Write(group.MapPost("/projects", CreateAsync), withVersion: false)
            .Produces<ProjectDto>(StatusCodes.Status201Created)
            .WithMetadata(new AdminBodyLimit(ContentWriteHttp.ContentBodyLimit))
            .WithName("createProject")
            .WithSummary("Create a project as a draft in both languages")
            .WithDescription("Without a slug it is made from the English title. 404 target media for a cover that is gone; 409 slug_taken with who holds it (the trash included); 422 with errors[] (component_not_allowed with line and column, too_long, missing_field, external_image, media_not_found).");

        Write(group.MapPut("/projects/{id:guid}", UpdateAsync))
            .Produces<ProjectDto>(StatusCodes.Status200OK)
            .WithMetadata(new AdminBodyLimit(ContentWriteHttp.ContentBodyLimit))
            .WithName("updateProject")
            .WithSummary("Change a project; the slug changes only before the first publication");

        Write(group.MapDelete("/projects/{id:guid}", TrashAsync))
            .Produces(StatusCodes.Status204NoContent)
            .WithName("trashProject")
            .WithSummary("Move a project to the trash");

        Write(group.MapPost("/projects/{id:guid}/publish", PublishAsync))
            .Produces<PublishedResponse<ProjectDto>>(StatusCodes.Status200OK)
            .WithName("publishProject")
            .WithSummary("Publish one or both languages")
            .WithDescription("languages is a list of vi and en. 422 lists every missing field per language. warnings holds missing_translation:<lang> while one language is not live.");

        Write(group.MapPost("/projects/{id:guid}/unpublish", UnpublishAsync))
            .Produces<PublishedResponse<ProjectDto>>(StatusCodes.Status200OK)
            .WithName("unpublishProject")
            .WithSummary("Take one or both languages back to draft");

        Write(group.MapPost("/projects/{id:guid}/restore", RestoreAsync))
            .Produces<ProjectDto>(StatusCodes.Status200OK)
            .WithName("restoreProject")
            .WithSummary("Bring a project back from the trash in the state it had");

        Write(group.MapDelete("/projects/{id:guid}/permanent", ErasePermanentlyAsync))
            .Produces(StatusCodes.Status204NoContent)
            .WithName("eraseProject")
            .WithSummary("Erase a project in the trash for good; its slug and image uses are freed");
    }

    private static RouteHandlerBuilder Write(RouteHandlerBuilder builder, bool withVersion = true)
    {
        builder
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status409Conflict)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status500InternalServerError);
        return withVersion ? builder.AddOpenApiOperationTransformer(IfMatchHeader.Add) : builder;
    }

    private static async Task<IResult> ListAsync(HttpContext http, [FromServices] ProjectAdminService projects)
    {
        if (!ContentWriteHttp.TryReadPage(http, out var page, out var problem))
        {
            return problem!;
        }

        var state = http.Request.Query["state"];
        if (state.Count > 1 || (state.Count == 1 && state[0] is not ("active" or "trash")))
        {
            return ContentWriteHttp.Invalid("state");
        }

        return TypedResults.Ok(await projects.ListAsync(state.Count == 1 && state[0] == "trash", page, http.RequestAborted));
    }

    private static async Task<IResult> GetAsync(Guid id, HttpContext http, [FromServices] ProjectAdminService projects) =>
        await projects.GetAsync(id, http.RequestAborted) is { } project
            ? TypedResults.Ok(project)
            : new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: Project);

    private static async Task<IResult> CreateAsync(ProjectRequest? body, HttpContext http, [FromServices] ProjectAdminService projects) =>
        ContentWriteHttp.Respond(
            await projects.CreateAsync(body ?? new ProjectRequest(null, null, null, null, null), http.RequestAborted),
            Project,
            created => $"/api/admin/projects/{created.Id}");

    private static async Task<IResult> UpdateAsync(Guid id, ProjectRequest? body, HttpContext http, [FromServices] ProjectAdminService projects) =>
        ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
            ? ContentWriteHttp.Respond(await projects.UpdateAsync(id, version, body ?? new ProjectRequest(null, null, null, null, null), http.RequestAborted), Project)
            : problem!;

    private static async Task<IResult> TrashAsync(Guid id, HttpContext http, [FromServices] ProjectAdminService projects) =>
        ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
            ? ContentWriteHttp.Respond(await projects.TrashAsync(id, version, http.RequestAborted), Project)
            : problem!;

    private static async Task<IResult> PublishAsync(Guid id, PublishRequest? body, HttpContext http, [FromServices] ProjectAdminService projects) =>
        ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
            ? ContentWriteHttp.Respond(await projects.PublishAsync(id, version, body?.Languages, http.RequestAborted), Project)
            : problem!;

    private static async Task<IResult> UnpublishAsync(Guid id, PublishRequest? body, HttpContext http, [FromServices] ProjectAdminService projects) =>
        ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
            ? ContentWriteHttp.Respond(await projects.UnpublishAsync(id, version, body?.Languages, http.RequestAborted), Project)
            : problem!;

    private static async Task<IResult> RestoreAsync(Guid id, HttpContext http, [FromServices] ProjectAdminService projects) =>
        ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
            ? ContentWriteHttp.Respond(await projects.RestoreAsync(id, version, http.RequestAborted), Project)
            : problem!;

    private static async Task<IResult> ErasePermanentlyAsync(Guid id, HttpContext http, [FromServices] ProjectAdminService projects) =>
        ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
            ? ContentWriteHttp.Respond(await projects.ErasePermanentlyAsync(id, version, http.RequestAborted), Project)
            : problem!;
}
