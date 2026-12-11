using Portfolio.Domain.Contact;

namespace Portfolio.Application.Contact;

/// <summary>A message could not be stored; the cause is not part of the message, so nothing private can leak (BR6.2).</summary>
public sealed class ContactStorageException : Exception
{
    public ContactStorageException()
        : base("The contact message could not be stored.")
    {
    }

    public ContactStorageException(Exception inner)
        : base("The contact message could not be stored.", inner)
    {
    }
}

/// <summary>The storage of the contact messages; a port of the Application layer, implemented in Infrastructure.</summary>
public interface IContactMessageStore
{
    /// <summary>Stores one message in one write; on failure nothing is left behind (BR6.2).</summary>
    /// <exception cref="ContactStorageException">The write failed.</exception>
    Task AddAsync(ContactMessage message, CancellationToken cancellationToken);

    /// <summary>
    /// Permanently deletes at most <paramref name="batchSize"/> messages received before <paramref name="cutoff"/>,
    /// oldest first, and returns how many it deleted (BR9.1, NFR8.3).
    /// </summary>
    Task<int> DeleteReceivedBeforeAsync(DateTimeOffset cutoff, int batchSize, CancellationToken cancellationToken);
}
