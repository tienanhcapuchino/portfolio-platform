using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Npgsql;
using Portfolio.Application.Contact;
using Portfolio.Domain.Contact;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Contact;

/// <summary>
/// The reads and changes of the owner's inbox through EF Core (BR2 to BR4). Of a failure only the type and the
/// SQLSTATE are logged: the text of a database error can name the host or quote the data (NFR1.8).
/// </summary>
public sealed partial class ContactInboxStore(
    PortfolioDbContext context,
    TimeProvider clock,
    ILogger<ContactInboxStore> logger) : IContactInboxStore
{
    public Task<int> CountAsync(CancellationToken cancellationToken) =>
        RunAsync(() => context.ContactMessages.CountAsync(cancellationToken));

    public Task<int> CountUnreadAsync(CancellationToken cancellationToken) =>
        RunAsync(() => context.ContactMessages.CountAsync(message => message.ReadAt == null, cancellationToken));

    public Task<IReadOnlyList<InboxRow>> ListAsync(int skip, int take, CancellationToken cancellationToken)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(skip);
        ArgumentOutOfRangeException.ThrowIfLessThan(take, 1);

        return RunAsync<IReadOnlyList<InboxRow>>(async () =>
        {
            // The rows of the page are chosen by their ids first, so that the body of a skipped row is never
            // carried through a sort or read (NFR5.2).
            var page = Ordered(context.ContactMessages).Skip(skip).Take(take).Select(message => message.Id);
            return await Ordered(context.ContactMessages.Where(message => page.Contains(message.Id)))
                .Select(message => new InboxRow(
                    message.Id,
                    message.Name,
                    message.Body,
                    message.ReceivedAt,
                    message.ReadAt != null))
                .ToListAsync(cancellationToken);
        });
    }

    public Task<MessageDetail?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        RunAsync(() => context.ContactMessages
            .Where(message => message.Id == id)
            .Select(message => new MessageDetail(
                message.Id,
                message.Name,
                message.Email,
                message.Body,
                message.ReceivedAt,
                message.ReadAt != null))
            .SingleOrDefaultAsync(cancellationToken));

    // A bulk update does not pass the auditing interceptor, so updated_at is set here.
    public Task<bool> MarkReadAsync(Guid id, CancellationToken cancellationToken) =>
        RunAsync(async () =>
        {
            var now = clock.GetUtcNow();
            var changed = await context.ContactMessages
                .Where(message => message.Id == id && message.ReadAt == null)
                .ExecuteUpdateAsync(
                    setters => setters
                        .SetProperty(message => message.ReadAt, now)
                        .SetProperty(message => message.UpdatedAt, now),
                    cancellationToken);
            return changed > 0 || await ExistsAsync(id, cancellationToken);
        });

    public Task<bool> MarkUnreadAsync(Guid id, CancellationToken cancellationToken) =>
        RunAsync(async () =>
        {
            var now = clock.GetUtcNow();
            var changed = await context.ContactMessages
                .Where(message => message.Id == id && message.ReadAt != null)
                .ExecuteUpdateAsync(
                    setters => setters
                        .SetProperty(message => message.ReadAt, (DateTimeOffset?)null)
                        .SetProperty(message => message.UpdatedAt, now),
                    cancellationToken);
            return changed > 0 || await ExistsAsync(id, cancellationToken);
        });

    public Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken) =>
        RunAsync(async () => await context.ContactMessages
            .Where(message => message.Id == id)
            .ExecuteDeleteAsync(cancellationToken) > 0);

    private static IOrderedQueryable<ContactMessage> Ordered(IQueryable<ContactMessage> messages) =>
        messages.OrderByDescending(message => message.ReceivedAt).ThenByDescending(message => message.Id);

    private Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken) =>
        context.ContactMessages.AnyAsync(message => message.Id == id, cancellationToken);

    private async Task<T> RunAsync<T>(Func<Task<T>> operation)
    {
        try
        {
            return await operation();
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            LogInboxFailed(exception.GetType().Name, SqlStateOf(exception));
            throw new ContactStorageException(exception);
        }
    }

    private static string SqlStateOf(Exception exception)
    {
        for (Exception? current = exception; current is not null; current = current.InnerException)
        {
            if (current is PostgresException { SqlState: { Length: > 0 } state })
            {
                return state;
            }
        }

        return "-";
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The contact inbox could not use the database: {ErrorType} {SqlState}")]
    private partial void LogInboxFailed(string errorType, string sqlState);
}
