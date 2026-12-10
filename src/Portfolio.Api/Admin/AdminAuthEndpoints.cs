using System.Globalization;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Endpoints;
using Portfolio.Api.Http;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Application.Admin.TwoFactor;
using Portfolio.Application.Errors;
using Portfolio.Application.Network;
using Portfolio.Domain.Admin;

namespace Portfolio.Api.Admin;

/// <summary>
/// The body of the login request. The endpoint reads the body itself; this type documents it.
/// <c>TurnstileToken</c> is the token of the Cloudflare widget (at most 2048 characters, BR32.2).
/// </summary>
public sealed record LoginRequest(string Email, string Password, string TurnstileToken);

/// <summary>The answer of a successful password step: <c>verify</c> or <c>setup</c>. Never a session (BR19.1).</summary>
public sealed record LoginResponse(string Next);

/// <summary>The body of the second step: <c>kind</c> is <c>totp</c> or <c>recovery</c> (BR12.3).</summary>
public sealed record VerifyRequest(string Kind, string Code);

/// <summary>The body of the confirmation of a setup.</summary>
public sealed record SetupConfirmRequest(string Code);

/// <summary>The body of the completion of a setup: <c>acknowledged</c> must be true (BR14.3).</summary>
public sealed record SetupCompleteRequest(bool Acknowledged);

/// <summary>The key of a started setup, once: for typing and as an <c>otpauth</c> address for the QR code (BR14.1).</summary>
public sealed record SetupStartResponse(string Secret, string OtpauthUri, DateTimeOffset ExpiresAt);

/// <summary>The ten recovery codes, shown once in plain text (BR14.2).</summary>
public sealed record SetupConfirmResponse(IReadOnlyList<string> RecoveryCodes);

/// <summary>What the admin shell needs to know about the session (BR3.5, BR15.1).</summary>
public sealed record SessionResponse(
    string Email,
    bool TwoFactorEnabled,
    int RecoveryCodesRemaining,
    bool UsedRecoveryCodeThisSession,
    DateTimeOffset ExpiresAt);

/// <summary>
/// Password login, the second step, the setup of two factor, logout and the session of the one admin:
/// <c>/api/admin/auth/*</c>. The group is mapped only while <c>AdminAuth:Enabled</c> is true (BR3.7);
/// otherwise every path under it is a plain 404. The <c>2fa/*</c> endpoints are anonymous: they are
/// authenticated by the <c>pf_pending</c> ticket instead of a session, and they still pass the CSRF
/// filter of the group (BR19.1).
/// </summary>
public sealed class AdminAuthEndpoints : IEndpointModule
{
    /// <summary>The rate limit policy of the five login endpoints: 10 requests a minute per endpoint and address (NFR1.25).</summary>
    public const string RateLimitPolicyName = "admin-login";

    public const string NextVerify = "verify";
    public const string NextSetup = "setup";

    /// <summary>The longest code any step accepts; longer text is a 422 before any database work (BR12.3).</summary>
    public const int MaxCodeLength = 64;

    /// <summary>The longest Turnstile token the login accepts; longer text is a token that is not valid (BR32.2).</summary>
    public const int MaxTurnstileTokenLength = 2048;

    /// <summary>
    /// The body limit of the login: a 1024 character password escaped in JSON takes up to about 6 KB, and the
    /// token of 2048 characters and the email come on top; every other admin endpoint keeps 4 KB (NFR1.31).
    /// </summary>
    public const int LoginMaxBodyBytes = 16384;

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
            .Produces(StatusCodes.Status423Locked)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .RequireRateLimiting(RateLimitPolicyName)
            .WithMetadata(new AdminBodyLimit(LoginMaxBodyBytes))
            .WithName("adminLogin")
            .WithSummary("Log in with email and password (step 1)")
            .WithDescription(
                "Checks the Cloudflare Turnstile token (turnstileToken, at most 2048 characters) and then the email and password. "
                + "403 turnstile_failed when the token is missing, too long, not valid, or the check could not be made: "
                + "it is not counted as a failed attempt and does not clear the ticket. The check comes after the 400 and 422 "
                + "checks of the input and before the lock gate (423) and the password hashing. "
                + "A wrong email and a wrong password get the same 401. "
                + "On success it sets the HttpOnly pf_pending ticket cookie and answers { next: \"verify\" } "
                + "when two factor is on or { next: \"setup\" } when it is not; it never opens a session. "
                + "423 account_locked (with Retry-After seconds, the pf_pending cookie cleared) while the account is locked, "
                + "also for the attempt that locks it; 429 rate_limited above 10 requests a minute. "
                + "Needs the X-Portfolio-Admin: 1 header and the admin Origin.");

