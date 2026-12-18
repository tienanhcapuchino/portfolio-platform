using System.Text.Json;
using Portfolio.Domain.Branding;

namespace Portfolio.UnitTests.Branding.Domain;

/// <summary>
/// The shared edge cases of <c>contracts/branding/placeholder-cases.json</c> (BR25.1, BR25.2): the API and the sites must agree on what
/// a copyright text accepts and on what it shows. The web side runs the same file.
/// </summary>
[Trait("Unit", "u11-site-branding")]
public sealed class PlaceholderCasesTests
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);

    public static TheoryData<string> Names()
    {
        var data = new TheoryData<string>();
        foreach (var name in Load().Cases.Select(item => item.Name))
        {
            data.Add(name);
        }

        return data;
    }

    [Fact]
    public void The_file_has_the_cases_and_names_are_unique()
    {
        var file = Load();

        Assert.True(file.Cases.Count >= 20);
        Assert.Equal(file.Cases.Count, file.Cases.Select(item => item.Name).Distinct(StringComparer.Ordinal).Count());
        Assert.Equal(BrandingRules.DefaultCopyrightTemplate, file.DefaultTemplate);
    }

    [Theory]
    [MemberData(nameof(Names))]
    public void A_case_is_accepted_or_refused_and_rendered_as_the_file_says(string name)
    {
        var file = Load();
        var item = file.Cases.Single(candidate => candidate.Name == name);

        var cleaned = BrandingRules.Clean(item.Template);
        var unknown = BrandingRules.FirstUnknownPlaceholder(cleaned);
        var issues = BrandingRules.Validate(BrandingDraft.Default with { CopyrightText = item.Template }, new Dictionary<Guid, ImageSize>());
        var rendered = BrandingRules.ReplacePlaceholders(item.Template, file.Year, item.SiteName ?? file.SiteName);

        Assert.Equal(item.UnknownPair, unknown);
        Assert.Equal(item.Valid, !issues.Any(issue => issue.Code == BrandingIssueCodes.UnknownPlaceholder));
        Assert.Equal(item.Rendered, rendered);
        if (!item.Valid)
        {
            Assert.Equal(item.UnknownPair, issues.Single(issue => issue.Code == BrandingIssueCodes.UnknownPlaceholder).Detail);
        }
    }

    private static CasesFile Load()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "contracts", "branding", "placeholder-cases.json")))
        {
            directory = directory.Parent;
        }

        var path = Path.Combine(
            directory?.FullName ?? throw new InvalidOperationException("contracts/branding/placeholder-cases.json not found"),
            "contracts",
            "branding",
            "placeholder-cases.json");
        return JsonSerializer.Deserialize<CasesFile>(File.ReadAllText(path), Options)!;
    }

    private sealed record CasesFile(int Year, string SiteName, string DefaultTemplate, List<Case> Cases);

    private sealed record Case(string Name, string? Template, string? SiteName, bool Valid, string? UnknownPair, string Rendered);
}
