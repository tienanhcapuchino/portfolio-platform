using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi;
using Portfolio.Api.Admin;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Endpoints;

/// <summary>The <c>If-Match</c> header of a write, listed in the OpenAPI document.</summary>
internal static class IfMatchHeader
{
    public static Task Add(OpenApiOperation operation, Microsoft.AspNetCore.OpenApi.OpenApiOperationTransformerContext context, CancellationToken cancellationToken)
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter
        {
            Name = "If-Match",
            In = ParameterLocation.Header,
            Required = true,
            Description = "The version of the item the screen read",
            Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Format = "int32" },
        });
        return Task.CompletedTask;
    }
}

/// <summary>The <c>page</c> (and for projects the <c>state</c>) query of a list, listed in the OpenAPI document.</summary>
internal static class ListQuery
{
    public static Task Page(OpenApiOperation operation, Microsoft.AspNetCore.OpenApi.OpenApiOperationTransformerContext context, CancellationToken cancellationToken)
    {
        operation.Parameters ??= [];
        operation.Parameters.Add(new OpenApiParameter
        {
            Name = "page",
            In = ParameterLocation.Query,
            Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Format = "int32", Minimum = "1" },
        });
        return Task.CompletedTask;
    }

    public static Task PageAndState(OpenApiOperation operation, Microsoft.AspNetCore.OpenApi.OpenApiOperationTransformerContext context, CancellationToken cancellationToken)
    {
        Page(operation, context, cancellationToken);
        operation.Parameters!.Add(new OpenApiParameter
        {
            Name = "state",
            In = ParameterLocation.Query,
            Schema = new OpenApiSchema { Type = JsonSchemaType.String },
            Description = "active (default) or trash",
        });
        return Task.CompletedTask;
    }
}

internal static class WriteDocs
{
    public static RouteHandlerBuilder Errors(this RouteHandlerBuilder builder, bool withVersion = true)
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
}

/// <summary>The static pages: <c>/api/admin/pages*</c> (contract C5). No create and no delete.</summary>
public sealed class SitePageAdminEndpoints : IEndpointModule
{
    private const string Page = "page";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/pages", async (HttpContext http, [FromServices] SitePageAdminService pages) =>
                TypedResults.Ok(await pages.ListAsync(http.RequestAborted)))
            .Produces<IReadOnlyList<SitePageListItem>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .WithName("listAdminPages")
            .WithSummary("The fixed set of static pages");

        group.MapGet("/pages/{id:guid}", async (Guid id, HttpContext http, [FromServices] SitePageAdminService pages) =>
                await pages.GetAsync(id, http.RequestAborted) is { } page
                    ? (IResult)TypedResults.Ok(page)
                    : new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: Page))
            .Produces<SitePageDto>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status404NotFound)
            .WithName("getAdminPage")
            .WithSummary("One static page with both languages");

        group.MapPut("/pages/{id:guid}", async (Guid id, SitePageRequest? body, HttpContext http, [FromServices] SitePageAdminService pages) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await pages.UpdateAsync(id, version, body ?? new SitePageRequest(null, null), http.RequestAborted), Page)
                    : problem!)
            .Errors()
            .Produces<SitePageDto>(StatusCodes.Status200OK)
            .WithMetadata(new AdminBodyLimit(ContentWriteHttp.ContentBodyLimit))
            .WithName("updateAdminPage")
            .WithSummary("Change a static page (the slug never changes)");

        group.MapPost("/pages/{id:guid}/publish", async (Guid id, PublishRequest? body, HttpContext http, [FromServices] SitePageAdminService pages) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await pages.PublishAsync(id, version, body?.Languages, http.RequestAborted), Page)
                    : problem!)
            .Errors()
            .Produces<PublishedResponse<SitePageDto>>(StatusCodes.Status200OK)
            .WithName("publishAdminPage")
            .WithSummary("Publish one or both languages of a page");

        group.MapPost("/pages/{id:guid}/unpublish", async (Guid id, PublishRequest? body, HttpContext http, [FromServices] SitePageAdminService pages) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await pages.UnpublishAsync(id, version, body?.Languages, http.RequestAborted), Page)
                    : problem!)
            .Errors()
            .Produces<PublishedResponse<SitePageDto>>(StatusCodes.Status200OK)
            .WithName("unpublishAdminPage")
            .WithSummary("Take one or both languages of a page back to draft");
    }
}