        group.MapPost("/auth/2fa/verify", VerifyAsync)
            .AllowAnonymous()
            .Accepts<VerifyRequest>("application/json")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status423Locked)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .RequireRateLimiting(RateLimitPolicyName)
            .WithName("adminTwoFactorVerify")
            .WithSummary("Second step: an app code or a recovery code")
            .WithDescription(
                "Needs the pf_pending ticket of a login. kind is totp or recovery. 204 opens the session "
                + "(pf_session) and ends the ticket. 401 invalid_code has one body for every wrong, used or "
                + "replayed code; 401 session_expired (the ticket cookie is cleared) means the ticket is "
                + "missing, over, spent or for another purpose.");

        group.MapPost("/auth/2fa/setup/start", SetupStartAsync)
            .AllowAnonymous()
            .Produces<SetupStartResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status423Locked)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .RequireRateLimiting(RateLimitPolicyName)
            .WithName("adminTwoFactorSetupStart")
            .WithSummary("Setup step 1: a new key")
            .WithDescription(
                "Needs a setup ticket. Makes a new key (replacing an unconfirmed one) and returns it for typing "
                + "and as an otpauth address. 401 session_expired when the ticket is not valid.");

        group.MapPost("/auth/2fa/setup/confirm", SetupConfirmAsync)
            .AllowAnonymous()
            .Accepts<SetupConfirmRequest>("application/json")
            .Produces<SetupConfirmResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status423Locked)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .RequireRateLimiting(RateLimitPolicyName)
            .WithName("adminTwoFactorSetupConfirm")
            .WithSummary("Setup step 2: prove the app holds the key")
            .WithDescription(
                "A right code returns the ten recovery codes, once, in plain text; two factor is not on yet. "
                + "401 invalid_code for a wrong code (the ticket stays); 422 validation_failed when the setup "
                + "was not started or is already confirmed.");

        group.MapPost("/auth/2fa/setup/complete", SetupCompleteAsync)
            .AllowAnonymous()
            .Accepts<SetupCompleteRequest>("application/json")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status400BadRequest)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status413PayloadTooLarge)
            .Produces(StatusCodes.Status422UnprocessableEntity)
            .Produces(StatusCodes.Status423Locked)
            .Produces(StatusCodes.Status429TooManyRequests)
            .Produces(StatusCodes.Status500InternalServerError)
            .RequireRateLimiting(RateLimitPolicyName)
            .WithName("adminTwoFactorSetupComplete")
            .WithSummary("Setup step 3: turn two factor on")
            .WithDescription(
                "Needs acknowledged: true after the confirm. Turns two factor on and opens the session in one "
                + "transaction (204 with pf_session). 422 validation_failed when not acknowledged or not confirmed; "
                + "401 session_expired when the ticket is over (the codes shown are then void).");

        group.MapPost("/auth/logout", LogoutAsync)
            .AllowAnonymous()
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("adminLogout")
            .WithSummary("End the current session or ticket")
            .WithDescription(
                "Revokes the session of the cookie, deletes the pending ticket and clears both cookies. "
                + "Answers 204 even when a cookie is missing, unknown or already over.");

        group.MapGet("/auth/session", GetSessionAsync)
            .Produces<SessionResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status500InternalServerError)
            .WithName("getAdminSession")
            .WithSummary("The current admin session")
            .WithDescription(
                "401 unauthenticated without a cookie; 401 session_expired (and the cookie is cleared) "
                + "when the cookie names no valid session. Reports twoFactorEnabled, recoveryCodesRemaining "
                + "and usedRecoveryCodeThisSession.");
    }

    private static async Task<IResult> LoginAsync(
        HttpContext http,
        IAdminIdentity identity,
        [FromServices] ITurnstileVerifier turnstileVerifier,
        [FromServices] TurnstileSettings turnstile,
        [FromServices] TrustedProxies trustedProxies,
        AdminAuthSettings settings,
        TimeProvider clock)
    {
        var body = await ReadBodyAsync(http, http.RequestAborted);
        if (body is null)
        {
            RequestEvent.Set(http, "body_too_large");
            return new AdminProblem(StatusCodes.Status413PayloadTooLarge, ErrorCodes.RequestTooLarge);
        }

        if (!TryParse(body, out var email, out var password, out var turnstileToken))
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

        // The bot check comes after the checks of the input and before the lock gate and the hashing (BR32.2). A
        // refusal is not a wrong answer: it counts nothing, writes no security event and keeps the ticket (BR32.3).
        if (turnstile.Enabled && !await TurnstilePassedAsync(http, turnstileVerifier, trustedProxies, turnstileToken))
        {
            RequestEvent.Set(http, "login_turnstile_failed");
            http.Response.Headers.CacheControl = "no-store";
            return new AdminProblem(StatusCodes.Status403Forbidden, ErrorCodes.TurnstileFailed);
        }

        AdminLogin? login;
        PendingTicket ticket;
        try
        {
            // LoginAsync reads the lock gate first and throws while the account is locked, before any hashing (BR21.1).
            login = await identity.LoginAsync(email!, password!, http.RequestAborted);
            if (login is null)
            {
                RequestEvent.Set(http, "login_failed");
                return new AdminProblem(StatusCodes.Status401Unauthorized, ErrorCodes.InvalidCredentials);
            }

            // The password step only gives a ticket; the session comes from the second step (BR11.1, BR19.1).
            ticket = await identity.BeginPendingAsync(login.AccountId, http.RequestAborted);
        }
        catch (AccountLockedException locked)
        {
            // This attempt locked the account, or a lockout committed while the password was checked (BR21.8).
            return Locked(http, settings, locked.LockedUntil, clock);
        }

        AdminPendingCookie.Set(http, settings, ticket.Token, ticket.ExpiresAt, clock.GetUtcNow());
        var next = ticket.Next == LoginNext.Verify ? NextVerify : NextSetup;
        RequestEvent.Set(http, $"login_{next}");
        return TypedResults.Ok(new LoginResponse(next));
    }

    /// <summary>
    /// True only when the token has the right shape (not empty, at most 2048 characters) and Cloudflare accepts it.
    /// A token of the wrong shape is refused without a call; the address is the trusted one the rate limit uses.
    /// </summary>
    private static async Task<bool> TurnstilePassedAsync(
        HttpContext http,
        ITurnstileVerifier verifier,
        TrustedProxies trustedProxies,
        string? token)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > MaxTurnstileTokenLength)
        {
            return false;
        }

        var address = ClientAddress.Resolve(
            http.Connection.RemoteIpAddress,
            http.Request.Headers[ClientAddress.CloudflareHeader].ToString(),
            trustedProxies);
        var result = await verifier.VerifyAsync(
            token,
            address == ClientAddress.Unknown ? null : address,
            http.RequestAborted);
        return result == TurnstileResult.Passed;
    }

    private static async Task<IResult> VerifyAsync(
        HttpContext http,
        IAdminIdentity identity,
        IAdminSessions sessions,
        AdminAuthSettings settings,
        TimeProvider clock)
    {
        var parsed = await ReadObjectAsync(http);
        if (parsed.Error is not null)
        {
            return parsed.Error;
        }

        using var document = parsed.Document!;
        var kind = StringProperty(document.RootElement, "kind");
        var code = StringProperty(document.RootElement, "code");
        var kindValue = kind switch
        {
            "totp" => (SecondFactorKind?)SecondFactorKind.Totp,
            "recovery" => SecondFactorKind.Recovery,
            _ => null,
        };
        if (kindValue is null || !IsAcceptableCode(code))
        {
            RequestEvent.Set(http, "verify_invalid_input");
            return new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed);
        }

        // Input checks come first, then the lock gate, then the ticket (BR21.1).
        if (await GateAsync(http, identity, settings, clock) is { } gated)
        {
            return gated;
        }

        if (TicketOf(http.Request) is not { } ticket)
        {
            return Expired(http, settings);
        }

        var outcome = await identity.VerifySecondFactorAsync(ticket, kindValue.Value, code!, http.RequestAborted);
        return await FinishAsync(http, outcome, settings, sessions, clock, kindValue == SecondFactorKind.Recovery ? "verify_recovery" : "verify_totp");
    }

    private static async Task<IResult> SetupStartAsync(HttpContext http, IAdminIdentity identity, AdminAuthSettings settings, TimeProvider clock)
    {
        if (await GateAsync(http, identity, settings, clock) is { } gated)
        {
            return gated;
        }

        if (TicketOf(http.Request) is not { } ticket)
        {
            return Expired(http, settings);
        }

        var started = await identity.StartSetupAsync(ticket, http.RequestAborted);
        if (started.Key is not { } key)
        {
            return started.LockedUntil is { } until ? Locked(http, settings, until, clock) : Expired(http, settings);
        }

        RequestEvent.Set(http, "setup_started");
        return TypedResults.Ok(new SetupStartResponse(key.Secret, key.OtpauthUri, key.ExpiresAt));
    }

    private static async Task<IResult> SetupConfirmAsync(HttpContext http, IAdminIdentity identity, AdminAuthSettings settings, TimeProvider clock)
    {
        var parsed = await ReadObjectAsync(http);
        if (parsed.Error is not null)
        {
            return parsed.Error;
        }

        using var document = parsed.Document!;
        var code = StringProperty(document.RootElement, "code");
        if (!IsAcceptableCode(code))
        {
            RequestEvent.Set(http, "setup_invalid_input");
            return new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed);
        }

        // Input checks come first, then the lock gate, then the ticket (BR21.1).
        if (await GateAsync(http, identity, settings, clock) is { } gated)
        {
            return gated;
        }

        if (TicketOf(http.Request) is not { } ticket)
        {
            return Expired(http, settings);
        }

        var confirmed = await identity.ConfirmSetupAsync(ticket, code!, http.RequestAborted);
        switch (confirmed.Failure)
        {
            case TwoFactorFailure.None:
                RequestEvent.Set(http, "setup_confirmed");
                return TypedResults.Ok(new SetupConfirmResponse(confirmed.RecoveryCodes!));
            case TwoFactorFailure.InvalidCode:
                return InvalidCode(http, "setup_invalid_code");
            case TwoFactorFailure.SessionExpired:
                return Expired(http, settings);
            case TwoFactorFailure.AccountLocked:
                return Locked(http, settings, confirmed.LockedUntil!.Value, clock);
            default:
                RequestEvent.Set(http, "setup_not_allowed");
                return new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed);
        }
    }

    private static async Task<IResult> SetupCompleteAsync(
        HttpContext http,
        IAdminIdentity identity,
        IAdminSessions sessions,
        AdminAuthSettings settings,
        TimeProvider clock)
    {
        var parsed = await ReadObjectAsync(http);
        if (parsed.Error is not null)
        {
            return parsed.Error;
        }

        using var document = parsed.Document!;
        var acknowledged = document.RootElement.TryGetProperty("acknowledged", out var value) && value.ValueKind == JsonValueKind.True;
        if (!acknowledged)
        {
            RequestEvent.Set(http, "setup_not_acknowledged");
            return new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed);
        }

        // Input checks come first, then the lock gate, then the ticket (BR21.1).
        if (await GateAsync(http, identity, settings, clock) is { } gated)
        {
            return gated;
        }

        if (TicketOf(http.Request) is not { } ticket)
        {
            return Expired(http, settings);
        }

        var outcome = await identity.CompleteSetupAsync(ticket, http.RequestAborted);
        return await FinishAsync(http, outcome, settings, sessions, clock, "setup_completed");
    }

    private static async Task<IResult> LogoutAsync(
        HttpContext http,
        IAdminIdentity identity,
        IAdminSessions sessions,
        AdminAuthSettings settings)
    {
        // Any cookie, even a broken one, ends in 204 with both cookies cleared (BR3.4, BR11.5).
        if (AdminCookie.TokenOf(http.Request) is { } token)
        {
            await sessions.RevokeAsync(token, http.RequestAborted);
        }

        if (AdminPendingCookie.TokenOf(http.Request) is { } pending)
        {
            await identity.CancelPendingAsync(pending, http.RequestAborted);
        }

        AdminCookie.Clear(http, settings);
        AdminPendingCookie.Clear(http, settings);
        RequestEvent.Set(http, "logout");
        return TypedResults.NoContent();
    }

    private static async Task<IResult> GetSessionAsync(HttpContext http, IAdminIdentity identity)
    {
        var user = http.User;
        var expires = DateTimeOffset.Parse(
            user.FindFirstValue(AdminSessionAuthenticationHandler.ExpiresAtClaim)!,
            CultureInfo.InvariantCulture,
            DateTimeStyles.RoundtripKind);
        var accountId = Guid.Parse(user.FindFirstValue(AdminSessionAuthenticationHandler.AccountIdClaim)!);
        var status = await identity.GetSecurityStatusAsync(accountId, http.RequestAborted);

        return TypedResults.Ok(new SessionResponse(
            user.FindFirstValue(ClaimTypes.Email)!,
            status.TwoFactorEnabled,
            status.RecoveryCodesRemaining,
            user.FindFirstValue(AdminSessionAuthenticationHandler.UsedRecoveryCodeClaim) == "true",
            expires));
    }

    /// <summary>
    /// One mapping of the outcome of a step that can end in a session. Every reason a code is not
    /// accepted has the same answer, and every reason a ticket is not usable has the same answer (NFR1.17).
    /// The purge of finished sessions runs after the commit and never fails the request (NFR8.9).
    /// </summary>
    private static async Task<IResult> FinishAsync(
        HttpContext http,
        SessionOutcome outcome,
        AdminAuthSettings settings,
        IAdminSessions sessions,
        TimeProvider clock,
        string successEvent)
    {
        switch (outcome.Failure)
        {
            case TwoFactorFailure.None:
                AdminCookie.Set(http, settings, outcome.Session!.Token, outcome.Session.ExpiresAt);
                AdminPendingCookie.Clear(http, settings);
                RequestEvent.Set(http, successEvent);
                await sessions.PurgeExpiredAsync(http.RequestAborted);
                return TypedResults.NoContent();
            case TwoFactorFailure.InvalidCode:
                return InvalidCode(http, "verify_invalid_code");
            case TwoFactorFailure.SessionExpired:
                return Expired(http, settings);
            case TwoFactorFailure.AccountLocked:
                return Locked(http, settings, outcome.LockedUntil!.Value, clock);
            default:
                RequestEvent.Set(http, "setup_not_allowed");
                return new AdminProblem(StatusCodes.Status422UnprocessableEntity, ErrorCodes.ValidationFailed);
        }
    }

    /// <summary>The lock gate at the start of a handler: the 423 answer when the account is locked, else null (BR21.1).</summary>
    private static async Task<IResult?> GateAsync(HttpContext http, IAdminIdentity identity, AdminAuthSettings settings, TimeProvider clock) =>
        await identity.GetLockedUntilAsync(http.RequestAborted) is { } lockedUntil
            ? Locked(http, settings, lockedUntil, clock)
            : null;

    /// <summary>
    /// 423 account_locked: <c>Retry-After</c> is the seconds to the end of the lockout, rounded up and at least 1; the
    /// answer is not cached and the ticket cookie is cleared. The body has no email, count or reason (NFR1.23).
    /// </summary>
    private static AdminProblem Locked(HttpContext http, AdminAuthSettings settings, DateTimeOffset lockedUntil, TimeProvider clock)
    {
        var seconds = Math.Max(1, (int)Math.Ceiling((lockedUntil - clock.GetUtcNow()).TotalSeconds));
        http.Response.Headers.RetryAfter = seconds.ToString(CultureInfo.InvariantCulture);
        http.Response.Headers.CacheControl = "no-store";
        AdminPendingCookie.Clear(http, settings);
        RequestEvent.Set(http, ErrorCodes.AccountLocked);
        return new AdminProblem(StatusCodes.Status423Locked, ErrorCodes.AccountLocked);
    }

    private static AdminProblem InvalidCode(HttpContext http, string eventCode)
    {
        RequestEvent.Set(http, eventCode);
        return new AdminProblem(StatusCodes.Status401Unauthorized, ErrorCodes.InvalidCode);
    }

    private static AdminProblem Expired(HttpContext http, AdminAuthSettings settings)
    {
        AdminPendingCookie.Clear(http, settings);
        RequestEvent.Set(http, ErrorCodes.SessionExpired);
        return new AdminProblem(StatusCodes.Status401Unauthorized, ErrorCodes.SessionExpired);
    }

    /// <summary>The ticket cookie when it has the shape of a ticket; anything else cannot be one.</summary>
    private static string? TicketOf(HttpRequest request) =>
        AdminPendingCookie.TokenOf(request) is { } token && PendingTicketCodec.IsWellFormed(token) ? token : null;

    private static bool IsAcceptableCode(string? code) => !string.IsNullOrWhiteSpace(code) && code.Length <= MaxCodeLength;

    private sealed record ParsedBody(JsonDocument? Document, IResult? Error);

    /// <summary>Reads the 4 KB body as a JSON object; a 413 or a 400 is already an answer.</summary>
    private static async Task<ParsedBody> ReadObjectAsync(HttpContext http)
    {
        var body = await ReadBodyAsync(http, http.RequestAborted);
        if (body is null)
        {
            RequestEvent.Set(http, "body_too_large");
            return new ParsedBody(null, new AdminProblem(StatusCodes.Status413PayloadTooLarge, ErrorCodes.RequestTooLarge));
        }

        try
        {
            var document = JsonDocument.Parse(body);
            if (document.RootElement.ValueKind == JsonValueKind.Object)
            {
                return new ParsedBody(document, null);
            }

            document.Dispose();
        }
        catch (JsonException)
        {
            // Falls through to the 400 below.
        }

        RequestEvent.Set(http, "body_malformed");
        return new ParsedBody(null, new AdminProblem(StatusCodes.Status400BadRequest, ErrorCodes.BadRequest));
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
    private static bool TryParse(byte[] body, out string? email, out string? password, out string? turnstileToken)
    {
        email = null;
        password = null;
        turnstileToken = null;
        try
        {
            using var document = JsonDocument.Parse(body);
            if (document.RootElement.ValueKind != JsonValueKind.Object)
            {
                return false;
            }

            email = StringProperty(document.RootElement, "email");
            password = StringProperty(document.RootElement, "password");
            turnstileToken = StringProperty(document.RootElement, "turnstileToken");
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    private static string? StringProperty(JsonElement root, string name) =>
        root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

    /// <summary>Reads at most the body limit of the endpoint (4 KB, 16 KB for the login); null when the body is longer.</summary>
    private static async Task<byte[]?> ReadBodyAsync(HttpContext http, CancellationToken cancellationToken)
    {
        var request = http.Request;
        var maxBodyBytes = AdminRequestFilter.MaxBodyBytesOf(http);
        using var buffer = new MemoryStream();
        var chunk = new byte[1024];
        try
        {
            int read;
            while ((read = await request.Body.ReadAsync(chunk, cancellationToken)) > 0)
            {
                if (buffer.Length + read > maxBodyBytes)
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
