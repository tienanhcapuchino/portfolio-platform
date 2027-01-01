namespace Portfolio.Domain.Content;

/// <summary>
/// What the redesigned public site (U15, v7) shows about the person besides the profile text: the role line of the hero, the line that says what
/// the person is open to and where, the two lines of the name on the CV and the bars of the route map on the home page. One JSON document of the profile.
/// </summary>
public sealed record ProfileShowcase
{
    public const int RoleLineMaxLength = 120;
    public const int AvailabilityLineMaxLength = 120;
    public const int NameLineMaxLength = 40;
    public const int MaxNameLines = 3;
    public const int MaxBars = 16;
    public const int LabelMaxLength = 60;
    public const int MaxLane = 5;

    public LocalizedText HeroRoleLine { get; init; } = LocalizedText.Empty;

    /// <summary>One plain line under the role (lot 19): what the person is open to and where. Empty prints nothing.</summary>
    public LocalizedText AvailabilityLine { get; init; } = LocalizedText.Empty;

    /// <summary>The name broken into the lines of the CV head, for example "Nguyễn Hữu" and "Tiến Anh".</summary>
    public IReadOnlyList<string> CvNameLines { get; init; } = [];

    public IReadOnlyList<RouteBar> RouteMap { get; init; } = [];

    public ProfileShowcase Normalized() => this with
    {
        HeroRoleLine = HeroRoleLine ?? LocalizedText.Empty,
        AvailabilityLine = AvailabilityLine ?? LocalizedText.Empty,
        CvNameLines = (CvNameLines ?? []).Where(line => line is not null).ToList(),
        RouteMap = (RouteMap ?? []).Where(bar => bar is not null).Select(bar => bar with { Label = bar.Label ?? LocalizedText.Empty }).ToList(),
    };

    public ProfileShowcase ForLanguages(bool vietnamese, bool english)
    {
        LocalizedText Pick(LocalizedText text) => new(vietnamese ? text.Vi : null, english ? text.En : null);
        var clean = Normalized();
        return clean with
        {
            HeroRoleLine = Pick(clean.HeroRoleLine),
            AvailabilityLine = Pick(clean.AvailabilityLine),
            RouteMap = clean.RouteMap.Select(bar => bar with { Label = Pick(bar.Label) }).ToList(),
        };
    }

    public static List<ContentIssue> Validate(ProfileShowcase? showcase, string field)
    {
        var issues = new List<ContentIssue>();
        if (showcase is null)
        {
            return issues;
        }

        ContentChecks.Length(issues, $"{field}.heroRoleLine", showcase.HeroRoleLine, RoleLineMaxLength);
        var availability = showcase.AvailabilityLine;
        ContentChecks.Length(issues, $"{field}.availabilityLine", availability, AvailabilityLineMaxLength);
        // One line of plain text: a line break or another control character is refused.
        if (availability?.Vi?.Any(char.IsControl) == true)
        {
            issues.Add(new ContentIssue($"{field}.availabilityLine", ContentIssue.Invalid, ContentLanguage.Vi));
        }

        if (availability?.En?.Any(char.IsControl) == true)
        {
            issues.Add(new ContentIssue($"{field}.availabilityLine", ContentIssue.Invalid, ContentLanguage.En));
        }

        var lines = showcase.CvNameLines ?? [];
        if (lines.Count > MaxNameLines)
        {
            issues.Add(new ContentIssue($"{field}.cvNameLines", ContentIssue.TooLong));
        }

        for (var index = 0; index < lines.Count; index++)
        {
            ProjectShowcase.Plain(issues, $"{field}.cvNameLines[{index}]", lines[index], NameLineMaxLength);
        }

        var bars = showcase.RouteMap ?? [];
        if (bars.Count > MaxBars)
        {
            issues.Add(new ContentIssue($"{field}.routeMap", ContentIssue.TooLong));
        }

        for (var index = 0; index < bars.Count; index++)
        {
            var bar = bars[index];
            var path = $"{field}.routeMap[{index}]";
            if (bar is null)
            {
                issues.Add(new ContentIssue(path, ContentIssue.Invalid));
                continue;
            }

            if (bar.Lane < 0 || bar.Lane > MaxLane)
            {
                issues.Add(new ContentIssue($"{path}.lane", ContentIssue.Invalid));
            }

            if (bar.Kind is not ("ft" or "fl"))
            {
                issues.Add(new ContentIssue($"{path}.kind", ContentIssue.Invalid));
            }

            if (!ValidMonth(bar.FromYear, bar.FromMonth) || !ValidMonth(bar.ToYear, bar.ToMonth)
                || bar.FromYear * 12 + bar.FromMonth > bar.ToYear * 12 + bar.ToMonth)
            {
                issues.Add(new ContentIssue($"{path}.period", ContentIssue.Invalid));
            }

            if ((bar.Label ?? LocalizedText.Empty).IsEmpty)
            {
                issues.Add(new ContentIssue($"{path}.label", ContentIssue.MissingField));
            }

            ContentChecks.Length(issues, $"{path}.label", bar.Label, LabelMaxLength);
        }

        return issues;
    }

    private static bool ValidMonth(int year, int month) => year is >= 1990 and <= 2100 && month is >= 1 and <= 12;
}

/// <summary>One bar of the route map: a job or a freelance piece of work on a lane, from a month to a month.</summary>
public sealed record RouteBar
{
    public int Lane { get; init; }

    public int FromYear { get; init; }

    public int FromMonth { get; init; }

    public int ToYear { get; init; }

    public int ToMonth { get; init; }

    public LocalizedText Label { get; init; } = LocalizedText.Empty;

    /// <summary><c>ft</c> for a full-time job, <c>fl</c> for freelance.</summary>
    public string Kind { get; init; } = "ft";

    /// <summary>The bar of the job that goes on.</summary>
    public bool Now { get; init; }

    /// <summary>The bar is too short for its label, which stands beside it.</summary>
    public bool Short { get; init; }

    /// <summary>The bar ends with the arrow of a piece of work that goes on.</summary>
    public bool End { get; init; }
}
