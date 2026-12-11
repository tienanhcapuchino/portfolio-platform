using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi;
using Portfolio.Api.Admin;
using Portfolio.Api.Http;
using Portfolio.Application.Contact;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The owner's inbox of the contact form: <c>/api/admin/messages*</c>, in the admin group (a session, the CSRF
/// check of a change, 4 KB of body, no cache). Mapped only while the admin login is enabled. No name, email,
/// text or address is logged; a deletion logs the message id and what happened (NFR1.1, NFR1.9).
/// </summary>
public sealed partial class InboxEndpoints : IEndpointModule
{
    private const string PageParameter = "page";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapAdminGroup();

        group.MapGet("/messages", ListAsync)
            .Produces<MessagePage>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status500InternalServerError)
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("listMessages")
            .WithSummary("The contact messages, newest first, 20 a page")
            .WithDescription(
                "A page past the last one is empty. 422 validation_failed when page is not a whole number from 1; "
                + "503 storage_unavailable when the database fails.")
            .AddOpenApiOperationTransformer((operation, _, _) =>
            {
                operation.Parameters ??= [];
                operation.Parameters.Add(new OpenApiParameter
                {
                    Name = PageParameter,
                    In = ParameterLocation.Query,
                    Schema = new OpenApiSchema { Type = JsonSchemaType.Integer, Format = "int32", Minimum = "1" },
                });
                return Task.CompletedTask;
            });

        group.MapGet("/messages/unread-count", CountUnreadAsync)
            .Produces<UnreadCount>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status500InternalServerError)
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("countUnreadMessages")
            .WithSummary("The number of unread messages");

        group.MapGet("/messages/{id:guid}", GetAsync)
            .Produces<MessageDetail>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status500InternalServerError)
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("getMessage")
            .WithSummary("One message")
            .WithDescription("Reading does not mark the message as read.");

        Change(group.MapPost("/messages/{id:guid}/read", MarkReadAsync))
            .WithName("markMessageRead")
            .WithSummary("Mark a message as read")
            .WithDescription("A message that was read keeps its first read time. Needs the X-Portfolio-Admin: 1 header and the admin Origin.");

        Change(group.MapPost("/messages/{id:guid}/unread", MarkUnreadAsync))
            .WithName("markMessageUnread")
            .WithSummary("Mark a message as unread")
            .WithDescription("Needs the X-Portfolio-Admin: 1 header and the admin Origin.");

        Change(group.MapDelete("/messages/{id:guid}", DeleteAsync))
            .WithName("deleteMessage")
            .WithSummary("Delete a message for good")
            .WithDescription("404 not_found for a message that is already gone. Needs the X-Portfolio-Admin: 1 header and the admin Origin.");
    }

    private static RouteHandlerBuilder Change(RouteHandlerBuilder builder) =>
        builder
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status500InternalServerError)
            .Produces(StatusCodes.Status503ServiceUnavailable);

    // The page is read as text: a value that is not a number must be a 422 of our own, not a 400 of the binder.
    private static Task<IResult> ListAsync(HttpContext http, [FromServices] ContactInboxService inbox)
    {
        var values = http.Request.Query[PageParameter];
        if (values.Count > 1 || !ContactInboxService.TryParsePage(values.Count == 0 ? null : values[0] ?? string.Empty, out var page))
        {
            IResult invalid = new AdminProblem(
                StatusCodes.Status422UnprocessableEntity,
                ErrorCodes.ValidationFailed,
                [new FieldError(PageParameter, "invalid_value")]);
            return Task.FromResult(invalid);
        }

        return StoredAsync(http, async () => TypedResults.Ok(await inbox.ListAsync(page, http.RequestAborted)));
    }

    private static Task<IResult> CountUnreadAsync(HttpContext http, [FromServices] ContactInboxService inbox) =>
        StoredAsync(http, async () => TypedResults.Ok(await inbox.CountUnreadAsync(http.RequestAborted)));

    private static Task<IResult> GetAsync(Guid id, HttpContext http, [FromServices] ContactInboxService inbox) =>
        StoredAsync(http, async () =>
            await inbox.FindAsync(id, http.RequestAborted) is { } message ? TypedResults.Ok(message) : NotFound());

    private static Task<IResult> MarkReadAsync(Guid id, HttpContext http, [FromServices] ContactInboxService inbox) =>
        StoredAsync(http, async () =>
            await inbox.MarkReadAsync(id, http.RequestAborted) ? TypedResults.NoContent() : NotFound());

    private static Task<IResult> MarkUnreadAsync(Guid id, HttpContext http, [FromServices] ContactInboxService inbox) =>
        StoredAsync(http, async () =>
            await inbox.MarkUnreadAsync(id, http.RequestAborted) ? TypedResults.NoContent() : NotFound());

    private static Task<IResult> DeleteAsync(
        Guid id,
        HttpContext http,
        [FromServices] ContactInboxService inbox,
        [FromServices] ILogger<InboxEndpoints> logger) =>
        StoredAsync(
            http,
            async () =>
            {
                var deleted = await inbox.DeleteAsync(id, http.RequestAborted);
                LogDeletion(logger, id, deleted ? "deleted" : "not_found");
                return deleted ? TypedResults.NoContent() : NotFound();
            },
            () => LogDeletion(logger, id, "failed"));

    private static IResult NotFound() => new AdminProblem(StatusCodes.Status404NotFound, ErrorCodes.NotFound);

    /// <summary>A failure of the database is a 503 the screen can retry (NFR10.3); the storage has logged it.</summary>
    private static async Task<IResult> StoredAsync(HttpContext http, Func<Task<IResult>> handle, Action? failed = null)
    {
        try
        {
            return await handle();
        }
        catch (ContactStorageException)
        {
            failed?.Invoke();
            RequestEvent.Set(http, ErrorCodes.StorageUnavailable);
            return new AdminProblem(StatusCodes.Status503ServiceUnavailable, ErrorCodes.StorageUnavailable);
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Contact message deletion: {MessageId} {Outcome}")]
    private static partial void LogDeletion(ILogger logger, Guid messageId, string outcome);
}
