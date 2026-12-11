using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Domain.Contact;

namespace Portfolio.Infrastructure.Contact;

/// <summary>
/// The table of the contact messages (BR6.1). There is no column for the address of the sender, only its salted
/// hash and the salt. The index on <c>received_at</c> serves the daily purge, which deletes the oldest messages
/// in batches (BR9.1).
/// </summary>
internal static class ContactModelConfiguration
{
    public static ModelBuilder ApplyContactModel(this ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ContactMessage>(Configure);
        return modelBuilder;
    }

    private static void Configure(EntityTypeBuilder<ContactMessage> message)
    {
        message.ToTable("contact_messages");
        message.Property(item => item.Name).HasMaxLength(ContactMessage.NameMaxLength);
        message.Property(item => item.Email).HasMaxLength(ContactMessage.EmailMaxLength);
        message.Property(item => item.Body).HasMaxLength(ContactMessage.BodyMaxLength);
        message.Property(item => item.IpHash).HasMaxLength(ContactMessage.IpHashLength);
        message.Property(item => item.IpSalt);
        message.Property(item => item.ReceivedAt);
        message.Property(item => item.ReadAt);
        message.HasIndex(item => item.ReceivedAt);
        // The count behind the unread badge (NFR5.2). The name is needed: an unnamed second declaration on the
        // same column would turn the full index above into a partial one.
        message.HasIndex(item => item.ReceivedAt, UnreadIndexName)
            .HasDatabaseName(UnreadIndexName)
            .HasFilter("read_at IS NULL");
    }

    private const string UnreadIndexName = "ix_contact_messages_unread";
}
