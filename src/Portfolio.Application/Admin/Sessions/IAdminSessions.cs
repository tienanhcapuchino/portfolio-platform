namespace Portfolio.Application.Admin.Sessions;

/// <summary>A session just created: the token goes into the cookie once and is never stored.</summary>
public sealed record IssuedSession(string Token, DateTimeOffset ExpiresAt);

/// <summary>A valid session as the API needs it to answer a request.</summary>
public sealed record AdminSessionInfo(Guid SessionId, Guid AccountId, string Email, DateTimeOffset ExpiresAt);

/// <summary>The sessions of the admin (BR3.1 to BR3.6).</summary>
public interface IAdminSessions
{
    /// <summary>
    /// Stores a new session with a new token, then removes up to 100 finished sessions in a separate
    /// statement whose failure never fails the login (BR3.6).
    /// </summary>
    Task<IssuedSession> CreateAsync(Guid accountId, CancellationToken cancellationToken);

    /// <summary>
    /// The session of a token, or null when there is none, it is revoked, over or idle too long. A valid
    /// one has its last seen time moved, but only when more than a minute has passed (BR3.2).
    /// </summary>
    Task<AdminSessionInfo?> ValidateAsync(string token, CancellationToken cancellationToken);

    /// <summary>Revokes the session of the token, if there is an active one (BR3.4).</summary>
    Task RevokeAsync(string token, CancellationToken cancellationToken);

    /// <summary>Revokes every active session of the account and returns how many (BR1.3).</summary>
    Task<int> RevokeAllAsync(Guid accountId, CancellationToken cancellationToken);
}
