using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Portfolio.Application.Contact;
using Portfolio.Domain.Contact;
using Portfolio.Infrastructure.Contact;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Contact;

/// <summary>Adding and purging contact messages on a real PostgreSQL (BR6.1, BR6.2, BR9.1, NFR8.3).</summary>
[Trait("Unit", "u1-contact-api")]
[Collection(PostgresCollection.Name)]
public sealed class ContactMessageStoreTests(PostgresFixture postgres)
{
    private static readonly string Hash = new('b', ContactMessage.IpHashLength);

    private static ContactMessage Message(DateTimeOffset receivedAt, string name = "test-name-1") =>
        ContactMessage.Create(name, "visitor@example.test", "A message of enough length.", Hash, [1, 2, 3], receivedAt);

    private static ContactMessageStore StoreOf(ContentDb db) => new(db.NewContext(), NullLogger<ContactMessageStore>.Instance);

    private static async Task<List<string>> NamesAsync(ContentDb db)
    {
        await using var context = db.NewContext();
        return await context.ContactMessages.OrderBy(message => message.Name).Select(message => message.Name).ToListAsync();
    }

    [Fact]
    public async Task A_message_is_added_in_one_write_and_can_be_read_back()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var message = Message(ContentDb.Start);

        await StoreOf(db).AddAsync(message, CancellationToken.None);

