using System.Globalization;
using Portfolio.Domain.Contact;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Inbox;

/// <summary>Made up messages for the tests of the inbox.</summary>
internal static class InboxData
{
    public static readonly string Hash = new('c', ContactMessage.IpHashLength);

    public static ContactMessage Message(
        DateTimeOffset receivedAt,
        string name = "test-name-1",
        string body = "A message of enough length.",
        string email = "visitor@example.test") =>
        ContactMessage.Create(name, email, body, Hash, [4, 5, 6], receivedAt);

    /// <summary>
    /// Inserts <paramref name="count"/> messages, one a minute backwards from the start of the test clock, with
    /// long bodies; every <paramref name="unreadEvery"/>th one is unread. Then the statistics are renewed.
    /// </summary>
    public static async Task InsertManyAsync(PostgresFixture postgres, ContentDb db, int count, int unreadEvery)
    {
        var start = ContentDb.Start.ToString("O", CultureInfo.InvariantCulture);
        await postgres.ExecuteAsAdminAsync(
            "INSERT INTO contact_messages (id, name, email, body, ip_hash, ip_salt, received_at, read_at, created_at, updated_at) "
            + $"SELECT gen_random_uuid(), 'test-name-' || n, 'visitor@example.test', repeat('word ', 900), '{Hash}', '\\x01', "
            + $"timestamptz '{start}' - make_interval(mins => n), "
            + $"CASE WHEN n % {unreadEvery} = 0 THEN NULL ELSE timestamptz '{start}' END, "
            + $"timestamptz '{start}', timestamptz '{start}' FROM generate_series(1, {count}) AS n",
            db.Database.Name);
        await postgres.ExecuteAsAdminAsync("ANALYZE contact_messages", db.Database.Name);
    }
}
