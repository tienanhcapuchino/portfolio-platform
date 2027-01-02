using Portfolio.Domain.Common;

namespace Portfolio.Domain.Content;

/// <summary>
/// A named set of CV colours the owner keeps (U12). A layout copies the colours, never the set, so removing a set changes no CV.
/// </summary>
public sealed class CvPalette : IAuditable
{
    public const int MaxNameLength = 40;

    private CvPalette()
    {
    }

    public Guid Id { get; private set; }

    public string Name { get; private set; } = null!;

    public CvColors Colors { get; private set; } = null!;

    public int Version { get; private set; } = 1;

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    /// <summary>
    /// The sets of the two templates. They live in code, so a CV can be drawn with an empty database; they cannot be changed
    /// or removed.
    /// </summary>
    public static IReadOnlyList<BuiltinCvPalette> Builtins { get; } =
    [
        new(new Guid("0d7c6f0e-9a51-4c3e-9b8a-000000000001"), "Classic xám", CvTemplate.Classic),
        new(new Guid("0d7c6f0e-9a51-4c3e-9b8a-000000000002"), "Navy công sở", CvTemplate.Professional),
    ];

    public static CvPalette Create(string name, CvColors colors) =>
        new() { Id = Guid.CreateVersion7(), Name = name, Colors = colors };

    public void Change(string name, CvColors colors)
    {
        Name = name;
        Colors = colors;
        Version++;
    }

    /// <summary>Every rule the name and the colours break. That the name is free is the caller's to check.</summary>
    public static IReadOnlyList<ContentIssue> Validate(string name, CvColors? colors)
    {
        var issues = new List<ContentIssue>();
        if (name.Length == 0)
        {
            issues.Add(new ContentIssue("name", ContentIssue.MissingField));
        }
        else if (name.Length > MaxNameLength)
        {
            issues.Add(new ContentIssue("name", ContentIssue.TooLong));
        }

        if (colors is null)
        {
            issues.Add(new ContentIssue("colors", ContentIssue.Invalid));
        }
        else
        {
            issues.AddRange(colors.Validate());
        }

        return issues;
    }
}

public sealed record BuiltinCvPalette(Guid Id, string Name, CvTemplate Template)
{
    public CvColors Colors => CvLayout.Preset(Template).Colors;
}