/// <summary>The profile: <c>/api/admin/profile</c> (contract C5). One record; a save is shown on the site at once.</summary>
public sealed class ProfileAdminEndpoints : IEndpointModule
{
    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/profile", async (HttpContext http, [FromServices] ProfileAdminService profile) =>
                await profile.GetAsync(http.RequestAborted) is { } item
                    ? (IResult)TypedResults.Ok(item)
                    : new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound, target: "profile"))
            .Produces<ProfileDto>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status404NotFound)
            .WithName("getAdminProfile")
            .WithSummary("The profile");

        group.MapPut("/profile", async (ProfileRequest? body, HttpContext http, [FromServices] ProfileAdminService profile) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await profile.UpdateAsync(version, body ?? new ProfileRequest(null, null, null, null, null), http.RequestAborted), "profile")
                    : problem!)
            .Errors()
            .Produces<ProfileDto>(StatusCodes.Status200OK)
            .WithMetadata(new AdminBodyLimit(ContentWriteHttp.FormBodyLimit))
            .WithName("updateAdminProfile")
            .WithSummary("Change the profile")
            .WithDescription("404 target media for an avatar that is gone; 422 with errors[] for a missing name in either language, a text over its limit or an unsafe link.");
    }
}

/// <summary>Experiences: <c>/api/admin/experiences*</c> (contract C5). The order route is a fixed path, never an id.</summary>
public sealed class ExperienceAdminEndpoints : IEndpointModule
{
    private const string Experience = "experience";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/experiences", async (HttpContext http, [FromServices] ExperienceAdminService experiences) =>
                TypedResults.Ok(await experiences.ListAsync(http.RequestAborted)))
            .Produces<IReadOnlyList<ExperienceDto>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .WithName("listAdminExperiences")
            .WithSummary("The experiences in display order");

        group.MapPost("/experiences", async (ExperienceRequest? body, HttpContext http, [FromServices] ExperienceAdminService experiences) =>
                ContentWriteHttp.Respond(
                    await experiences.CreateAsync(Normalize(body), http.RequestAborted),
                    Experience,
                    created => $"/api/admin/experiences/{created.Id}"))
            .Errors(withVersion: false)
            .Produces<ExperienceDto>(StatusCodes.Status201Created)
            .WithMetadata(new AdminBodyLimit(ContentWriteHttp.FormBodyLimit))
            .WithName("createExperience")
            .WithSummary("Create an experience at the end of the list");

        group.MapPut("/experiences/order", async (OrderRequest? body, HttpContext http, [FromServices] ExperienceAdminService experiences) =>
                ContentWriteHttp.Respond(await experiences.ReorderAsync(body ?? new OrderRequest(null), http.RequestAborted), Experience))
            .Errors(withVersion: false)
            .Produces<IReadOnlyList<ExperienceDto>>(StatusCodes.Status200OK)
            .WithName("reorderExperiences")
            .WithSummary("Save the order of the whole list in one transaction")
            .WithDescription("items holds every experience once with the version the screen read. 404 and 409 carry the list as it is now in current.");

        group.MapPut("/experiences/{id:guid}", async (Guid id, ExperienceRequest? body, HttpContext http, [FromServices] ExperienceAdminService experiences) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await experiences.UpdateAsync(id, version, Normalize(body), http.RequestAborted), Experience)
                    : problem!)
            .Errors()
            .Produces<ExperienceDto>(StatusCodes.Status200OK)
            .WithMetadata(new AdminBodyLimit(ContentWriteHttp.FormBodyLimit))
            .WithName("updateExperience")
            .WithSummary("Change an experience");

        group.MapDelete("/experiences/{id:guid}", async (Guid id, HttpContext http, [FromServices] ExperienceAdminService experiences) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await experiences.DeleteAsync(id, version, http.RequestAborted), Experience)
                    : problem!)
            .Errors()
            .Produces(StatusCodes.Status204NoContent)
            .WithName("deleteExperience")
            .WithSummary("Erase an experience for good");
    }

    private static ExperienceRequest Normalize(ExperienceRequest? body) => body ?? new ExperienceRequest(null, null, null, null, null, null, null);
}

