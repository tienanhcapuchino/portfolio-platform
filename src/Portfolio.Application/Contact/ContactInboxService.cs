using System.Globalization;
using System.Text;

namespace Portfolio.Application.Contact;

/// <summary>One row of the list; no email (BR2.4).</summary>
public sealed record MessageSummary(Guid Id, string Name, string Excerpt, DateTimeOffset ReceivedAt, bool Read);

/// <summary>One page of the list; <paramref name="Total"/> counts every message kept (BR2.1).</summary>
public sealed record MessagePage(IReadOnlyList<MessageSummary> Items, int Page, int PageSize, int Total);

public sealed record UnreadCount(int Count);

/// <summary>The rules of the owner's inbox: the pages and the excerpt (BR2); the rest passes to the storage.</summary>
public sealed class ContactInboxService(IContactInboxStore store)
{
    public const int PageSize = 20;
    public const int ExcerptLength = 120;

    /// <summary>
    /// The page parameter: absent is 1, else a whole number from 1 written in digits (BR2.2). A number too large
    /// to hold is still a page past the end, so it is capped and never an error.
    /// </summary>
    public static bool TryParsePage(string? text, out int page)
    {
        page = 1;
        if (text is null)
        {
            return true;
        }

        if (text.Length == 0 || !text.All(char.IsAsciiDigit))
        {
            return false;
        }

        var significant = text.TrimStart('0');
        if (significant.Length == 0)
        {
            return false;
        }

        page = int.TryParse(significant, NumberStyles.None, CultureInfo.InvariantCulture, out var value)
            ? value
            : int.MaxValue;
        return true;
    }

    /// <summary>The page, empty when it is past the last one (BR2.1, BR2.2).</summary>
    public async Task<MessagePage> ListAsync(int page, CancellationToken cancellationToken)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(page, 1);

        var total = await store.CountAsync(cancellationToken);

        // In long arithmetic: (page - 1) * 20 does not fit in an int for a very large page.
        var skip = (page - 1L) * PageSize;
        var rows = skip >= total ? [] : await store.ListAsync((int)skip, PageSize, cancellationToken);

        return new MessagePage(
            rows.Select(row => new MessageSummary(row.Id, row.Name, Excerpt(row.Body), row.ReceivedAt, row.Read)).ToList(),
            page,
            PageSize,
            total);
    }

    public async Task<UnreadCount> CountUnreadAsync(CancellationToken cancellationToken) =>
        new(await store.CountUnreadAsync(cancellationToken));

    public Task<MessageDetail?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        store.FindAsync(id, cancellationToken);

    public Task<bool> MarkReadAsync(Guid id, CancellationToken cancellationToken) =>
        store.MarkReadAsync(id, cancellationToken);

    public Task<bool> MarkUnreadAsync(Guid id, CancellationToken cancellationToken) =>
        store.MarkUnreadAsync(id, cancellationToken);

    public Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken) =>
        store.DeleteAsync(id, cancellationToken);

    /// <summary>
    /// Every run of white space becomes one space, then at most 120 characters (Unicode code points) are taken
    /// without cutting one in two, a letter with its marks or a composed emoji included (BR2.3).
    /// </summary>
    public static string Excerpt(string body)
    {
        ArgumentNullException.ThrowIfNull(body);

        var text = new StringBuilder(body.Length);
        var gap = false;
        foreach (var character in body)
        {
            if (char.IsWhiteSpace(character))
            {
                gap = text.Length > 0;
                continue;
            }

            if (gap)
            {
                text.Append(' ');
                gap = false;
            }

            text.Append(character);
        }

        var collapsed = text.ToString();
        var elements = StringInfo.GetTextElementEnumerator(collapsed);
        var end = 0;
        var length = 0;
        while (elements.MoveNext())
        {
            var element = elements.GetTextElement();
            var runes = element.EnumerateRunes().Count();
            if (length + runes > ExcerptLength)
            {
                break;
            }

            length += runes;
            end += element.Length;
        }

        return collapsed[..end].TrimEnd();
    }
}
