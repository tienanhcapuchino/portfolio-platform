namespace Portfolio.Domain.Content;

public sealed record ProfileDraft(LocalizedText FullName)
{
    public LocalizedText? Headline { get; init; }

    public LocalizedText? Summary { get; init; }

    public IReadOnlyList<ProfileLink> Links { get; init; } = [];

    public Guid? AvatarMediaId { get; init; }
}

/// <summary>The owner of the site. There is at most one.</summary>
public sealed class Profile : ContentEntity
{
    public const int FullNameMaxLength = 120;
    public const int HeadlineMaxLength = 200;
    public const int SummaryMaxLength = 5_000;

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
    }

    public LocalizedText FullName { get; private set; } = LocalizedText.Empty;

    public LocalizedText Headline { get; private set; } = LocalizedText.Empty;

    public LocalizedText Summary { get; private set; } = LocalizedText.Empty;

    public IReadOnlyList<ProfileLink> Links { get; private set; } = [];

    /// <summary>Refers to a media asset of a later Unit; there is no foreign key yet.</summary>
    public Guid? AvatarMediaId { get; private set; }

    public static Profile Create(ProfileDraft draft) => new(draft);
}