/// <summary>Skills: <c>/api/admin/skills*</c> (contract C5). Paged by 20; no reorder in this Unit.</summary>
public sealed class SkillAdminEndpoints : IEndpointModule
{
    private const string Skill = "skill";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/skills", async (HttpContext http, [FromServices] SkillAdminService skills) =>
                ContentWriteHttp.TryReadPage(http, out var page, out var problem)
                    ? TypedResults.Ok(await skills.ListAsync(page, http.RequestAborted))
                    : problem!)
            .AddOpenApiOperationTransformer(ListQuery.Page)
            .Produces<AdminPage<SkillDto>>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .WithName("listAdminSkills")
            .WithSummary("The skills, 20 a page, in display order");

        group.MapPost("/skills", async (SkillRequest? body, HttpContext http, [FromServices] SkillAdminService skills) =>
                ContentWriteHttp.Respond(
                    await skills.CreateAsync(body ?? new SkillRequest(null, null), http.RequestAborted),
                    Skill,
                    created => $"/api/admin/skills/{created.Id}"))
            .Errors(withVersion: false)
            .Produces<SkillDto>(StatusCodes.Status201Created)
            .WithName("createSkill")
            .WithSummary("Create a skill at the end of the list");

        group.MapPut("/skills/{id:guid}", async (Guid id, SkillRequest? body, HttpContext http, [FromServices] SkillAdminService skills) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await skills.UpdateAsync(id, version, body ?? new SkillRequest(null, null), http.RequestAborted), Skill)
                    : problem!)
            .Errors()
            .Produces<SkillDto>(StatusCodes.Status200OK)
            .WithName("updateSkill")
            .WithSummary("Change a skill");

        group.MapDelete("/skills/{id:guid}", async (Guid id, HttpContext http, [FromServices] SkillAdminService skills) =>
                ContentWriteHttp.TryReadVersion(http, out var version, out var problem)
                    ? ContentWriteHttp.Respond(await skills.DeleteAsync(id, version, http.RequestAborted), Skill)
                    : problem!)
            .Errors()
            .Produces(StatusCodes.Status204NoContent)
            .WithName("deleteSkill")
            .WithSummary("Erase a skill for good");
    }
}

/// <summary>The Markdown preview: <c>POST /api/admin/content/preview</c> (contract C5v). Always 200 with html and errors; nothing is stored.</summary>
public sealed class ContentPreviewEndpoints : IEndpointModule
{
    public const string RateLimitPolicyName = "admin-preview";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapPost("/content/preview", (PreviewRequest? body, [FromServices] ContentPreviewService preview) =>
                preview.Preview(body?.Markdown) is { } result
                    ? (IResult)TypedResults.Ok(result)
                    : ContentWriteHttp.Invalid("markdown", "too_long"))
            .RequireRateLimiting(RateLimitPolicyName)
            .WithMetadata(new AdminBodyLimit(ContentWriteHttp.ContentBodyLimit))
            .Produces<PreviewResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status429TooManyRequests)
            .WithName("previewContent")
            .WithSummary("Render Markdown the way the public site shows it")
            .WithDescription("Always 200 with html and errors[] for a text up to 100,000 characters; a longer text is 422 too_long. Nothing is read or stored. 60 requests a minute.");
    }
}
