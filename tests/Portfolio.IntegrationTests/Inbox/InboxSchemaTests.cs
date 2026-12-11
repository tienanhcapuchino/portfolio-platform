using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Inbox;

/// <summary>The index of the unread messages and its additive migration (NFR5.2, NFR7.1).</summary>
[Trait("Unit", "u2-admin-inbox")]
[Collection(PostgresCollection.Name)]
public sealed class InboxSchemaTests(PostgresFixture postgres)
{
    private Task<string?> DefinitionAsync(ContentDb db, string index) => postgres.ScalarAsync<string>(
        db.Database.Name,
        $"SELECT indexdef FROM pg_indexes WHERE tablename = 'contact_messages' AND indexname = '{index}'");

    [Fact]
    public async Task The_unread_index_is_on_received_at_and_holds_only_unread_messages()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var definition = await DefinitionAsync(db, "ix_contact_messages_unread");

        Assert.NotNull(definition);
        Assert.Contains("(received_at)", definition, StringComparison.Ordinal);
        Assert.Contains("WHERE (read_at IS NULL)", definition, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_index_on_received_at_still_holds_every_message()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var definition = await DefinitionAsync(db, "ix_contact_messages_received_at");

        Assert.NotNull(definition);
        Assert.DoesNotContain("WHERE", definition, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_migration_only_adds_the_index_and_can_be_taken_back_and_applied_again()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using var context = db.NewContext();
        var migrations = context.Database.GetMigrations().ToList();
        var index = migrations.FindIndex(name => name.EndsWith("_AddContactMessageUnreadIndex", StringComparison.Ordinal));
        Assert.True(index > 0);
        var script = context.GetService<IMigrator>().GenerateScript(migrations[index - 1], migrations[index]);

        await context.GetService<IMigrator>().MigrateAsync(migrations[index - 1]);
        Assert.Null(await DefinitionAsync(db, "ix_contact_messages_unread"));
        Assert.NotNull(await DefinitionAsync(db, "ix_contact_messages_received_at"));
        await context.Database.MigrateAsync();

        Assert.NotNull(await DefinitionAsync(db, "ix_contact_messages_unread"));
        Assert.Contains("CREATE INDEX ix_contact_messages_unread", script, StringComparison.Ordinal);
        Assert.DoesNotContain("DROP ", script, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("ALTER ", script, StringComparison.OrdinalIgnoreCase);
    }
}
