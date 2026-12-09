namespace Portfolio.Application.Admin.Identity;

/// <summary>The account that passed a login; the password hash never leaves the identity service.</summary>
public sealed record AdminLogin(Guid AccountId, string Email);

/// <summary>Password login of the one admin account (BR2.1, BR2.2).</summary>
public interface IAdminIdentity
{
    /// <summary>
    /// The account when the email and password match; null for an unknown email and for a wrong
    /// password alike, after the same amount of hashing work.
    /// </summary>
    Task<AdminLogin?> LoginAsync(string email, string password, CancellationToken cancellationToken);
}

/// <summary>What the <c>seed-admin</c> command did (BR1.1, BR1.2, BR1.4).</summary>
public enum SeedAdminOutcome
{
    Created,
    PasswordChanged,

    /// <summary>An account with another email exists; nothing was written.</summary>
    OtherAccountExists,
}

/// <summary>Creates the admin account or changes its password.</summary>
public interface ISeedAdmin
{
    Task<SeedAdminOutcome> SeedAsync(string email, string password, CancellationToken cancellationToken);
}
