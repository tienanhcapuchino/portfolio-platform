using Portfolio.Application.Contact;

namespace Portfolio.UnitTests.Inbox;

/// <summary>The pages and the excerpt of the owner's inbox (BR2.1 to BR2.4).</summary>
[Trait("Unit", "u2-admin-inbox")]
public sealed class ContactInboxServiceTests
{
    private static readonly DateTimeOffset Received = new(2026, 12, 5, 9, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(null, 1)]
    [InlineData("1", 1)]
    [InlineData("007", 7)]
    [InlineData("2147483647", int.MaxValue)]
    [InlineData("2147483648", int.MaxValue)]
    [InlineData("99999999999999999999999999", int.MaxValue)]
    public void A_whole_number_from_1_is_a_page_however_large(string? text, int expected)
    {
        Assert.True(ContactInboxService.TryParsePage(text, out var page));
        Assert.Equal(expected, page);
    }

    [Theory]
    [InlineData("")]
    [InlineData("0")]
    [InlineData("00")]
    [InlineData("-1")]
    [InlineData("+2")]
    [InlineData("1.5")]
    [InlineData(" 2")]
    [InlineData("abc")]
    [InlineData("1,2")]
    [InlineData("١")]
    public void Anything_else_is_not_a_page(string text) =>
        Assert.False(ContactInboxService.TryParsePage(text, out _));

    [Fact]
    public async Task A_page_has_20_rows_at_most_with_excerpts_and_the_total_of_all_messages()
    {
        var store = new FakeStore(total: 41);

        var result = await new ContactInboxService(store).ListAsync(3, CancellationToken.None);

        Assert.Equal((40, 20), store.Asked);
        Assert.Equal(3, result.Page);
        Assert.Equal(20, result.PageSize);
        Assert.Equal(41, result.Total);
        var row = Assert.Single(result.Items);
        Assert.Equal("first line second line", row.Excerpt);
        Assert.Equal(Received, row.ReceivedAt);
        Assert.True(row.Read);
    }

    [Theory]
    [InlineData(4)]
    [InlineData(200_000_000)]
    [InlineData(int.MaxValue)]
    public async Task A_page_past_the_end_is_empty_and_reads_no_row_and_does_not_overflow(int page)
    {
        var store = new FakeStore(total: 41);

        var result = await new ContactInboxService(store).ListAsync(page, CancellationToken.None);

        Assert.Empty(result.Items);
        Assert.Equal(page, result.Page);
        Assert.Equal(41, result.Total);
        Assert.Null(store.Asked);
    }

    [Fact]
    public void Every_run_of_white_space_becomes_one_space() =>
        Assert.Equal("one two three four", ContactInboxService.Excerpt("  one \r\n\r\n two\t\tthree  four \n"));

    [Fact]
    public void At_most_120_characters_are_kept()
    {
        Assert.Equal(new string('a', 120), ContactInboxService.Excerpt(new string('a', 500)));
        Assert.Equal(new string('a', 120), ContactInboxService.Excerpt(new string('a', 120)));
        // White space is collapsed before the count, so a long gap does not shorten the excerpt.
        Assert.Equal("a " + new string('b', 118), ContactInboxService.Excerpt("a" + new string(' ', 4000) + new string('b', 200)));
    }

    [Fact]
    public void A_character_is_never_cut_in_two()
    {
        var emoji = ContactInboxService.Excerpt(new string('a', 119) + "😀😀");
        Assert.Equal(new string('a', 119) + "😀", emoji);

        // A Vietnamese letter written as a base letter and two marks (NFD) stays whole or is left out.
        var letter = "ế";
        Assert.Equal(new string('a', 118), ContactInboxService.Excerpt(new string('a', 118) + letter));
        Assert.Equal(new string('a', 117) + letter, ContactInboxService.Excerpt(new string('a', 117) + letter + "bbb"));
    }

    private sealed class FakeStore(int total) : IContactInboxStore
    {
        public (int Skip, int Take)? Asked { get; private set; }

        public Task<int> CountAsync(CancellationToken cancellationToken) => Task.FromResult(total);

        public Task<IReadOnlyList<InboxRow>> ListAsync(int skip, int take, CancellationToken cancellationToken)
        {
            Asked = (skip, take);
            return Task.FromResult<IReadOnlyList<InboxRow>>(
                [new InboxRow(Guid.CreateVersion7(), "test-name-1", "first line\n\nsecond line", Received, true)]);
        }

        public Task<int> CountUnreadAsync(CancellationToken cancellationToken) => Task.FromResult(0);

        public Task<MessageDetail?> FindAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult<MessageDetail?>(null);

        public Task<bool> MarkReadAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(false);

        public Task<bool> MarkUnreadAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(false);

        public Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken) => Task.FromResult(false);
    }
}
