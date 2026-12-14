using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using Markdig;
using Markdig.Renderers;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;

namespace Portfolio.Application.Content.Markdown;

/// <summary>
/// A problem found in Markdown, with its place: <c>component_not_allowed</c> (a name outside the list, a nested or stray fence),
/// <c>unclosed_component</c>, <c>invalid_attribute</c>, <c>external_image</c> (an image that is not in the library).
/// Line and column start at 1.
/// </summary>
public sealed record MarkdownError(string Code, int Line, int Column, string? Component = null)
{
    public const string ComponentNotAllowed = "component_not_allowed";
    public const string UnclosedComponent = "unclosed_component";
    public const string InvalidAttribute = "invalid_attribute";
    public const string ExternalImage = "external_image";
}

/// <summary>The HTML of a text, the errors found in it and the ids of the library images it uses (BR4.7).</summary>
public sealed record MarkdownResult(string Html, IReadOnlyList<MarkdownError> Errors, IReadOnlyList<Guid> MediaIds)
{
    public bool IsValid => Errors.Count == 0;
}

/// <summary>
/// Turns the Markdown of the site into HTML that is safe to show, and finds what is not allowed (BR4). The one list of what is
/// allowed is <see cref="MarkdownAllowlist"/>. Raw HTML is shown as text, a link keeps only a safe address, an image only a path of
/// the library, and the three components are written as fenced blocks. The public site renders the same samples to the same
/// HTML (BR4.1). The renderer holds no state, so one instance serves every request.
/// </summary>
public sealed partial class MarkdownRenderer(MarkdownAllowlist? allowlist = null)
{
    private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder()
        .DisableHtml()
        .UsePipeTables()
        .UseEmphasisExtras(Markdig.Extensions.EmphasisExtras.EmphasisExtraOptions.Strikethrough)
        .UsePreciseSourceLocation()
        .Build();

    private readonly MarkdownAllowlist rules = allowlist ?? MarkdownAllowlist.Default;

    public MarkdownResult Render(string? markdown)
    {
        var errors = new List<MarkdownError>();
        var media = new List<Guid>();
        if (string.IsNullOrWhiteSpace(markdown))
        {
            return new MarkdownResult(string.Empty, errors, media);
        }

        var lines = markdown.ReplaceLineEndings("\n").Split('\n');
        var html = new StringBuilder();
        var chunk = new List<string>();
        var chunkStart = 0;
        Component? open = null;
        var inCode = false;

        for (var index = 0; index < lines.Length; index++)
        {
            var line = lines[index];
            if (CodeFence().IsMatch(line))
            {
                inCode = !inCode;
            }
            else if (!inCode && OpenFence().Match(line) is { Success: true } opener)
            {
                if (open is not null)
                {
                    errors.Add(new MarkdownError(MarkdownError.ComponentNotAllowed, index + 1, 1, opener.Groups[1].Value));
                    continue;
                }

                html.Append(RenderChunk(chunk, chunkStart, errors, media));
                chunk.Clear();
                open = new Component(opener.Groups[1].Value, opener.Groups[2].Value, index);
                continue;
            }
            else if (!inCode && CloseFence().IsMatch(line))
            {
                if (open is null)
                {
                    errors.Add(new MarkdownError(MarkdownError.ComponentNotAllowed, index + 1, 1));
                    continue;
                }

                html.Append(RenderComponent(open, errors, media));
                open = null;
                chunkStart = index + 1;
                continue;
            }

            (open?.Body ?? chunk).Add(line);
            if (open is null && chunk.Count == 1)
            {
                chunkStart = index;
            }
        }

        if (open is not null)
        {
            errors.Add(new MarkdownError(MarkdownError.UnclosedComponent, open.Line + 1, 1, open.Name));
        }

        html.Append(RenderChunk(chunk, chunkStart, errors, media));
        return new MarkdownResult(html.ToString(), errors, media.Distinct().ToList());
    }

    private string RenderComponent(Component component, List<MarkdownError> errors, List<Guid> media)
    {
        if (!rules.Components.TryGetValue(component.Name, out var rule))
        {
            errors.Add(new MarkdownError(MarkdownError.ComponentNotAllowed, component.Line + 1, 1, component.Name));
            return string.Empty;
        }

        var attributes = ParseAttributes(component.Attributes);
        if (attributes is null || !AttributesAreValid(rule, attributes, component, errors, media))
        {
            if (attributes is null)
            {
                errors.Add(new MarkdownError(MarkdownError.InvalidAttribute, component.Line + 1, 1, component.Name));
            }

            return string.Empty;
        }

        var bodyStart = component.Line + 1;
        if (component.Name == "figure")
        {
            var caption = Unwrap(RenderChunk(component.Body, bodyStart, errors, media));
            var alt = WebUtility.HtmlEncode(attributes.GetValueOrDefault("alt") ?? string.Empty);
            var figure = new StringBuilder($"<figure data-component=\"figure\"><img src=\"{WebUtility.HtmlEncode(attributes["src"])}\" alt=\"{alt}\" />");
            if (caption.Length > 0)
            {
                figure.Append("<figcaption>").Append(caption).Append("</figcaption>");
            }

            return figure.Append("</figure>\n").ToString();
        }

        return $"<{rule.Tag} data-component=\"{component.Name}\">{RenderChunk(component.Body, bodyStart, errors, media)}</{rule.Tag}>\n";
    }

