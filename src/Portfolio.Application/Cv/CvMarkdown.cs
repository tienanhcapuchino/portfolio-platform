using System.Text.RegularExpressions;

namespace Portfolio.Application.Cv;

/// <summary>Turns the Markdown text of a project into the plain bullet points the CV shows.</summary>
public static partial class CvMarkdown
{
    /// <summary>
    /// The list items of the text (lines that start with <c>-</c>, <c>*</c> or <c>+</c>), without
    /// Markdown marks. A text without a list gives none: its paragraphs tell the same as the summary and were printed twice.
    /// </summary>
    public static List<string> Bullets(string markdown)
    {
        ArgumentNullException.ThrowIfNull(markdown);
        return markdown.Split('\n')
            .Select(line => line.Trim())
            .Where(line => ItemPattern().IsMatch(line))
            .Select(line => Plain(ItemPattern().Replace(line, string.Empty)))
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
