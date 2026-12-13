using System.Diagnostics;
using System.Text.Json;
using System.Text.RegularExpressions;
using Portfolio.Application.Content.Markdown;

namespace Portfolio.UnitTests.AdminContent.Markdown;

/// <summary>
/// The shared samples of <c>contracts/markdown</c> (BR4.1): the Content API and the site must give the same HTML for the same text.
/// The web side runs the same files in <c>src/__tests__/u6-admin-content/markdown</c>.
/// </summary>
[Trait("Unit", "u6-admin-content")]
public sealed partial class MarkdownSampleTests
{
    private static readonly MarkdownRenderer Renderer = new();

    public static TheoryData<string> Samples()
    {
        var data = new TheoryData<string>();
        foreach (var file in Directory.GetFiles(SamplesDirectory(), "*.md").OrderBy(name => name, StringComparer.Ordinal))
        {
            data.Add(Path.GetFileNameWithoutExtension(file));
        }

        return data;
    }

    [Theory]
    [MemberData(nameof(Samples))]
    public void A_sample_renders_to_its_expected_html_and_reports_its_expected_errors(string name)
    {
        var directory = SamplesDirectory();
        var result = Renderer.Render(File.ReadAllText(Path.Combine(directory, $"{name}.md")));
        var errorsFile = Path.Combine(directory, $"{name}.errors.json");
        var expectedErrors = File.Exists(errorsFile)
            ? JsonSerializer.Deserialize<ErrorsFile>(File.ReadAllText(errorsFile), new JsonSerializerOptions(JsonSerializerDefaults.Web))!
            : new ErrorsFile(true, []);

        Assert.Equal(
            expectedErrors.Errors.Select(error => (error.Code, error.Line, error.Column, error.Component)),
            result.Errors.Select(error => (error.Code, error.Line, error.Column, error.Component)));
        if (expectedErrors.CompareHtml)
        {
            Assert.Equal(Normalize(File.ReadAllText(Path.Combine(directory, $"{name}.expected.html"))), Normalize(result.Html));
        }
    }

    [Fact]
    public void An_image_of_the_library_is_listed_for_the_usage_of_the_item()
    {
        var result = Renderer.Render("![a](/media/0b9c1f3e-6a2d-4c58-9d11-7e3a5b8f2c40)\n\n:::figure{src=\"/media/11111111-2222-4333-8444-555555555555\"}\nc\n:::");

        Assert.True(result.IsValid);
        Assert.Equal(
            [Guid.Parse("0b9c1f3e-6a2d-4c58-9d11-7e3a5b8f2c40"), Guid.Parse("11111111-2222-4333-8444-555555555555")],
            result.MediaIds);
    }

    [Fact]
    public void A_figure_without_a_source_and_a_note_with_an_attribute_are_errors_with_their_place()
    {
        var result = Renderer.Render("text\n\n:::figure\ncap\n:::\n\n:::note{color=\"red\"}\nx\n:::");

        Assert.Equal(
            [("invalid_attribute", 3, "figure.src"), ("invalid_attribute", 7, "note.color")],
            result.Errors.Select(error => (error.Code, error.Line, error.Component)));
    }

    [Fact]
    public void A_stray_closing_fence_and_an_empty_text_are_handled()
    {
        Assert.Equal(MarkdownError.ComponentNotAllowed, Assert.Single(Renderer.Render("a\n:::\n").Errors).Code);
        Assert.Equal(string.Empty, Renderer.Render("  ").Html);
        Assert.True(Renderer.Render(null).IsValid);
    }

    [Fact]
    public void An_image_with_a_dangerous_address_is_an_error_and_not_in_the_html()
    {
        var result = Renderer.Render("![x](data:image/png;base64,AAAA) ![y](//cdn.test/a.png) ![z](/media/not-a-guid)");

        Assert.Equal(3, result.Errors.Count);
        Assert.DoesNotContain("<img", result.Html, StringComparison.Ordinal);
    }

