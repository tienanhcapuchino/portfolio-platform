using System.Data.Common;
using System.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Portfolio.Application.Contact;
using Portfolio.Infrastructure.Contact;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;
using Xunit.Abstractions;

namespace Portfolio.IntegrationTests.Inbox;

/// <summary>The queries of the owner's inbox on a real PostgreSQL (BR2 to BR4, NFR1.4, NFR5.2, NFR5.3).</summary>
[Trait("Unit", "u2-admin-inbox")]
[Collection(PostgresCollection.Name)]
public sealed class InboxStoreTests(PostgresFixture postgres, ITestOutputHelper output)
{
    private static ContactInboxStore StoreOf(ContentDb db, params IInterceptor[] interceptors) =>
        new(db.NewContext(interceptors), db.Clock, NullLogger<ContactInboxStore>.Instance);

    [Fact]
    public async Task The_list_is_newest_first_then_by_id_and_cut_into_pages()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var older = InboxData.Message(ContentDb.Start.AddHours(-2), "older");
        var first = InboxData.Message(ContentDb.Start, "same-time-1");
        var second = InboxData.Message(ContentDb.Start, "same-time-2");
        await db.SaveAllAsync(older, first, second);
        var expected = new[] { first, second }.OrderByDescending(item => item.Id.ToString()).Append(older)
            .Select(item => item.Id).ToList();

        var all = await StoreOf(db).ListAsync(0, 20, CancellationToken.None);
        var rest = await StoreOf(db).ListAsync(2, 20, CancellationToken.None);

