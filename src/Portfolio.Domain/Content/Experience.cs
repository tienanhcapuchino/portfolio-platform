namespace Portfolio.Domain.Content;

public enum ExperienceKind
{
    Work,
    Education,
    /// <summary>Self-employed work for clients; it has its own lane in the route map of the home page (U15).</summary>
    Freelance,
}

public sealed record ExperienceDraft(
    ExperienceKind Kind,
    LocalizedText Organization,
    LocalizedText Role,
    DateOnly StartMonth,
    int DisplayOrder)
{
    /// <summary>Null means "until now".</summary>
    public DateOnly? EndMonth { get; init; }

    public LocalizedText? Description { get; init; }

    public IReadOnlyList<LocalizedText> Achievements { get; init; } = [];

    /// <summary>When true the site and the CV leave the dates of the entry out (a job done now and then, for one); the months are still stored and sort the list.</summary>
    public bool HideDates { get; init; }
}

/// <summary>A work or education entry. Months are held as the first day of the month.</summary>
public sealed class Experience : ContentEntity
{
    public const int NameMaxLength = 160;
    public const int DescriptionMaxLength = 5_000;
    public const int AchievementMaxLength = 500;

    private Experience()
    {
    }

    private Experience(ExperienceDraft draft)
    {
        Kind = Enum.IsDefined(draft.Kind) ? draft.Kind : throw new ContentValidationException("kind", "is not a known kind");
        Organization = ContentRules.Localized(draft.Organization, NameMaxLength, "organization", required: true);
        Role = ContentRules.Localized(draft.Role, NameMaxLength, "role", required: true);
        StartMonth = FirstDay(draft.StartMonth);
        EndMonth = draft.EndMonth is { } end ? FirstDay(end) : null;
        if (EndMonth < StartMonth)
        {
            throw new ContentValidationException("endMonth", "is before startMonth");
        }

        Description = ContentRules.Localized(draft.Description, DescriptionMaxLength, "description");
        // The stored order is the display order.
        Achievements = draft.Achievements
            .Select(item => ContentRules.Localized(item, AchievementMaxLength, "achievements", required: true))
            .ToList();
        HideDates = draft.HideDates;
        DisplayOrder = ContentRules.DisplayOrder(draft.DisplayOrder);
    }

    public ExperienceKind Kind { get; private set; }

    public LocalizedText Organization { get; private set; } = LocalizedText.Empty;

    public LocalizedText Role { get; private set; } = LocalizedText.Empty;

    public DateOnly StartMonth { get; private set; }

    public DateOnly? EndMonth { get; private set; }

    public LocalizedText Description { get; private set; } = LocalizedText.Empty;

    public IReadOnlyList<LocalizedText> Achievements { get; private set; } = [];

    public bool HideDates { get; private set; }

    public int DisplayOrder { get; private set; }

    public static Experience Create(ExperienceDraft draft) => new(draft);

    /// <summary>The save rules of U6 (BR6.1): both languages for the required text, the limits, and an end month not before the start.</summary>
    public static List<ContentIssue> Validate(ExperienceDraft draft)
    {
        ArgumentNullException.ThrowIfNull(draft);
        var issues = new List<ContentIssue>();
        if (!Enum.IsDefined(draft.Kind))
        {
            issues.Add(new ContentIssue("kind", ContentIssue.Invalid));
        }

        ContentChecks.BothLanguages(issues, "organization", draft.Organization, NameMaxLength);
        ContentChecks.BothLanguages(issues, "role", draft.Role, NameMaxLength);
        ContentChecks.Length(issues, "description", draft.Description, DescriptionMaxLength);
        foreach (var achievement in draft.Achievements)
        {
            ContentChecks.BothLanguages(issues, "achievements", achievement, AchievementMaxLength);
        }

        if (draft.EndMonth is { } end && FirstDay(end) < FirstDay(draft.StartMonth))
        {
            issues.Add(new ContentIssue("endMonth", ContentIssue.Invalid));
        }

        return issues;
    }

    /// <summary>Saves the entry and raises the version by one; the position is not touched. Nothing changes when an issue is returned.</summary>
    public IReadOnlyList<ContentIssue> Update(ExperienceDraft draft)
    {
        var issues = Validate(draft);
        if (issues.Count > 0)
        {
            return issues;
        }

        Kind = draft.Kind;
        Organization = draft.Organization;
        Role = draft.Role;
        StartMonth = FirstDay(draft.StartMonth);
        EndMonth = draft.EndMonth is { } end ? FirstDay(end) : null;
        Description = draft.Description ?? LocalizedText.Empty;
        Achievements = draft.Achievements.ToList();
        HideDates = draft.HideDates;
        NextVersion();
        return [];
    }

    /// <summary>Moves the entry to a position of the list (BR6.4) and raises its version.</summary>
    public void MoveTo(int position)
    {
        DisplayOrder = ContentRules.DisplayOrder(position);
        NextVersion();
    }

    /// <summary>For fixed sample identifiers.</summary>
    public static Experience Create(Guid id, ExperienceDraft draft) => new(draft) { Id = id };

    private static DateOnly FirstDay(DateOnly month) => new(month.Year, month.Month, 1);
}
