using Portfolio.Application.Content.Markdown;

namespace Portfolio.Application.Content.Admin;

/// <summary>
/// The preview of Markdown (C5v): the same renderer as the check on save, and nothing is read from or written to the database.
/// A text over the limit is refused before it is parsed; a text with component errors still gets HTML for what could be built (BR4.5).
/// </summary>
public sealed class ContentPreviewService(MarkdownRenderer markdown)
{
    public const int MaxLength = 100_000;

    /// <returns>Null when the text is longer than <see cref="MaxLength"/>.</returns>
    public PreviewResponse? Preview(string? text)
    {
        if (text is { Length: > MaxLength })
        {
            return null;
        }

        var result = markdown.Render(text);
        return new PreviewResponse(result.Html, result.Errors.Select(error => new PreviewError(error.Code, error.Line, error.Column, error.Component)).ToList());
    }
}
