using System.Globalization;
using System.Text.Json;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Http;
using Portfolio.Application.Contact;
using Portfolio.Application.Errors;
using Portfolio.Application.Network;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The body of the contact request. The endpoint reads the body itself (to count its size before it is parsed);
/// this type documents it. <c>Website</c> is the honeypot: a person leaves it empty (BR3.1).
/// </summary>
public sealed record ContactRequest(string Name, string Email, string Body, string TurnstileToken, string? Website);

/// <summary>
/// The public contact form: <c>POST /api/public/contact</c>. Its own rate counter is used instead of the ASP.NET
/// Core middleware, so that the checks that must come before the count really do (BR2.4): the flag, the body
/// size, the JSON and the trusted address. After them the steps of <see cref="ContactSubmissionService"/> run in
/// their fixed order. The route is always mapped; while <c>Contact:Enabled</c> is false it is a plain 404 (BR1.1).
/// No name, email, text or address is logged: only a fixed <c>outcome</c> word is added to the request line (BR7.1).
/// </summary>
public sealed class ContactEndpoints : IEndpointModule
{
    public const string Path = "/api/public/contact";

    /// <summary>
    /// The body limit (BR1.2): 5000 characters of Vietnamese text escaped in JSON, the token of 2048 characters
    /// and the other fields all fit below it.
    /// </summary>
    public const int MaxBodyBytes = 32 * 1024;