    private bool AttributesAreValid(
        ComponentRule rule,
        Dictionary<string, string> attributes,
        Component component,
        List<MarkdownError> errors,
        List<Guid> media)
    {
        var line = component.Line + 1;
        var valid = true;
        foreach (var name in attributes.Keys.Where(key => rule.Attributes.All(declared => declared.Name != key)))
        {
            errors.Add(new MarkdownError(MarkdownError.InvalidAttribute, line, 1, $"{component.Name}.{name}"));
            valid = false;
        }

        foreach (var declared in rule.Attributes)
        {
            if (!attributes.TryGetValue(declared.Name, out var value))
            {
                if (declared.Required)
                {
                    errors.Add(new MarkdownError(MarkdownError.InvalidAttribute, line, 1, $"{component.Name}.{declared.Name}"));
                    valid = false;
                }

                continue;
            }

            if (declared.Kind == "mediaPath")
            {
                if (TryMediaId(value, out var id))
                {
                    media.Add(id);
                }
                else
                {
                    errors.Add(new MarkdownError(MarkdownError.ExternalImage, line, 1, component.Name));
                    valid = false;
                }
            }
            else if (declared.MaxLength > 0 && value.Length > declared.MaxLength)
            {
                errors.Add(new MarkdownError(MarkdownError.InvalidAttribute, line, 1, $"{component.Name}.{declared.Name}"));
                valid = false;
            }
        }

        return valid;
    }

    /// <summary>Renders ordinary Markdown (no fences) and neutralises what the list does not allow.</summary>
    private string RenderChunk(List<string> lines, int firstLine, List<MarkdownError> errors, List<Guid> media)
    {
        if (lines.All(string.IsNullOrWhiteSpace))
        {
            return string.Empty;
        }

        var document = Markdig.Markdown.Parse(string.Join('\n', lines), Pipeline);
        foreach (var link in document.Descendants<LinkInline>().ToList())
        {
            if (link.IsImage)
            {
                if (TryMediaId(link.Url, out var id) && !HasForbiddenCharacter(link.Url!))
                {
                    media.Add(id);
                    link.Title = null;
                }
                else
                {
                    errors.Add(new MarkdownError(MarkdownError.ExternalImage, firstLine + link.Line + 1, link.Column + 1));
                    link.Remove();
                }
            }
            else if (!IsSafeLink(link.Url))
            {
                // Keep the words, drop the address (the same as the site does).
                foreach (var child in link.ToList())
                {
                    child.Remove();
                    link.InsertBefore(child);
                }

                link.Remove();
            }
            else
            {
                link.Title = null;
            }
        }

        using var writer = new StringWriter();
        var renderer = new HtmlRenderer(writer);
        Pipeline.Setup(renderer);
        renderer.Render(document);
        return writer.ToString();
    }

    private bool TryMediaId(string? url, out Guid id)
    {
        id = Guid.Empty;
        var value = url?.Trim() ?? string.Empty;
        return rules.ImagePath.IsMatch(value) && Guid.TryParse(value[(value.LastIndexOf('/') + 1)..], out id);
    }

    /// <summary>The address of a link: http, https, mailto, an absolute path with one slash, or a fragment or query (SD2).</summary>
    private bool IsSafeLink(string? url)
    {
        var value = url?.Trim() ?? string.Empty;
        if (value.Length == 0 || HasForbiddenCharacter(value) || value.StartsWith("//", StringComparison.Ordinal))
        {
            return false;
        }

        if (value[0] is '#' or '?' or '/')
        {
            return true;
        }

        return Uri.TryCreate(value, UriKind.Absolute, out var uri) && rules.LinkSchemes.Contains(uri.Scheme);
    }

    private static bool HasForbiddenCharacter(string value) => value.Any(c => c <= 0x1f || c == 0x7f || c == '\\');

    private static Dictionary<string, string>? ParseAttributes(string text)
    {
        var attributes = new Dictionary<string, string>(StringComparer.Ordinal);
        var inner = text.Trim();
        if (inner.Length == 0)
        {
            return attributes;
        }

        inner = inner[1..^1];
        var position = 0;
        while (position < inner.Length)
        {
            var match = AttributePattern().Match(inner, position);
            if (!match.Success || match.Index != position || !attributes.TryAdd(match.Groups[1].Value, match.Groups[2].Value))
            {
                return null;
            }

            position += match.Length;
        }

        return attributes;
    }

    private static string Unwrap(string html)
    {
        var trimmed = html.Trim();
        return trimmed.StartsWith("<p>", StringComparison.Ordinal) && trimmed.EndsWith("</p>", StringComparison.Ordinal)
            && trimmed.IndexOf("<p>", 1, StringComparison.Ordinal) < 0
            ? trimmed[3..^4]
            : trimmed;
    }

    [GeneratedRegex(@"^ {0,3}(?:`{3,}|~{3,})")]
    private static partial Regex CodeFence();

    [GeneratedRegex(@"^:::([A-Za-z][A-Za-z0-9_-]*)(\{.*\})?[ \t]*$")]
    private static partial Regex OpenFence();

    [GeneratedRegex(@"^:::[ \t]*$")]
    private static partial Regex CloseFence();

    [GeneratedRegex(@"\G\s*([a-z][a-z0-9-]*)=""([^""]*)""\s*")]
    private static partial Regex AttributePattern();

    private sealed record Component(string Name, string Attributes, int Line)
    {
        public List<string> Body { get; } = [];
    }
}
