using System.Text.Json;
using System.Text.Json.Serialization;

namespace Portfolio.Domain.Content;

/// <summary>An enum of the CV layout travels as its camel case name, never as a number.</summary>
public sealed class CvNameConverter<T>() : JsonStringEnumConverter<T>(JsonNamingPolicy.CamelCase, allowIntegerValues: false)
    where T : struct, Enum;

[JsonConverter(typeof(CvNameConverter<CvTemplate>))]
public enum CvTemplate
{
    Classic,
    Professional,
}

[JsonConverter(typeof(CvNameConverter<CvSectionId>))]
public enum CvSectionId
{
    Summary,
    Experience,
    Education,
    Projects,
    Skills,
}

[JsonConverter(typeof(CvNameConverter<CvProjectMode>))]
public enum CvProjectMode
{
    /// <summary>The order of the public site: the cases of the home page lead.</summary>
    Auto,

    /// <summary>The chosen projects are the cases, in the order of the choice; the others follow, short.</summary>
    Manual,
}

/// <summary>The colours of a CV, each as <c>#RRGGBB</c>.</summary>
public sealed record CvColors(string Heading, string Body, string Secondary, string Link, string Divider)
{
    /// <summary>The smallest contrast of a colour of text against the white page (WCAG AA).</summary>
    private const double MinContrast = 4.5;

    /// <summary>Each colour that is not <c>#RRGGBB</c>, and each colour of text that is too faint on white.</summary>
    public IEnumerable<ContentIssue> Validate() =>
        new[]
        {
            (Field: "colors.heading", Colour: Heading, IsText: true),
            (Field: "colors.body", Colour: Body, IsText: true),
            (Field: "colors.secondary", Colour: Secondary, IsText: true),
            (Field: "colors.link", Colour: Link, IsText: true),
            (Field: "colors.divider", Colour: Divider, IsText: false),
        }
        .Where(item => Luminance(item.Colour) is not { } luminance || (item.IsText && 1.05 / (luminance + 0.05) < MinContrast))
        .Select(item => new ContentIssue(item.Field, ContentIssue.Invalid));

    /// <summary>The relative luminance of <c>#RRGGBB</c>; null when the text is not such a colour.</summary>
    private static double? Luminance(string? colour)
    {
        if (colour is not { Length: 7 } || colour[0] != '#' || !colour.Skip(1).All(char.IsAsciiHexDigit))
        {
            return null;
        }

        double Channel(int start)
        {
            var value = Convert.ToInt32(colour.Substring(start, 2), 16) / 255.0;
            return value <= 0.04045 ? value / 12.92 : Math.Pow((value + 0.055) / 1.055, 2.4);
        }

        return (0.2126 * Channel(1)) + (0.7152 * Channel(3)) + (0.0722 * Channel(5));
    }
}

public sealed record CvSection(CvSectionId Id, bool Visible);

/// <summary>
/// How the CV of one language is laid out (U12). The page is white A4 with one column; font and sizes belong to the template.
/// </summary>
public sealed record CvLayout(
    int SchemaVersion,
    CvTemplate Template,
    CvColors Colors,
    IReadOnlyList<CvSection> Sections,
    CvProjectMode ProjectMode,
    IReadOnlyList<Guid> ProjectIds,
    bool IncludeFreelance)
{
    public const int CurrentSchemaVersion = 1;

    public const int MaxChosenProjects = 3;

    /// <summary>What a CV is made with until a layout is published: Classic, as it has always been.</summary>
    public static CvLayout Default { get; } = Preset(CvTemplate.Classic);

    /// <summary>
    /// What a stored layout that cannot be read stands for (written by a later release, or by hand): the rules refuse it, so it
    /// is never drawn, and the owner can save over it.
    /// </summary>
    public static CvLayout Unreadable { get; } = Default with { SchemaVersion = 0 };

    public static CvLayout Preset(CvTemplate template) => new(
        CurrentSchemaVersion,
        template,
        template == CvTemplate.Professional
            ? new CvColors("#1F3A5F", "#1A1A1A", "#4A5568", "#1D4ED8", "#1F3A5F")
            : new CvColors("#424242", "#000000", "#616161", "#1976D2", "#BDBDBD"),
        Enum.GetValues<CvSectionId>().Select(id => new CvSection(id, true)).ToList(),
        CvProjectMode.Auto,
        [],
        false);

    /// <summary>Whether every setting is equal, the lists item by item (a record compares a list by reference).</summary>
    public bool SameAs(CvLayout other) =>
        other is not null && JsonSerializer.Serialize(this) == JsonSerializer.Serialize(other);

    public bool Shows(CvSectionId id) => Sections.Any(section => section.Id == id && section.Visible);

    /// <summary>Every rule that the layout breaks; empty when it can be used.</summary>
    public IReadOnlyList<ContentIssue> Validate()
    {
        var issues = new List<ContentIssue>();
        void Refuse(string field) => issues.Add(new ContentIssue(field, ContentIssue.Invalid));

        if (SchemaVersion != CurrentSchemaVersion)
        {
            Refuse("schemaVersion");
        }

        if (!Enum.IsDefined(Template))
        {
            Refuse("template");
        }

        if (Colors is null)
        {
            Refuse("colors");
        }
        else
        {
            issues.AddRange(Colors.Validate());
        }

        if (Sections is null
            || Sections.Count != Enum.GetValues<CvSectionId>().Length
            || Sections.Any(section => section is null || !Enum.IsDefined(section.Id))
            || Sections.Select(section => section.Id).Distinct().Count() != Sections.Count
            || !Shows(CvSectionId.Experience))
        {
            Refuse("sections");
        }

        if (!Enum.IsDefined(ProjectMode))
        {
            Refuse("projectMode");
        }

        // The limits hold in both modes, so a stored list never grows; a manual choice also needs one project at least.
        if (ProjectIds is null
            || ProjectIds.Count > MaxChosenProjects
            || ProjectIds.Distinct().Count() != ProjectIds.Count
            || (ProjectMode == CvProjectMode.Manual && ProjectIds.Count == 0))
        {
            Refuse("projectIds");
        }

        return issues;
    }
}
