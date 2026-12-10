using System.Globalization;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using Portfolio.Api.Http;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Application.Errors;

namespace Portfolio.Api.Admin;

/// <summary>
/// Authenticates an admin request by the <c>pf_session</c> cookie (BR3.2, BR3.3). The scheme is not
/// the default one: only the <c>AdminOnly</c> policy names it, so a public request that carries the
/// cookie (its path is <c>/api/</c>) never reaches this handler and never costs a query.
/// </summary>
public sealed class AdminSessionAuthenticationHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "AdminSession";

    public const string PolicyName = "AdminOnly";

    public const string AccountIdClaim = "account_id";

    public const string ExpiresAtClaim = "session_expires_at";

    public const string UsedRecoveryCodeClaim = "used_recovery_code";

    private const string SessionExpired = ErrorCodes.SessionExpired;

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var token = AdminCookie.TokenOf(Request);
        if (token is null)
        {
            return AuthenticateResult.NoResult();
        }

        var sessions = Context.RequestServices.GetRequiredService<IAdminSessions>();
        var session = await sessions.ValidateAsync(token, Context.RequestAborted);
        if (session is null)
        {
            // A cookie that names no valid session: unknown token, revoked, over or idle too long.
            return AuthenticateResult.Fail(SessionExpired);
        }

        var identity = new ClaimsIdentity(
            [
                new Claim(AccountIdClaim, session.AccountId.ToString()),
                new Claim(ClaimTypes.Email, session.Email),
                new Claim(ExpiresAtClaim, session.ExpiresAt.ToString("O", CultureInfo.InvariantCulture)),
                new Claim(UsedRecoveryCodeClaim, session.UsedRecoveryCode ? "true" : "false"),
            ],
            SchemeName);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName));
    }

    /// <summary>
    /// The framework would answer 401 with no body, and the error handler would call it
    /// <c>unauthenticated</c> whatever the reason; the handler answers with the right code instead.
    /// </summary>
    protected override async Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        var result = await AuthenticateAsync();
        var expired = result.Failure is not null;
        var code = expired ? SessionExpired : ErrorCodes.Unauthenticated;

        if (expired)
        {
            AdminCookie.Clear(Context, Context.RequestServices.GetRequiredService<AdminAuthSettings>());
        }

        RequestEvent.Set(Context, code);
        await ProblemWriter.WriteAsync(Context, StatusCodes.Status401Unauthorized, code);
    }
}