    public void Map(IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost(Path, SubmitAsync)
            .WithTags("Contact")
            .Accepts<ContactRequest>("application/json")
            .Produces(StatusCodes.Status202Accepted)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status404NotFound)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .Produces(StatusCodes.Status503ServiceUnavailable)
            .WithName("submitContact")
            .WithSummary("Send a message through the contact form")
            .WithDescription(
                "Checks in a fixed order, the first refusal ends the request: 404 not_found when the form is switched off; "
                + "413 request_too_large above 32 KB; 400 bad_request when the body is not a JSON object; "
                + "400 untrusted_client when there is no trusted client address; "
                + "429 rate_limited above 3 requests an hour for an address (Retry-After in seconds), counted from here on "
                + "whatever happens next; 202 without a body when the website field has a value (nothing is kept); "
                + "422 validation_failed with a field and a code for every wrong field; "
                + "403 turnstile_failed when the bot check refuses the token; "
                + "503 verification_unavailable when the bot check could not be made; "
                + "503 storage_unavailable when the message could not be saved. 202 without a body when it was saved.");
    }

    private static async Task<IResult> SubmitAsync(
        HttpContext http,
        [FromServices] ContactSettings settings,
        [FromServices] TrustedProxies trustedProxies)
    {
        http.Response.Headers.CacheControl = "no-store";

        // Step 1: the flag, before everything else (BR1.1). Nothing is counted.
        if (!settings.Enabled)
        {
            return Refuse(http, "rejected_early", StatusCodes.Status404NotFound, ErrorCodes.NotFound);
        }

        // Step 2: the size of the body, before it is read (BR1.2).
        if (http.Request.ContentLength > MaxBodyBytes)
        {
            return Refuse(http, "rejected_early", StatusCodes.Status413PayloadTooLarge, ErrorCodes.RequestTooLarge);
        }

        var body = await ReadBodyAsync(http, http.RequestAborted);
        if (body is null)
        {
            return Refuse(http, "rejected_early", StatusCodes.Status413PayloadTooLarge, ErrorCodes.RequestTooLarge);
        }

        // Step 3: JSON; its text is never part of an error or a log line (BR1.3, BR7.1).
        if (!TryParse(body, out var submission))
        {
            return Refuse(http, "rejected_early", StatusCodes.Status400BadRequest, ErrorCodes.BadRequest);
        }

        // Step 4: the trusted address (BR2.1).
        var client = ContactClientResolver.Resolve(
            http.Connection.RemoteIpAddress,
            http.Request.Headers[ClientAddress.CloudflareHeader].ToString(),
            trustedProxies);
        if (client is null)
        {
            return Refuse(http, "untrusted_client", StatusCodes.Status400BadRequest, ErrorCodes.UntrustedClient);
        }

        // The service is made only now: a refused request does not touch the database context.
        var service = http.RequestServices.GetRequiredService<ContactSubmissionService>();
        var result = await service.SubmitAsync(submission!, client, http.RequestAborted);
        RequestEvent.Set(http, result.Outcome);

        return result.Kind switch
        {
            ContactResultKind.Stored or ContactResultKind.Honeypot => Results.StatusCode(StatusCodes.Status202Accepted),
            ContactResultKind.RateLimited => new ContactProblem(
                StatusCodes.Status429TooManyRequests,
                ErrorCodes.RateLimited,
                retryAfterSeconds: result.RetryAfterSeconds),
            ContactResultKind.ValidationFailed => new ContactProblem(
                StatusCodes.Status422UnprocessableEntity,
                ErrorCodes.ValidationFailed,
                result.Errors),
            ContactResultKind.TurnstileRejected => new ContactProblem(StatusCodes.Status403Forbidden, ErrorCodes.TurnstileFailed),
            ContactResultKind.TurnstileUnavailable or ContactResultKind.TurnstileCapacity => new ContactProblem(
                StatusCodes.Status503ServiceUnavailable,
                ErrorCodes.VerificationUnavailable),
            _ => new ContactProblem(StatusCodes.Status503ServiceUnavailable, ErrorCodes.StorageUnavailable),
        };
    }

    private static ContactProblem Refuse(HttpContext http, string outcome, int status, string code)
    {
        RequestEvent.Set(http, outcome);
        return new ContactProblem(status, code);
    }

    /// <summary>
    /// The JSON object with the fields. A field that is missing or not a string is null, which the validator
    /// reports as a 422 (BR1.3); text that is not a JSON object is a 400. A value of another JSON type in the
    /// honeypot still counts as a value.
    /// </summary>
    private static bool TryParse(byte[] body, out ContactSubmission? submission)
    {
        submission = null;
        try
        {
            using var document = JsonDocument.Parse(body);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
            {
                return false;
            }

            submission = new ContactSubmission(
                StringProperty(root, "name"),
                StringProperty(root, "email"),
                StringProperty(root, "body"),
                StringProperty(root, "turnstileToken"),
                HoneypotValue(root));
            return true;
        }
        catch (Exception exception) when (exception is JsonException or InvalidOperationException)
        {
            // An unreadable value (for example a lone surrogate escape) is the same as bad JSON.
            return false;
        }
    }

    private static string? StringProperty(JsonElement root, string name) =>
        root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

    private static string? HoneypotValue(JsonElement root)
    {
        if (!root.TryGetProperty("website", out var value))
        {
            return null;
        }

        return value.ValueKind switch
        {
            JsonValueKind.String => value.GetString(),
            JsonValueKind.Null or JsonValueKind.Undefined => null,
            _ => value.ValueKind.ToString(),
        };
    }

    /// <summary>Reads at most 32 KB; null when the body is longer, whether or not it said how long it was.</summary>
    private static async Task<byte[]?> ReadBodyAsync(HttpContext http, CancellationToken cancellationToken)
    {
        if (http.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } limit)
        {
            limit.MaxRequestBodySize = MaxBodyBytes;
        }

        using var buffer = new MemoryStream();
        var chunk = new byte[4096];
        try
        {
            int read;
            while ((read = await http.Request.Body.ReadAsync(chunk, cancellationToken)) > 0)
            {
                if (buffer.Length + read > MaxBodyBytes)
                {
                    return null;
                }

                buffer.Write(chunk, 0, read);
            }
        }
        catch (BadHttpRequestException exception) when (exception.StatusCode == StatusCodes.Status413PayloadTooLarge)
        {
            return null;
        }

        return buffer.ToArray();
    }

    private sealed class ContactProblem(
        int status,
        string code,
        IReadOnlyList<FieldError>? errors = null,
        int retryAfterSeconds = 0) : IResult
    {
        public Task ExecuteAsync(HttpContext httpContext)
        {
            if (retryAfterSeconds > 0)
            {
                httpContext.Response.Headers.RetryAfter = retryAfterSeconds.ToString(CultureInfo.InvariantCulture);
            }

            return ProblemWriter.WriteAsync(httpContext, status, code, errors);
        }
    }
}
