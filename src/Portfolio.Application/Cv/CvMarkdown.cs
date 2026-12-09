using System.Text.RegularExpressions;

namespace Portfolio.Application.Cv;

/// <summary>Turns the Markdown text of a project into the plain bullet points the CV shows.</summary>
public static partial class CvMarkdown
{
    /// <summary>
    /// The list items of the text (lines that start with <c>-</c>, <c>*</c> or <c>+</c>), without
    /// Markdown marks. When the text has no list, its paragraphs are used instead, headings left out.
    /// </summary>
    public static List<string> Bullets(string markdown)
    {
        ArgumentNullException.ThrowIfNull(markdown);
        var lines = markdown.Split('\n').Select(line => line.Trim()).ToList();

        var items = lines
            .Where(line => ItemPattern().IsMatch(line))
            .Select(line => Plain(ItemPattern().Replace(line, string.Empty)))
            .Where(text => text.Length > 0)
            .ToList();
        if (items.Count > 0)
        {
            return items;
        }

        return lines
            .Where(line => line.Length > 0 && !line.StartsWith('#'))
            .Select(Plain)
            .Where(text => text.Length > 0)
            .ToList();
    }

    private static string Plain(string text)
    {
        var plain = LinkPattern().Replace(text, "$1");
        plain = MarkPattern().Replace(plain, string.Empty);
        return plain.Trim();
    }

    [GeneratedRegex(@"^[-*+]\s+")]
    private static partial Regex ItemPattern();

    [GeneratedRegex(@"\[([^\]]*)\]\([^)]*\)")]
    private static partial Regex LinkPattern();

    [GeneratedRegex(@"[*`]+")]
    private static partial Regex MarkPattern();
}
