using Microsoft.Extensions.Logging;
using Portfolio.Application.Admin.Audit;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Admin;

/// <summary>
/// Writes the security trail (BR24): the row goes into the transaction of the caller; the log line is
/// written only after that transaction has committed. The row and the line hold the type, the account id
/// and the time, never an email, an address, a counter or a secret (NFR1.27, NFR2.8).
/// </summary>
public sealed partial class SecurityAudit(PortfolioDbContext db, TimeProvider clock, ILogger logger) : ISecurityAudit
{
    public async Task RecordAsync(string type, Guid accountId, CancellationToken cancellationToken)
    {
        db.SecurityEvents.Add(SecurityEvent.Create(type, clock.GetUtcNow(), accountId));
        await db.SaveChangesAsync(cancellationToken);
    }

    public void Committed(string type, Guid accountId) => LogEvent(type, accountId);

    [LoggerMessage(Level = LogLevel.Information, Message = "Admin security event {AdminAuthEvent} for account {AccountId}")]
    private partial void LogEvent(string adminAuthEvent, Guid accountId);
}
