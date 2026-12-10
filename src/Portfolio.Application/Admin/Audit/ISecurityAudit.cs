namespace Portfolio.Application.Admin.Audit;

/// <summary>
/// The security trail (BR24): a row in <c>security_events</c> written in the transaction of the caller,
/// and a structured log line written after that transaction commits, so the log never names an event
/// the table does not have. Neither carries an email, an address, a count or any secret (NFR1.27).
/// </summary>
public interface ISecurityAudit
{
    /// <summary>Adds the event to the transaction that is open on the context of the caller and saves it there.</summary>
    /// <param name="type">One of the <c>SecurityEventTypes</c> values.</param>
    Task RecordAsync(string type, Guid accountId, CancellationToken cancellationToken);

    /// <summary>Writes the log line of an event whose transaction has committed (NFR2.8, NFR2.10).</summary>
    void Committed(string type, Guid accountId);
}
