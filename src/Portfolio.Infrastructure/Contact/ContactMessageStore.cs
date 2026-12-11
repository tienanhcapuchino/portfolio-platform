using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Contact;
using Portfolio.Domain.Contact;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Contact;

/// <summary>
/// Writes and deletes contact messages through EF Core (BR6.1, BR6.2, BR9.1). A message is one insert, so a
/// failed write leaves no half message. Only the type of a failure is logged: the text of a database error
/// can name the host or quote the data.
/// </summary>
public sealed partial class ContactMessageStore(PortfolioDbContext context, ILogger<ContactMessageStore> logger) : IContactMessageStore
{
    public async Task AddAsync(ContactMessage message, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(message);

        try
        {
            context.ContactMessages.Add(message);
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The context must not try the same insert again when it is used later.
            context.Entry(message).State = EntityState.Detached;
            LogStoreFailed(exception.GetType().Name);
            throw new ContactStorageException(exception);
        }
    }

    public async Task<int> DeleteReceivedBeforeAsync(DateTimeOffset cutoff, int batchSize, CancellationToken cancellationToken)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(batchSize, 1);

        return await context.ContactMessages
            .Where(message => message.ReceivedAt < cutoff)
            .OrderBy(message => message.ReceivedAt)
            .Take(batchSize)
            .ExecuteDeleteAsync(cancellationToken);
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "A contact message could not be stored: {ErrorType}")]
    private partial void LogStoreFailed(string errorType);
}
