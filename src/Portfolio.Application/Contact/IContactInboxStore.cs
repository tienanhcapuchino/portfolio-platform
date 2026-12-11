namespace Portfolio.Application.Contact;

/// <summary>
/// What the list reads of one message (BR2.4). The whole body is read, for the rows of the page only, so that
/// the excerpt can be cut from it. There is no hash or salt of the address in any read of the inbox (NFR1.4).
/// </summary>
public sealed record InboxRow(Guid Id, string Name, string Body, DateTimeOffset ReceivedAt, bool Read);

/// <summary>What the owner reads of one message.</summary>
public sealed record MessageDetail(Guid Id, string Name, string Email, string Body, DateTimeOffset ReceivedAt, bool Read);

/// <summary>
/// The owner's side of the contact messages; a port of the Application layer, implemented in Infrastructure.
/// Every method throws <see cref="ContactStorageException"/> when the database fails.
/// </summary>
public interface IContactInboxStore
{
    /// <summary>The number of messages kept.</summary>
    Task<int> CountAsync(CancellationToken cancellationToken);

    Task<int> CountUnreadAsync(CancellationToken cancellationToken);

    /// <summary>Newest first; messages received at the same time by id, highest first (BR2.1).</summary>
    Task<IReadOnlyList<InboxRow>> ListAsync(int skip, int take, CancellationToken cancellationToken);

    /// <summary>The message, or null when there is none. Reading does not change it (BR3.1).</summary>
    Task<MessageDetail?> FindAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>
    /// Sets the read time of an unread message and keeps the one a read message has; false when there is no
    /// such message (BR3.2).
    /// </summary>
    Task<bool> MarkReadAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Clears the read time; false when there is no such message (BR3.2).</summary>
    Task<bool> MarkUnreadAsync(Guid id, CancellationToken cancellationToken);

    /// <summary>Removes the message for good; false when there is no such message (BR4.2).</summary>
    Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken);
}