        Assert.Equal(expected, all.Select(row => row.Id));
        Assert.Equal([older.Id], rest.Select(row => row.Id));
        Assert.Equal(3, await StoreOf(db).CountAsync(CancellationToken.None));
    }

    [Fact]
    public async Task No_read_of_the_inbox_asks_for_the_hash_or_the_salt_of_the_address()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var message = await db.SaveAsync(InboxData.Message(ContentDb.Start));
        var log = new CommandLog();

        await StoreOf(db, log).ListAsync(0, 20, CancellationToken.None);
        var found = await StoreOf(db, log).FindAsync(message.Id, CancellationToken.None);

        Assert.Equal("visitor@example.test", found!.Email);
        Assert.False(found.Read);
        Assert.All(log.Commands, command => Assert.DoesNotContain("ip_", command, StringComparison.Ordinal));
        Assert.DoesNotContain(log.Columns, column => column.StartsWith("ip_", StringComparison.Ordinal));
    }

    [Fact]
    public async Task Marking_read_keeps_the_first_read_time_and_marking_unread_clears_it()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var message = await db.SaveAsync(InboxData.Message(ContentDb.Start));

        db.Clock.Advance(TimeSpan.FromMinutes(1));
        Assert.True(await StoreOf(db).MarkReadAsync(message.Id, CancellationToken.None));
        db.Clock.Advance(TimeSpan.FromMinutes(1));
        Assert.True(await StoreOf(db).MarkReadAsync(message.Id, CancellationToken.None));

        await using (var reader = db.NewContext())
        {
            var read = await reader.ContactMessages.SingleAsync();
            Assert.Equal(ContentDb.Start.AddMinutes(1), read.ReadAt);
            Assert.Equal(ContentDb.Start.AddMinutes(1), read.UpdatedAt);
        }

        Assert.True(await StoreOf(db).MarkUnreadAsync(message.Id, CancellationToken.None));
        Assert.True(await StoreOf(db).MarkUnreadAsync(message.Id, CancellationToken.None));

        await using var after = db.NewContext();
        var unread = await after.ContactMessages.SingleAsync();
        Assert.Null(unread.ReadAt);
        Assert.Equal(ContentDb.Start.AddMinutes(2), unread.UpdatedAt);
        Assert.Equal(ContentDb.Start, unread.CreatedAt);
    }

    [Fact]
    public async Task A_message_that_is_not_there_is_not_found_by_any_operation()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var message = await db.SaveAsync(InboxData.Message(ContentDb.Start));
        var other = Guid.CreateVersion7();

        Assert.Null(await StoreOf(db).FindAsync(other, CancellationToken.None));
        Assert.False(await StoreOf(db).MarkReadAsync(other, CancellationToken.None));
        Assert.False(await StoreOf(db).MarkUnreadAsync(other, CancellationToken.None));
        Assert.False(await StoreOf(db).DeleteAsync(other, CancellationToken.None));
        Assert.True(await StoreOf(db).DeleteAsync(message.Id, CancellationToken.None));
        Assert.False(await StoreOf(db).DeleteAsync(message.Id, CancellationToken.None));
        Assert.Equal(0, await StoreOf(db).CountAsync(CancellationToken.None));
    }

    [Fact]
    public async Task A_database_that_cannot_be_reached_is_a_controlled_error_for_every_operation()
    {
        var options = new DbContextOptionsBuilder<PortfolioDbContext>()
            .UseNpgsql(new NpgsqlConnectionStringBuilder(ApiFactory.UnreachableDatabase) { Timeout = 2, CommandTimeout = 2 }.ConnectionString)
            .UseSnakeCaseNamingConvention()
            .Options;
        await using var context = new PortfolioDbContext(options);
        var store = new ContactInboxStore(context, TimeProvider.System, NullLogger<ContactInboxStore>.Instance);
        var id = Guid.CreateVersion7();

        await Assert.ThrowsAsync<ContactStorageException>(() => store.CountAsync(CancellationToken.None));
        await Assert.ThrowsAsync<ContactStorageException>(() => store.ListAsync(0, 20, CancellationToken.None));
        await Assert.ThrowsAsync<ContactStorageException>(() => store.MarkReadAsync(id, CancellationToken.None));
        await Assert.ThrowsAsync<ContactStorageException>(() => store.DeleteAsync(id, CancellationToken.None));
    }

    [Fact]
    public async Task With_ten_thousand_messages_the_page_and_the_unread_count_use_indexes_and_stay_fast()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await InboxData.InsertManyAsync(postgres, db, count: 10_000, unreadEvery: 100);
        var plans = new PlanLog();

        var firstPage = await StoreOf(db, plans).ListAsync(0, 20, CancellationToken.None);
        var middlePage = await StoreOf(db, plans).ListAsync(2_000, 20, CancellationToken.None);
        var unread = await StoreOf(db, plans).CountUnreadAsync(CancellationToken.None);

        Assert.Equal(20, firstPage.Count);
        Assert.Equal("test-name-1", firstPage[0].Name);
        Assert.Equal("test-name-2001", middlePage[0].Name);
        Assert.Equal(100, unread);
        foreach (var plan in plans.Plans)
        {
            output.WriteLine(plan);
        }

        Assert.Contains("ix_contact_messages_received_at", plans.Plans[0], StringComparison.Ordinal);
        Assert.DoesNotContain("Seq Scan", plans.Plans[0], StringComparison.Ordinal);
        Assert.Contains("ix_contact_messages_received_at", plans.Plans[1], StringComparison.Ordinal);
        Assert.Contains("ix_contact_messages_unread", plans.Plans[2], StringComparison.Ordinal);
        Assert.DoesNotContain("Seq Scan", plans.Plans[2], StringComparison.Ordinal);

        var listTimes = new List<double>();
        var countTimes = new List<double>();
        for (var attempt = 0; attempt < 40; attempt++)
        {
            var watch = Stopwatch.StartNew();
            await StoreOf(db).ListAsync(0, 20, CancellationToken.None);
            listTimes.Add(watch.Elapsed.TotalMilliseconds);
            watch.Restart();
            await StoreOf(db).CountUnreadAsync(CancellationToken.None);
            countTimes.Add(watch.Elapsed.TotalMilliseconds);
        }

        var listP95 = P95(listTimes);
        var countP95 = P95(countTimes);
        output.WriteLine($"p95 list {listP95:F1} ms, unread count {countP95:F1} ms");
        Assert.True(listP95 < 500, $"p95 of the list was {listP95} ms");
        Assert.True(countP95 < 500, $"p95 of the unread count was {countP95} ms");
    }

    private static double P95(List<double> times) =>
        times.Order().ElementAt((int)Math.Ceiling(times.Count * 0.95) - 1);

    /// <summary>The plan PostgreSQL chooses for every query the store runs, with its real parameters.</summary>
    private sealed class PlanLog : DbCommandInterceptor
    {
        public List<string> Plans { get; } = [];

        public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command,
            CommandEventData eventData,
            InterceptionResult<DbDataReader> result,
            CancellationToken cancellationToken = default)
        {
            await using var explain = (NpgsqlCommand)command.Connection!.CreateCommand();
            explain.CommandText = "EXPLAIN " + command.CommandText;
            foreach (NpgsqlParameter parameter in command.Parameters)
            {
                explain.Parameters.Add(parameter.Clone());
            }

            var lines = new List<string>();
            await using (var reader = await explain.ExecuteReaderAsync(cancellationToken))
            {
                while (await reader.ReadAsync(cancellationToken))
                {
                    lines.Add(reader.GetString(0));
                }
            }

            Plans.Add(string.Join('\n', lines));
            return result;
        }
    }
}