        await using var reader = db.NewContext();
        var stored = await reader.ContactMessages.SingleAsync();
        Assert.Equal(message.Id, stored.Id);
        Assert.Equal("test-name-1", stored.Name);
        Assert.Equal(ContentDb.Start, stored.ReceivedAt);
        Assert.Equal(Hash, stored.IpHash);
    }

    [Fact]
    public async Task A_second_message_with_the_same_id_fails_with_a_controlled_error_and_leaves_one_row()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var first = Message(ContentDb.Start);
        await StoreOf(db).AddAsync(first, CancellationToken.None);
        var clash = Message(ContentDb.Start, "test-name-2");
        typeof(Portfolio.Domain.Common.Entity).GetProperty(nameof(first.Id))!.GetSetMethod(nonPublic: true)!.Invoke(clash, [first.Id]);

        var error = await Record.ExceptionAsync(() => StoreOf(db).AddAsync(clash, CancellationToken.None));

        var failure = Assert.IsType<ContactStorageException>(error);
        Assert.DoesNotContain("test-name-2", failure.Message, StringComparison.Ordinal);
        Assert.Equal(["test-name-1"], await NamesAsync(db));
    }

    [Fact]
    public async Task A_database_that_cannot_be_reached_is_a_controlled_error()
    {
        var options = new DbContextOptionsBuilder<Portfolio.Infrastructure.Persistence.PortfolioDbContext>()
            .UseNpgsql(new NpgsqlConnectionStringBuilder(ApiFactory.UnreachableDatabase) { Timeout = 2, CommandTimeout = 2 }.ConnectionString)
            .UseSnakeCaseNamingConvention()
            .Options;
        await using var context = new Portfolio.Infrastructure.Persistence.PortfolioDbContext(options);

        var error = await Record.ExceptionAsync(() =>
            new ContactMessageStore(context, NullLogger<ContactMessageStore>.Instance).AddAsync(Message(ContentDb.Start), CancellationToken.None));

        Assert.IsType<ContactStorageException>(error);
    }

    [Fact]
    public async Task Messages_older_than_the_cutoff_are_deleted_and_newer_ones_stay()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var cutoff = ContentDb.Start.AddMonths(-6);
        await db.SaveAllAsync(
            Message(cutoff.AddDays(-30), "test-old-1"),
            Message(cutoff.AddMinutes(-1), "test-old-2"),
            Message(cutoff.AddMinutes(1), "test-new-1"),
            Message(ContentDb.Start, "test-new-2"));

        var deleted = await StoreOf(db).DeleteReceivedBeforeAsync(cutoff, 1000, CancellationToken.None);

        Assert.Equal(2, deleted);
        Assert.Equal(["test-new-1", "test-new-2"], await NamesAsync(db));
    }

    [Fact]
    public async Task A_message_received_exactly_at_the_cutoff_is_kept()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var cutoff = ContentDb.Start.AddMonths(-6);
        await db.SaveAsync(Message(cutoff, "test-edge-1"));

        Assert.Equal(0, await StoreOf(db).DeleteReceivedBeforeAsync(cutoff, 1000, CancellationToken.None));
        Assert.Equal(["test-edge-1"], await NamesAsync(db));
    }

    [Fact]
    public async Task The_six_month_boundary_follows_calendar_months_also_at_the_end_of_a_month()
    {
        // Run on 31 August: six calendar months back is 28 February (2027 is not a leap year), the last day of a shorter month.
        var run = new DateTimeOffset(2027, 8, 31, 18, 0, 0, TimeSpan.Zero);
        var cutoff = ContactPurgeService.CutoffFor(run);
        Assert.Equal(new DateTimeOffset(2027, 2, 28, 18, 0, 0, TimeSpan.Zero), cutoff);

        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Message(cutoff.AddSeconds(-1), "test-before-1"),
            Message(cutoff.AddSeconds(1), "test-after-1"));

        Assert.Equal(1, await StoreOf(db).DeleteReceivedBeforeAsync(cutoff, 1000, CancellationToken.None));
        Assert.Equal(["test-after-1"], await NamesAsync(db));
    }

    [Fact]
    public async Task A_batch_deletes_at_most_the_batch_size_oldest_first()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var cutoff = ContentDb.Start;
        await db.SaveAllAsync(Enumerable.Range(1, 7)
            .Select(index => (object)Message(cutoff.AddDays(-index), $"test-old-{index}"))
            .ToArray());

        var first = await StoreOf(db).DeleteReceivedBeforeAsync(cutoff, 3, CancellationToken.None);

        Assert.Equal(3, first);
        // The three oldest (index 7, 6, 5) are gone.
        Assert.Equal(["test-old-1", "test-old-2", "test-old-3", "test-old-4"], await NamesAsync(db));
        Assert.Equal(3, await StoreOf(db).DeleteReceivedBeforeAsync(cutoff, 3, CancellationToken.None));
        Assert.Equal(1, await StoreOf(db).DeleteReceivedBeforeAsync(cutoff, 3, CancellationToken.None));
        Assert.Equal(0, await StoreOf(db).DeleteReceivedBeforeAsync(cutoff, 3, CancellationToken.None));
    }

    [Fact]
    public async Task Deleting_is_physical_and_running_again_does_nothing_more()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Message(ContentDb.Start.AddYears(-1), "test-old-1"));

        Assert.Equal(1, await StoreOf(db).DeleteReceivedBeforeAsync(ContentDb.Start, 1000, CancellationToken.None));
        Assert.Equal(0, await StoreOf(db).DeleteReceivedBeforeAsync(ContentDb.Start, 1000, CancellationToken.None));
        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM contact_messages"));
    }

    [Fact]
    public async Task A_failing_database_stops_the_purge_with_an_exception()
    {
        var options = new DbContextOptionsBuilder<Portfolio.Infrastructure.Persistence.PortfolioDbContext>()
            .UseNpgsql(new NpgsqlConnectionStringBuilder(ApiFactory.UnreachableDatabase) { Timeout = 2, CommandTimeout = 2 }.ConnectionString)
            .UseSnakeCaseNamingConvention()
            .Options;
        await using var context = new Portfolio.Infrastructure.Persistence.PortfolioDbContext(options);

        await Assert.ThrowsAnyAsync<Exception>(() =>
            new ContactMessageStore(context, NullLogger<ContactMessageStore>.Instance)
                .DeleteReceivedBeforeAsync(ContentDb.Start, 1000, CancellationToken.None));
    }

    [Fact]
    public async Task A_cancelled_request_is_not_turned_into_a_storage_error()
    {
        var db = await ContentDb.CreateAsync(postgres);
        using var cancelled = new CancellationTokenSource();
        await cancelled.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            StoreOf(db).AddAsync(Message(ContentDb.Start), cancelled.Token));
    }
}
