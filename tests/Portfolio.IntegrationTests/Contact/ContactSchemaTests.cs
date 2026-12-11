using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Portfolio.Domain.Contact;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Contact;

/// <summary>The table of the contact messages and its migration on a real PostgreSQL (BR6.1, BR6.4, NFR7.1).</summary>
[Trait("Unit", "u1-contact-api")]
[Collection(PostgresCollection.Name)]
public sealed class ContactSchemaTests(PostgresFixture postgres)
{
    private const string HashOfNobody = "0000000000000000000000000000000000000000000000000000000000000000";

    private static ContactMessage Message(DateTimeOffset receivedAt, string name = "test-name-1") =>
        ContactMessage.Create(name, "visitor@example.test", "A message of enough length.", HashOfNobody, [9, 8, 7], receivedAt);

    private Task<string?> ColumnsAsync(ContentDb db) => postgres.ScalarAsync<string>(
        db.Database.Name,
        "SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns WHERE table_name = 'contact_messages'");

    [Fact]
    public async Task The_migration_creates_the_table_with_the_listed_columns_and_no_column_for_a_raw_address()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var columns = await ColumnsAsync(db);

        Assert.Equal("body,created_at,email,id,ip_hash,ip_salt,name,read_at,received_at,updated_at", columns);
        Assert.DoesNotContain("ip_address", columns, StringComparison.Ordinal);
        Assert.DoesNotContain("remote_ip", columns, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_columns_have_the_types_and_lengths_of_the_design()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var definition = await postgres.ScalarAsync<string>(
            db.Database.Name,
            "SELECT string_agg(column_name || ':' || data_type || ':' || coalesce(character_maximum_length::text, '-') || ':' || is_nullable, ' ' ORDER BY column_name) "
            + "FROM information_schema.columns WHERE table_name = 'contact_messages'");

        Assert.Contains("name:character varying:100:NO", definition);
        Assert.Contains("email:character varying:254:NO", definition);
        Assert.Contains("body:character varying:5000:NO", definition);
        Assert.Contains("ip_hash:character varying:64:NO", definition);
        Assert.Contains("ip_salt:bytea:-:NO", definition);
        Assert.Contains("received_at:timestamp with time zone:-:NO", definition);
        Assert.Contains("read_at:timestamp with time zone:-:YES", definition);
    }

    [Fact]
    public async Task The_index_on_received_at_exists()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var indexes = await postgres.ScalarAsync<string>(
            db.Database.Name,
            "SELECT string_agg(indexname, ',' ORDER BY indexname) FROM pg_indexes WHERE tablename = 'contact_messages'");

        // The second index is added by u2-admin-inbox for the unread count; the full one stays.
        Assert.Equal("ix_contact_messages_received_at,ix_contact_messages_unread,pk_contact_messages", indexes);
    }

    [Fact]
    public async Task The_migration_only_adds_a_table_and_can_be_taken_back_and_applied_again()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using var context = db.NewContext();
        var migrations = context.Database.GetMigrations().ToList();
        var index = migrations.FindIndex(name => name.EndsWith("_AddContactMessages", StringComparison.Ordinal));
        Assert.True(index > 0);

        await context.GetService<IMigrator>().MigrateAsync(migrations[index - 1]);
        Assert.Null(await ColumnsAsync(db));
        // Nothing of the earlier tables was changed: the account table of the login is still there.
        Assert.Equal(1, await postgres.ScalarAsync<long>(
            db.Database.Name,
            "SELECT count(*) FROM information_schema.tables WHERE table_name = 'admin_account'"));

        await context.Database.MigrateAsync();
        Assert.NotNull(await ColumnsAsync(db));
    }

    [Fact]
    public async Task A_stored_message_has_a_version_7_id_and_stamped_times_and_keeps_the_hash_and_salt_only()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var message = await db.SaveAsync(Message(ContentDb.Start));

        await using var reader = db.NewContext();
        var stored = await reader.ContactMessages.SingleAsync();
        Assert.Equal(7, stored.Id.Version);
        Assert.Equal(message.Id, stored.Id);
        Assert.Equal(ContentDb.Start, stored.CreatedAt);
        Assert.Equal(ContentDb.Start, stored.UpdatedAt);
        Assert.Equal(HashOfNobody, stored.IpHash);
        Assert.Equal<byte[]>([9, 8, 7], stored.IpSalt);
        Assert.Null(stored.ReadAt);
    }

    [Fact]
    public async Task A_name_over_the_column_limit_is_refused_by_the_database_even_when_the_domain_is_bypassed()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var tooLong = new string('n', ContactMessage.NameMaxLength + 1);

        var error = await Record.ExceptionAsync(() => postgres.ExecuteAsAdminAsync(
            "INSERT INTO contact_messages (id, name, email, body, ip_hash, ip_salt, received_at, created_at, updated_at) "
            + $"VALUES (gen_random_uuid(), '{tooLong}', 'a@b.co', 'a message body', '{HashOfNobody}', '\\x01', now(), now(), now())",
            db.Database.Name));

        var failure = Assert.IsType<Npgsql.PostgresException>(error);
        Assert.Equal("22001", failure.SqlState);
    }
}
