namespace Portfolio.Domain.Content;

public sealed record SkillDraft(LocalizedText Name, LocalizedText Group, int DisplayOrder);

/// <summary>A skill in a group. The display order runs over all skills, not per group.</summary>
public sealed class Skill : ContentEntity
{
    public const int NameMaxLength = 80;

    private Skill()
    {
    }

    private Skill(SkillDraft draft)
    {
        Name = ContentRules.Localized(draft.Name, NameMaxLength, "name", required: true);
        Group = ContentRules.Localized(draft.Group, NameMaxLength, "group", required: true);
        DisplayOrder = ContentRules.DisplayOrder(draft.DisplayOrder);
    }

    public LocalizedText Name { get; private set; } = LocalizedText.Empty;

    public LocalizedText Group { get; private set; } = LocalizedText.Empty;

    public int DisplayOrder { get; private set; }

    public static Skill Create(SkillDraft draft) => new(draft);

    /// <summary>The save rules of U6 (BR7.1): name and group in both languages, at most 80 characters each.</summary>
    public static List<ContentIssue> Validate(SkillDraft draft)
    {
        ArgumentNullException.ThrowIfNull(draft);
        var issues = new List<ContentIssue>();
        ContentChecks.BothLanguages(issues, "name", draft.Name, NameMaxLength);
        ContentChecks.BothLanguages(issues, "group", draft.Group, NameMaxLength);
        return issues;
    }

    /// <summary>Saves the skill and raises the version by one; the position is not touched.</summary>
    public IReadOnlyList<ContentIssue> Update(SkillDraft draft)
    {
        var issues = Validate(draft);
        if (issues.Count > 0)
        {
            return issues;
        }

        Name = draft.Name;
        Group = draft.Group;
        NextVersion();
        return [];
    }

    /// <summary>For fixed sample identifiers.</summary>
    public static Skill Create(Guid id, SkillDraft draft) => new(draft) { Id = id };
}
