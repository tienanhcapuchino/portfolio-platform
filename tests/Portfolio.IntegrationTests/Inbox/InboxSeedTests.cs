using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Api.Commands;
using Portfolio.Infrastructure.Content.Seeding;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Inbox;

/// <summary>The sample messages of <c>seed-sample</c>, which no production run can write (NFR1.7).</summary>
[Trait("Unit", "u2-admin-inbox")]
[Collection(PostgresCollection.Name)]
public sealed class InboxSeedTests(PostgresFixture postgres)
{
    private static Task<int> RunAsync(ContentDb db, string? environment, params string[] options) =>
        SeedSampleCommand.RunAsync(
            [SeedSampleCommand.Name, .. options],
            environment,
            db.Database.ConnectionString,
            db.Clock,
            NullLogger.Instance,
            CancellationToken.None);

    private static async Task<(int Total, int Unread)> CountsAsync(ContentDb db)
    {
        await using var context = db.NewContext();
        return (
            await context.ContactMessages.CountAsync(),
            await context.ContactMessages.CountAsync(message => message.ReadAt == null));
    }

    [Fact]
    public async Task The_sample_has_more_than_a_page_of_made_up_messages_some_unread_and_one_like_html()
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(SeedSampleCommand.Succeeded, await RunAsync(db, "E2E"));

        var counts = await CountsAsync(db);
        Assert.True(counts.Total > 20);
        Assert.Equal(SampleContent.SampleUnreadCount, counts.Unread);
        await using var reader = db.NewContext();
        var newest = await reader.ContactMessages.OrderByDescending(message => message.ReceivedAt).FirstAsync();
        Assert.Contains("<img", newest.Body, StringComparison.Ordinal);
        Assert.Null(newest.ReadAt);
        Assert.True(await reader.ContactMessages.AllAsync(message => message.Email.EndsWith("@example.com")));
    }

    [Fact]
    public async Task A_second_run_adds_no_message_and_leaves_the_read_state_alone()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await RunAsync(db, "Testing");
        await postgres.ExecuteAsAdminAsync("UPDATE contact_messages SET read_at = NULL", db.Database.Name);

        Assert.Equal(SeedSampleCommand.Succeeded, await RunAsync(db, "Testing"));

        Assert.Equal((SampleContent.SampleMessageCount, SampleContent.SampleMessageCount), await CountsAsync(db));
    }

    [Theory]
    [InlineData("Production")]
    [InlineData(null)]
    public async Task Production_and_an_unset_environment_refuse_and_write_no_message(string? environment)
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(SeedSampleCommand.Refused, await RunAsync(db, environment));
        Assert.Equal(SeedSampleCommand.Refused, await RunAsync(db, environment, SeedSampleCommand.ScaleOption));

        Assert.Equal((0, 0), await CountsAsync(db));
    }
}
