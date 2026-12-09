using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Admin.Identity;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Admin;

/// <summary>
/// Password login of the one account (BR2.1, BR2.2). An email that does not exist still costs one
/// hashing round at the configured number of rounds, so the time does not tell which emails exist.
/// </summary>
public sealed partial class AdminIdentityService(
    PortfolioDbContext db,
    PasswordHasher hasher,
    ILogger<AdminIdentityService> logger) : IAdminIdentity
{
    public async Task<AdminLogin?> LoginAsync(string email, string password, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(email);
        ArgumentNullException.ThrowIfNull(password);

        AdminAccount? account = null;
        if (AdminAccount.TryNormalizeEmail(email, out var normalized))
        {
            account = await db.AdminAccounts
                .AsNoTracking()
                .SingleOrDefaultAsync(item => item.Email == normalized, cancellationToken);
        }

        if (account is null)
        {
            hasher.SpendVerificationTime(password);
            return null;
        }

        switch (hasher.Verify(password, account.PasswordHash))
        {
            case PasswordCheck.Match:
                return new AdminLogin(account.Id, account.Email);
            case PasswordCheck.Malformed:
                // A system error: the stored hash is not one this code wrote. The hash is not logged.
                LogMalformedHash();
                return null;
            default:
                return null;
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "The stored admin password hash is not valid; every login is refused until seed-admin runs again")]
    private partial void LogMalformedHash();
}