    [Fact]
    public void A_text_of_100000_characters_renders_within_the_300_ms_budget_at_the_95th_percentile()
    {
        var paragraph = "Lorem *ipsum* dolor **sit** amet, [link](https://example.com) consectetur `code` adipiscing elit.\n\n";
        var text = string.Concat(Enumerable.Repeat(paragraph, 100_000 / paragraph.Length)) + "| a | b |\n| - | - |\n| 1 | 2 |\n";
        Renderer.Render(text);
        var durations = new List<double>();
        for (var run = 0; run < 20; run++)
        {
            var started = Stopwatch.GetTimestamp();
            Renderer.Render(text);
            durations.Add(Stopwatch.GetElapsedTime(started).TotalMilliseconds);
        }

        durations.Sort();
        Assert.True(durations[18] <= 300, $"p95 was {durations[18]:F0} ms");
    }

    private static string SamplesDirectory()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !Directory.Exists(Path.Combine(directory.FullName, "contracts", "markdown", "samples")))
        {
            directory = directory.Parent;
        }

        return Path.Combine(directory?.FullName ?? throw new InvalidOperationException("contracts/markdown/samples not found"), "contracts", "markdown", "samples");
    }

    /// <summary>The normal form both sides compare (see contracts/markdown/README.md).</summary>
    internal static string Normalize(string html)
    {
        var text = CodeLanguageSpan().Replace(html, string.Empty);
        text = LayoutTag().Replace(text, string.Empty);
        text = Tag().Replace(text, match =>
        {
            var closing = match.Groups[1].Value;
            var name = match.Groups[2].Value.ToLowerInvariant();
            if (closing.Length > 0)
            {
                return $"</{name}>";
            }

            var attributes = Attribute().Matches(match.Groups[3].Value)
                .Select(attribute => (Name: attribute.Groups[1].Value, Value: attribute.Groups[2].Value))
                .Where(attribute => attribute.Name is not ("tabindex" or "loading" or "decoding" or "rel" or "style")
                    && (attribute.Name != "class" || name == "code"))
                .OrderBy(attribute => attribute.Name, StringComparer.Ordinal)
                .Select(attribute => $" {attribute.Name}=\"{attribute.Value}\"");
            return $"<{name}{string.Concat(attributes)}>";
        });
        text = text.Replace("&quot;", "\"", StringComparison.Ordinal).Replace("&#x27;", "'", StringComparison.Ordinal).Replace("&#39;", "'", StringComparison.Ordinal);
        text = Whitespace().Replace(text, " ");
        text = BeforeClosing().Replace(text, "</");
        text = BetweenTags().Replace(text, "><");
        text = AroundBlock().Replace(text, "$1");
        return text.Trim();
    }

    [GeneratedRegex(@"<span class=""code-language"">[^<]*</span>")]
    private static partial Regex CodeLanguageSpan();

    [GeneratedRegex(@"</?(?:div|span)\b[^>]*>")]
    private static partial Regex LayoutTag();

    [GeneratedRegex(@"<(/?)([A-Za-z][A-Za-z0-9]*)([^>]*?)/?>")]
    private static partial Regex Tag();

    [GeneratedRegex(@"([A-Za-z][A-Za-z0-9-]*)=""([^""]*)""")]
    private static partial Regex Attribute();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Whitespace();

    [GeneratedRegex(@" </")]
    private static partial Regex BeforeClosing();

    [GeneratedRegex(@">\s+<")]
    private static partial Regex BetweenTags();

    [GeneratedRegex(@"(<(?:/?(?:p|ul|ol|li|h[1-6]|blockquote|pre|table|thead|tbody|tr|th|td|aside|figure|figcaption)|hr)>) ")]
    private static partial Regex AroundBlock();

    private sealed record ExpectedError(string Code, int Line, int Column, string? Component = null);

    private sealed record ErrorsFile(bool CompareHtml, IReadOnlyList<ExpectedError> Errors);
}
