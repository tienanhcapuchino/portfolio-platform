using System.Text.RegularExpressions;

namespace Portfolio.Domain.Content;

/// <summary>Field rules shared by the content types: slugs, lengths and external links.</summary>
public static partial class ContentRules
{
    public const int SlugMaxLength = 100;
    public const int UrlMaxLength = 500;

    private const string MailtoPrefix = "mailto:";

    public static bool IsValidSlug(string? slug) =>
        slug is { Length: > 0 and <= SlugMaxLength } && SlugPattern().IsMatch(slug);

    public static string Slug(string? slug, string field = "slug") =>
        IsValidSlug(slug)
            ? slug!
            : throw new ContentValidationException(
                field, "must be 1 to 100 lower case letters, digits and single inner hyphens");

    /// <summary>Checks the length of each language; <paramref name="required"/> asks for at least one.</summary>
    public static LocalizedText Localized(LocalizedText? value, int maxLength, string field, bool required = false)
    {
        var text = value ?? LocalizedText.Empty;
        if (required && text.IsEmpty)
        {
            throw new ContentValidationException(field, "needs a value in at least one language");
        }

        if (text.Vi?.Length > maxLength || text.En?.Length > maxLength)
        {
            throw new ContentValidationException(field, $"is longer than {maxLength} characters");
        }

        return text;
    }

    public static string RequiredText(string? value, int maxLength, string field)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new ContentValidationException(field, "is required");
        }

        return value.Length <= maxLength
            ? value
            : throw new ContentValidationException(field, $"is longer than {maxLength} characters");
    }

    public static string? OptionalText(string? value, int maxLength, string field) =>
        string.IsNullOrWhiteSpace(value) ? null : RequiredText(value, maxLength, field);

    /// <summary>An external link of a page: only http and https.</summary>
    public static string WebUrl(string? value, string field)
    {
        var url = RequiredText(value, UrlMaxLength, field);
        return IsClean(url) && Uri.TryCreate(url, UriKind.Absolute, out var parsed)
            && (parsed.Scheme == Uri.UriSchemeHttp || parsed.Scheme == Uri.UriSchemeHttps)
            ? url
            : throw new ContentValidationException(field, "must be an absolute http or https address");
    }

    public static string? OptionalWebUrl(string? value, string field) =>
        string.IsNullOrWhiteSpace(value) ? null : WebUrl(value, field);

    /// <summary>The link of an e-mail entry: only mailto.</summary>
    public static string MailtoUrl(string? value, string field)
    {
        var url = RequiredText(value, UrlMaxLength, field);
        return IsClean(url) && url.Length > MailtoPrefix.Length
            && url.StartsWith(MailtoPrefix, StringComparison.OrdinalIgnoreCase)
            ? url
            : throw new ContentValidationException(field, "must be a mailto address");
    }

    public static int DisplayOrder(int value, string field = "displayOrder") =>
        value >= 0 ? value : throw new ContentValidationException(field, "must not be negative");

    /// <summary>Returns the items in display order; two items may not share a position.</summary>
    public static List<T> Ordered<T>(IEnumerable<T>? items, Func<T, int> order, string field)
    {
        var sorted = (items ?? []).OrderBy(order).ToList();
        return sorted.Select(order).Distinct().Count() == sorted.Count
            ? sorted
            : throw new ContentValidationException(field, "has two entries with the same displayOrder");
    }

    public static List<Tag> Tags(IEnumerable<Tag>? tags)
    {
        var sorted = Ordered(tags, tag => tag.DisplayOrder, "tags");
        return sorted.Select(tag => tag.Name).Distinct(StringComparer.OrdinalIgnoreCase).Count() == sorted.Count
            ? sorted
            : throw new ContentValidationException("tags", "repeats a name");
    }

    private static bool IsClean(string url) => !url.Any(c => char.IsWhiteSpace(c) || char.IsControl(c));

    [GeneratedRegex(@"^[a-z0-9]+(?:-[a-z0-9]+)*\z", RegexOptions.CultureInvariant)]
    private static partial Regex SlugPattern();
}
