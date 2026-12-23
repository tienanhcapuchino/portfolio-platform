namespace Portfolio.Domain.Content;

public sealed record ProfileDraft(LocalizedText FullName)
{
    public LocalizedText? Headline { get; init; }

    public LocalizedText? Summary { get; init; }

    public IReadOnlyList<ProfileLink> Links { get; init; } = [];

    public Guid? AvatarMediaId { get; init; }

    /// <summary>The positioning sentence, the h1 of the home page (U15). Null leaves what is stored; empty clears it.</summary>
    public LocalizedText? Statement { get; init; }

    /// <summary>The "outside work" list of the home page (U15). Null leaves what is stored; an empty list clears it.</summary>
    public IReadOnlyList<ProfileHobby>? Hobbies { get; init; }

    /// <summary>The hero role line, the CV name lines and the route map (U15, v7). Null leaves what is stored; a value replaces it as a whole.</summary>
    public ProfileShowcase? Showcase { get; init; }
}

/// <summary>The owner of the site. There is at most one.</summary>
public sealed class Profile : ContentEntity
{
    public const int FullNameMaxLength = 120;
    public const int HeadlineMaxLength = 200;
    public const int SummaryMaxLength = 5_000;
    public const int StatementMaxLength = 200;

    private Profile()
    {
    }

    private Profile(ProfileDraft draft)
    {
        FullName = ContentRules.Localized(draft.FullName, FullNameMaxLength, "fullName", required: true);
        Headline = ContentRules.Localized(draft.Headline, HeadlineMaxLength, "headline");
        Summary = ContentRules.Localized(draft.Summary, SummaryMaxLength, "summary");
        Links = ContentRules.Ordered(draft.Links, link => link.DisplayOrder, "links");
        AvatarMediaId = draft.AvatarMediaId;
        Statement = ContentRules.Localized(draft.Statement, StatementMaxLength, "statement");
        Hobbies = CheckedHobbies(draft.Hobbies);
        Showcase = draft.Showcase?.Normalized();
    }

    public LocalizedText FullName { get; private set; } = LocalizedText.Empty;

    public LocalizedText Headline { get; private set; } = LocalizedText.Empty;

    public LocalizedText Summary { get; private set; } = LocalizedText.Empty;

    public IReadOnlyList<ProfileLink> Links { get; private set; } = [];

    /// <summary>Refers to a media asset of a later Unit; there is no foreign key yet.</summary>
    public Guid? AvatarMediaId { get; private set; }

    /// <summary>The positioning sentence of the hero of the home page (U15); empty falls back to the headline in the site.</summary>
    public LocalizedText Statement { get; private set; } = LocalizedText.Empty;

    /// <summary>What the owner does outside work, in display order (U15).</summary>
    public IReadOnlyList<ProfileHobby> Hobbies { get; private set; } = [];

    /// <summary>What the redesigned site shows besides the text above (U15, v7); null means nothing of it is set yet.</summary>
    public ProfileShowcase? Showcase { get; private set; }

    public static Profile Create(ProfileDraft draft) => new(draft);

    /// <summary>The save rules of U6: a name in both languages (BR5.2), the limits, and no two links in one position (BR5.5).</summary>
    public static List<ContentIssue> Validate(ProfileDraft draft)
    {
        ArgumentNullException.ThrowIfNull(draft);
        var issues = new List<ContentIssue>();
        ContentChecks.BothLanguages(issues, "fullName", draft.FullName, FullNameMaxLength);
        ContentChecks.Length(issues, "headline", draft.Headline, HeadlineMaxLength);
        ContentChecks.Length(issues, "summary", draft.Summary, SummaryMaxLength);
        ContentChecks.Guard(issues, () => ContentRules.Ordered(draft.Links, link => link.DisplayOrder, "links"));
        ContentChecks.Length(issues, "statement", draft.Statement, StatementMaxLength);
        if (draft.Hobbies is not null)
        {
            ContentChecks.Guard(issues, () => CheckedHobbies(draft.Hobbies));
        }

        issues.AddRange(ProfileShowcase.Validate(draft.Showcase, "showcase"));
        return issues;
    }

    /// <summary>Saves the profile and raises the version by one; nothing changes when an issue is returned.</summary>
    public IReadOnlyList<ContentIssue> Update(ProfileDraft draft)
    {
        var issues = Validate(draft);
        if (issues.Count > 0)
        {
            return issues;
        }

        FullName = draft.FullName;
        Headline = draft.Headline ?? LocalizedText.Empty;
        Summary = draft.Summary ?? LocalizedText.Empty;
        Links = ContentRules.Ordered(draft.Links, link => link.DisplayOrder, "links");
        AvatarMediaId = draft.AvatarMediaId;
        if (draft.Statement is not null)
        {
            Statement = draft.Statement;
        }

        if (draft.Hobbies is not null)
        {
            Hobbies = CheckedHobbies(draft.Hobbies);
        }

        if (draft.Showcase is not null)
        {
            Showcase = draft.Showcase.Normalized();
        }

        NextVersion();
        return [];
    }

    private static List<ProfileHobby> CheckedHobbies(IReadOnlyList<ProfileHobby>? hobbies)
    {
        var ordered = ContentRules.Ordered(hobbies, hobby => hobby.DisplayOrder, "hobbies");
        return ordered.Count <= ProfileHobby.MaxCount
            ? ordered
            : throw new ContentValidationException("hobbies", $"has more than {ProfileHobby.MaxCount} entries");
    }
}
