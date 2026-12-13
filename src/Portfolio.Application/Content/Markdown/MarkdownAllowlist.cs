using System.Text.Json;
using System.Text.RegularExpressions;

namespace Portfolio.Application.Content.Markdown;

/// <summary>One attribute of a component, as the shared allowlist describes it.</summary>
public sealed record ComponentAttribute(string Name, bool Required, string Kind, int MaxLength = 0);

public sealed record ComponentRule(string Tag, IReadOnlyList<ComponentAttribute> Attributes);

/// <summary>
/// The list of what the Markdown of the site may contain: <c>contracts/markdown/allowlist.json</c>, embedded in this assembly and
/// imported by the public site, so both sides work from one file (BR4.1).
/// </summary>
public sealed class MarkdownAllowlist
{
    private const string ResourceName = "Portfolio.Markdown.allowlist.json";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private MarkdownAllowlist(Document document)
    {
        LinkSchemes = document.LinkSchemes.ToHashSet(StringComparer.OrdinalIgnoreCase);
        ImagePath = new Regex(document.ImagePathPattern, RegexOptions.CultureInvariant | RegexOptions.Compiled, TimeSpan.FromSeconds(1));
        MaxFieldLength = document.MaxFieldLength;
        Components = document.Components.ToDictionary(pair => pair.Key, pair => pair.Value, StringComparer.Ordinal);
    }

    public static MarkdownAllowlist Default { get; } = Load();

    public IReadOnlySet<string> LinkSchemes { get; }

    public Regex ImagePath { get; }

    public int MaxFieldLength { get; }

    public IReadOnlyDictionary<string, ComponentRule> Components { get; }

    private static MarkdownAllowlist Load()
    {
        using var stream = typeof(MarkdownAllowlist).Assembly.GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException("The Markdown allowlist is not embedded in the assembly.");
        var document = JsonSerializer.Deserialize<Document>(stream, JsonOptions)
            ?? throw new InvalidOperationException("The Markdown allowlist is empty.");
        return new MarkdownAllowlist(document);
    }

    private sealed record Document(
        IReadOnlyList<string> LinkSchemes,
        string ImagePathPattern,
        int MaxFieldLength,
        Dictionary<string, ComponentRule> Components);
}
