namespace Portfolio.Domain.Content;

public sealed record SitePageDraft(string Slug, PublicationState State)
{
    public LocalizedText? Title { get; init; }

    public LocalizedText? Body { get; init; }
}

/// <summary>An editable static page such as the privacy policy. Its slug is its public identity.</summary>
public sealed class SitePage : PublishableContent
{
    private SitePage()
    {
    }

    private SitePage(SitePageDraft draft)
        : base(draft.Slug, draft.State, draft.Title, draft.Body)
    {
    }

    protected override bool SlugIsAlwaysFixed => true;

    public static SitePage Create(SitePageDraft draft) => new(draft);
}
