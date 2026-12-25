namespace Portfolio.Domain.Content;

/// <summary>
/// What the redesigned public site (U15, v7) shows about a project besides its text: the short name of the timeline and the lists, the
/// one line of the project cards, the departure board of the cover picture, the diagram of the home case and the figure of the band
/// under the hero. Stored as one JSON document of the project, so it grows without a column for each. Every text is plain text.
/// </summary>
public sealed record ProjectShowcase
{
    public const int ShortNameMaxLength = 40;
    public const int OneLinerMaxLength = 200;
    public const int BoardMaxLength = 30;
    public const int ProofValueMaxLength = 12;
    public const int ProofTextMaxLength = 80;

    /// <summary>The diagrams the home page draws for a case, copied from the prototype.</summary>
    public static readonly IReadOnlyList<string> CaseFigures = ["mqtt", "nvr", "factory"];

    /// <summary>The status words of a project: in service, or delivered.</summary>
    public static readonly IReadOnlyList<string> Statuses = ["live", "done"];

    /// <summary>The pre-drawn pictures of the project list, used when the project has no cover image.</summary>
    public static readonly IReadOnlyList<string> Pictures = ["portfolio", "factory", "nvr", "qc", "cabinet", "nhg", "curricula"];

    /// <summary>The name the timeline and the lists write, per language; without one the site writes the title.</summary>
    public LocalizedText ShortName { get; init; } = LocalizedText.Empty;

    /// <summary>One of <see cref="Statuses"/>; the site writes "In service" or "Delivered" from it.</summary>
    public string Status { get; init; } = "live";

    /// <summary>One of <see cref="Pictures"/>; empty draws none.</summary>
    public string? Picture { get; init; }

    /// <summary>The place of the project among the three big cards of the project page, 1 to 3; null when it is not one of them.</summary>
    public int? FeaturedOrder { get; init; }

    /// <summary>The place of the project among the three cases of the home page, 1 to 3; null when it is not one of them.</summary>
    public int? HomeCaseOrder { get; init; }

    public LocalizedText OneLiner { get; init; } = LocalizedText.Empty;

    /// <summary>One of <see cref="CaseFigures"/>; empty means the home shows the cover image of the project instead.</summary>
    public string? CaseFigure { get; init; }

    /// <summary>The figure of the band under the hero; null when the project has none.</summary>
    public ProofBand? Proof { get; init; }

    /// <summary>The two lines of the departure board drawn on a project that has no cover image.</summary>
    public DepartureBoard? Board { get; init; }

    public ProjectShowcase Normalized() => this with
    {
        ShortName = ShortName ?? LocalizedText.Empty,
        OneLiner = OneLiner ?? LocalizedText.Empty,
        Proof = Proof is null ? null : Proof with { Value = Proof.Value ?? string.Empty, Label = Proof.Label ?? LocalizedText.Empty, Name = Proof.Name ?? LocalizedText.Empty },
        Board = Board is null ? null : Board with { Title = Board.Title ?? string.Empty, Where = Board.Where ?? string.Empty },
    };

    /// <summary>A language that is not public is empty in every text, like every other bilingual field.</summary>
    public ProjectShowcase ForLanguages(bool vietnamese, bool english)
    {
        LocalizedText Pick(LocalizedText text) => new(vietnamese ? text.Vi : null, english ? text.En : null);
        var clean = Normalized();
        return clean with
        {
            ShortName = Pick(clean.ShortName),
            OneLiner = Pick(clean.OneLiner),
            Proof = clean.Proof is null ? null : clean.Proof with { Label = Pick(clean.Proof.Label), Name = Pick(clean.Proof.Name) },
        };
    }

    public static List<ContentIssue> Validate(ProjectShowcase? showcase, string field)
    {
        var issues = new List<ContentIssue>();
        if (showcase is null)
        {
            return issues;
        }

        ContentChecks.Length(issues, $"{field}.shortName", showcase.ShortName, ShortNameMaxLength);
        NoControlCharacters(issues, $"{field}.shortName", showcase.ShortName);
        ContentChecks.Length(issues, $"{field}.oneLiner", showcase.OneLiner, OneLinerMaxLength);
        if (!Statuses.Contains(showcase.Status ?? string.Empty))
        {
            issues.Add(new ContentIssue($"{field}.status", ContentIssue.Invalid));
        }

        if (!string.IsNullOrEmpty(showcase.Picture) && !Pictures.Contains(showcase.Picture))
        {
            issues.Add(new ContentIssue($"{field}.picture", ContentIssue.Invalid));
        }

        if (showcase.FeaturedOrder is < 1 or > 3)
        {
            issues.Add(new ContentIssue($"{field}.featuredOrder", ContentIssue.Invalid));
        }

        if (showcase.HomeCaseOrder is < 1 or > 3)
        {
            issues.Add(new ContentIssue($"{field}.homeCaseOrder", ContentIssue.Invalid));
        }

        if (!string.IsNullOrEmpty(showcase.CaseFigure) && !CaseFigures.Contains(showcase.CaseFigure))
        {
            issues.Add(new ContentIssue($"{field}.caseFigure", ContentIssue.Invalid));
        }

        if (showcase.Proof is { } proof)
        {
            if (proof.Order is < 1 or > 4)
            {
                issues.Add(new ContentIssue($"{field}.proof.order", ContentIssue.Invalid));
            }

            Plain(issues, $"{field}.proof.value", proof.Value, ProofValueMaxLength);
            ContentChecks.Length(issues, $"{field}.proof.label", proof.Label, ProofTextMaxLength);
            ContentChecks.Length(issues, $"{field}.proof.name", proof.Name, ProofTextMaxLength);
        }

        if (showcase.Board is { } board)
        {
            Plain(issues, $"{field}.board.title", board.Title, BoardMaxLength);
            Plain(issues, $"{field}.board.where", board.Where, BoardMaxLength);
        }

        return issues;
    }

    private static void NoControlCharacters(List<ContentIssue> issues, string field, LocalizedText? text)
    {
        if (text?.Vi?.Any(char.IsControl) == true)
        {
            issues.Add(new ContentIssue(field, ContentIssue.Invalid, ContentLanguage.Vi));
        }

        if (text?.En?.Any(char.IsControl) == true)
        {
            issues.Add(new ContentIssue(field, ContentIssue.Invalid, ContentLanguage.En));
        }
    }

    internal static void Plain(List<ContentIssue> issues, string field, string? value, int max)
    {
        if (value is null)
        {
            return;
        }

        if (value.Length > max)
        {
            issues.Add(new ContentIssue(field, ContentIssue.TooLong));
        }
        else if (value.Any(char.IsControl))
        {
            issues.Add(new ContentIssue(field, ContentIssue.Invalid));
        }
    }
}

/// <summary>A figure of the band under the hero: a big number, a line that says what it counts and the project it comes from.</summary>
public sealed record ProofBand
{
    /// <summary>The place in the band, 1 to 4, from the left.</summary>
    public int Order { get; init; }

    public string Value { get; init; } = string.Empty;

    public LocalizedText Label { get; init; } = LocalizedText.Empty;

    public LocalizedText Name { get; init; } = LocalizedText.Empty;
}

public sealed record DepartureBoard
{
    public string Title { get; init; } = string.Empty;

    public string Where { get; init; } = string.Empty;
}
