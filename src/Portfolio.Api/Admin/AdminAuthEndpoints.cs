using System.Globalization;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Portfolio.Api.Endpoints;
using Portfolio.Api.Http;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Application.Errors;
using Portfolio.Domain.Admin;

namespace Portfolio.Api.Admin;

/// <summary>The body of the login request. The endpoint reads the body itself; this type documents it.</summary>
public sealed record LoginRequest(string Email, string Password);

/// <summary>The answer of a successful login: the next step. Only <c>session</c> exists until two factor login.</summary>
public sealed record LoginResponse(string Next);

/// <summary>What the admin shell needs to know about the session (BR3.5). The two factor values are fixed until U2.</summary>
public sealed record SessionResponse(
    string Email,
    bool TwoFactorEnabled,
    int RecoveryCodesRemaining,
    bool UsedRecoveryCodeThisSession,
    DateTimeOffset ExpiresAt);

/// <summary>
/// Password login, logout and the session of the one admin: <c>/api/admin/auth/*</c>. The group is
/// mapped only while <c>AdminAuth:Enabled</c> is true (BR3.7); otherwise every path under it is a plain 404.
/// </summary>
public sealed class AdminAuthEndpoints : IEndpointModule
{
    public const string Next = "session";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/admin")
            .RequireAuthorization(AdminSessionAuthenticationHandler.PolicyName)
            .AddEndpointFilter<AdminRequestFilter>()
            .WithTags("Admin");

        group.MapPost("/auth/login", LoginAsync)
            .AllowAnonymous()
            .Accepts<LoginRequest>("application/json")
            .Produces<LoginResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("adminLogin")
            .WithSummary("Log in with email and password")
            .WithDescription(
                "Checks the email and password. A wrong email and a wrong password get the same 401. "
                + "On success it sets the HttpOnly pf_session cookie and answers { next: \"session\" }. "
                + "Needs the X-Portfolio-Admin: 1 header and the admin Origin.");

        group.MapPost("/auth/logout", LogoutAsync)
            .AllowAnonymous()
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("adminLogout")
            .WithSummary("End the current session")
            .WithDescription(
                "Revokes the session of the cookie and clears the cookie. Answers 204 even when the "
                + "cookie is missing, unknown or already over.");

        group.MapGet("/auth/session", GetSession)
            .Produces<SessionResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("getAdminSession")
            .WithSummary("The current admin session")
            .WithDescription(
                "401 unauthenticated without a cookie; 401 session_expired (and the cookie is cleared) "
                + "when the cookie names no valid session.");
    }

    private static async Task<IResult> LoginAsync(
        HttpContext http,
        IAdminIdentity identity,
        IAdminSessions sessions,
        AdminAuthSettings settings)
    {
        var body = await ReadBodyAsync(http.Request, http.RequestAborted);
        if (body is null)
        {
            RequestEvent.Set(http, "body_too_large");
            return new AdminProblem(StatusCodes.Status413PayloadTooLarge, ErrorCodes.RequestTooLarge);
        }

        if (!TryParse(body, out var email, out var password))
        {
            RequestEvent.Set(http, "login_malformed");
            return new AdminProblem(StatusCodes.Status400BadRequest, ErrorCodes.BadRequest);
        }

        // All checks of the input come before any hashing (NFR1.9).
        var errors = Validate(email, password);
        if (errors.Count > 0)
        {
            RequestEvent.Set(http, "login_invalid_input");
            return new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed, errors);
        }

        var login = await identity.LoginAsync(email!, password!, http.RequestAborted);
        if (login is null)
        {
            RequestEvent.Set(http, "login_failed");
            return new AdminProblem(StatusCodes.Status401Unauthorized, ErrorCodes.InvalidCredentials);
        }

        var session = await sessions.CreateAsync(login.AccountId, http.RequestAborted);
        AdminCookie.Set(http, settings, session.Token, session.ExpiresAt);
        RequestEvent.Set(http, "login_succeeded");
        return TypedResults.Ok(new LoginResponse(Next));
    }

    private static async Task<IResult> LogoutAsync(HttpContext http, IAdminSessions sessions, AdminAuthSettings settings)
    {
        // Any cookie, even a broken one, ends in 204 with the cookie cleared (BR3.4).
        if (AdminCookie.TokenOf(http.Request) is { } token)
        {
            await sessions.RevokeAsync(token, http.RequestAborted);
        }

        AdminCookie.Clear(http, settings);
        RequestEvent.Set(http, "logout");
        return TypedResults.NoContent();
    }

    private static IResult GetSession(HttpContext http)
    {
        var user = http.User;
        var expires = DateTimeOffset.Parse(
            user.FindFirstValue(AdminSessionAuthenticationHandler.ExpiresAtClaim)!,
            CultureInfo.InvariantCulture,
            DateTimeStyles.RoundtripKind);

        return TypedResults.Ok(new SessionResponse(
            user.FindFirstValue(ClaimTypes.Email)!,
            TwoFactorEnabled: false,
            RecoveryCodesRemaining: 0,
            UsedRecoveryCodeThisSession: false,
            expires));
    }

    private static List<FieldError> Validate(string? email, string? password)
    {
        var errors = new List<FieldError>();

        var trimmed = email?.Trim();
        if (string.IsNullOrEmpty(trimmed))
        {
            errors.Add(new FieldError("email", "required"));
        }
        else if (trimmed.Length > AdminAccount.EmailMaxLength)
        {
            errors.Add(new FieldError("email", "too_long"));
        }
        else if (!EmailAddressRule.IsValid(trimmed))
        {
            errors.Add(new FieldError("email", "invalid_format"));
        }

        if (string.IsNullOrEmpty(password))
        {
            errors.Add(new FieldError("password", "required"));
        }
        else if (password.Length > EmailAddressRule.PasswordMaxLength)
        {
            errors.Add(new FieldError("password", "too_long"));
        }

        return errors;
    }

    /// <summary>
    /// The JSON object with the two fields. A field that is missing or not a string is null, which
    /// <see cref="Validate"/> reports; text that is not a JSON object is a 400.
    /// </summary>
    private static bool TryParse(byte[] body, out string? email, out string? password)
    {
        email = null;
        password = null;
        try
        {
            using var document = JsonDocument.Parse(body);
            if (document.RootElement.ValueKind != JsonValueKind.Object)
            {
                return false;
            }

            email = StringProperty(document.RootElement, "email");
            password = StringProperty(document.RootElement, "password");
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    private static string? StringProperty(JsonElement root, string name) =>
        root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

    /// <summary>Reads at most 4 KB; null when the body is longer.</summary>
    private static async Task<byte[]?> ReadBodyAsync(HttpRequest request, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        var chunk = new byte[1024];
        try
        {
            int read;
            while ((read = await request.Body.ReadAsync(chunk, cancellationToken)) > 0)
            {
                if (buffer.Length + read > AdminRequestFilter.MaxBodyBytes)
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
}
