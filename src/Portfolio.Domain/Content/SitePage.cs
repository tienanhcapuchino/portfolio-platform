namespace Portfolio.Domain.Content;

public sealed record SitePageDraft(string Slug, PublicationState State)
{
    public LocalizedText? Title { get; init; }

    public LocalizedText? Body { get; init; }
}

/// <summary>An editable static page such as the privacy policy. Its slug is its public identity.</summary>
public sealed class SitePage : LanguagePublishableContent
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

    /// <summary>Saves the title and body of the page; the slug never changes (BR8.2). Nothing changes when an issue is returned.</summary>
    public IReadOnlyList<ContentIssue> Edit(LocalizedText title, LocalizedText body)
    {
        ArgumentNullException.ThrowIfNull(title);
        ArgumentNullException.ThrowIfNull(body);
        var issues = CheckWrite(Slug, title, null, body);
        if (issues.Count > 0)
        {
            return issues;
        }

        ApplyWrite(Slug, title, body);
        return [];
    }
}
