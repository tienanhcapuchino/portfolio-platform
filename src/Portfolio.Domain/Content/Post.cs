using Portfolio.Domain.Common;

namespace Portfolio.Domain.Content;

public sealed record PostDraft(string Slug, PublicationState State)
{
    public LocalizedText? Title { get; init; }

    public LocalizedText? Excerpt { get; init; }

    public LocalizedText? Body { get; init; }

    public IReadOnlyList<Tag> Tags { get; init; } = [];

    public Guid? CoverMediaId { get; init; }
}

/// <summary>A blog post.</summary>
public sealed class Post : PublishableContent, ISoftDeletable
{
    public const int ExcerptMaxLength = 500;

    private Post()
    {
    }

    private Post(PostDraft draft)
        : base(draft.Slug, draft.State, draft.Title, draft.Body)
    {
        Excerpt = ContentRules.Localized(draft.Excerpt, ExcerptMaxLength, "excerpt");
        Tags = ContentRules.Tags(draft.Tags);
        CoverMediaId = draft.CoverMediaId;
    }

    public LocalizedText Excerpt { get; private set; } = LocalizedText.Empty;

    public IReadOnlyList<Tag> Tags { get; private set; } = [];

    /// <summary>Refers to a media asset of a later Unit; there is no foreign key yet.</summary>
    public Guid? CoverMediaId { get; private set; }

    public DateTimeOffset? DeletedAt { get; set; }

    public static Post Create(PostDraft draft) => new(draft);
}
