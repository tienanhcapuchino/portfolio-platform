using System.Reflection;
using System.Text.RegularExpressions;
using Portfolio.Application.Revalidation;

namespace Portfolio.UnitTests.Branding.Application;

/// <summary>NFR22.13: the tags the API announces and the tags the web accepts (<c>STATIC_TAGS</c>) are the same set, and both have <c>branding</c>.</summary>
[Trait("Unit", "u11-site-branding")]
public sealed partial class RevalidationTagContractTests
{
    private const string WebFile = "apps/web/src/lib/revalidation.ts";

    [Fact]
    public void The_web_accepts_exactly_the_tags_of_the_api()
    {
        var web = WebTags();
        var api = ApiTags();

        Assert.True(web.Count >= 7, "the tags of the web were not read from " + WebFile);
        Assert.Equal(api.Order(StringComparer.Ordinal), web.Order(StringComparer.Ordinal));
    }

    [Fact]
    public void Both_sides_have_the_branding_tag()
    {
        Assert.Equal("branding", RevalidationTags.Branding);
        Assert.Contains(RevalidationTags.Branding, WebTags());
        Assert.Contains(RevalidationTags.Branding, RevalidationTags.ForBrandingChange().Tags);
    }

    private static List<string> ApiTags() =>
        typeof(RevalidationTags)
            .GetFields(BindingFlags.Public | BindingFlags.Static | BindingFlags.FlattenHierarchy)
            .Where(field => field is { IsLiteral: true } && field.FieldType == typeof(string))
            .Select(field => (string)field.GetRawConstantValue()!)
            .ToList();

    private static List<string> WebTags()
    {
        var source = File.ReadAllText(Path.Combine(RepositoryRoot(), WebFile));
        var set = StaticTagsPattern().Match(source);
        Assert.True(set.Success, "STATIC_TAGS was not found in " + WebFile);
        return [.. QuotedPattern().Matches(set.Groups["items"].Value).Select(match => match.Groups[1].Value)];
    }

    private static string RepositoryRoot()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, WebFile)))
        {
            directory = directory.Parent;
        }

        return directory?.FullName ?? throw new InvalidOperationException(WebFile + " not found");
    }

    [GeneratedRegex(@"STATIC_TAGS[^=]*=\s*new Set\(\[(?<items>[^\]]*)\]\)")]
    private static partial Regex StaticTagsPattern();

    [GeneratedRegex(@"'([a-z]+)'")]
    private static partial Regex QuotedPattern();
}
