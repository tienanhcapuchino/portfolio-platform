using System.Reflection;

namespace Portfolio.UnitTests.Architecture;

/// <summary>
/// The layering of the api is a rule of the build, not only a habit: Domain depends on nothing but the
/// framework, Application only on Domain, Infrastructure on those two, and the api project composes them.
/// These tests read the references of the compiled assemblies, so a project reference or a package added
/// in the wrong layer fails here (the api project is the composition root and may reference everything).
/// </summary>
[Trait("Unit", "hotfix-portfolio-review")]
public sealed class LayeringTests
{
    private const string Domain = "Portfolio.Domain";
    private const string Application = "Portfolio.Application";
    private const string Infrastructure = "Portfolio.Infrastructure";
    private const string Api = "Portfolio.Api";

    // Packages that belong to a technology choice, not to the rules of the application.
    private static readonly string[] TechnologyPrefixes =
    [
        "Microsoft.AspNetCore",
        "Microsoft.EntityFrameworkCore",
        "Npgsql",
        "EFCore",
        "Serilog",
        "AWSSDK",
        "SkiaSharp",
        "QuestPDF",
    ];

    [Fact]
    public void Domain_depends_on_nothing_but_the_framework()
    {
        var outside = ReferencedNames(Domain).Where(name => !IsFramework(name)).ToList();

        Assert.Empty(outside);
    }

    [Fact]
    public void Application_depends_only_on_Domain_and_no_technology_package()
    {
        var offending = ReferencedNames(Application)
            .Where(name => (IsPortfolio(name) && name != Domain)
                || TechnologyPrefixes.Any(prefix => name.StartsWith(prefix, StringComparison.Ordinal)))
            .ToList();

        Assert.Empty(offending);
    }

    [Fact]
    public void Infrastructure_does_not_depend_on_the_api()
    {
        var offending = ReferencedNames(Infrastructure)
            .Where(name => name == Api || name.StartsWith(Api + ".", StringComparison.Ordinal))
            .ToList();

        Assert.Empty(offending);
    }

    [Fact]
    public void Infrastructure_uses_Application_and_Domain_as_the_only_inner_layers()
    {
        var inner = ReferencedNames(Infrastructure).Where(IsPortfolio).Order(StringComparer.Ordinal).ToList();

        Assert.Equal(new[] { Application, Domain }, inner);
    }

    private static IEnumerable<string> ReferencedNames(string assemblyName) =>
        Assembly.Load(assemblyName)
            .GetReferencedAssemblies()
            .Select(reference => reference.Name ?? string.Empty)
            .Where(name => name.Length > 0);

    private static bool IsFramework(string name) =>
        name == "mscorlib"
        || name == "netstandard"
        || name == "System"
        || name.StartsWith("System.", StringComparison.Ordinal);

    private static bool IsPortfolio(string name) =>
        name.StartsWith("Portfolio.", StringComparison.Ordinal);
}
