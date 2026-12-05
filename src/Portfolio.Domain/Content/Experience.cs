namespace Portfolio.Domain.Content;

public enum ExperienceKind
{
    Work,
    Education,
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
        DisplayOrder = ContentRules.DisplayOrder(draft.DisplayOrder);
    }

    public ExperienceKind Kind { get; private set; }

    public LocalizedText Organization { get; private set; } = LocalizedText.Empty;

    public LocalizedText Role { get; private set; } = LocalizedText.Empty;

    public DateOnly StartMonth { get; private set; }

    public DateOnly? EndMonth { get; private set; }

    public LocalizedText Description { get; private set; } = LocalizedText.Empty;

    public IReadOnlyList<LocalizedText> Achievements { get; private set; } = [];

    public int DisplayOrder { get; private set; }

    public static Experience Create(ExperienceDraft draft) => new(draft);

    /// <summary>For fixed sample identifiers.</summary>
    public static Experience Create(Guid id, ExperienceDraft draft) => new(draft) { Id = id };

    private static DateOnly FirstDay(DateOnly month) => new(month.Year, month.Month, 1);
}
