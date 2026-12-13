namespace Portfolio.Domain.Content;

/// <summary>The outcome of a publish or unpublish: what is missing (nothing was changed then) and whether anything changed.</summary>
public sealed record PublishResult(IReadOnlyList<ContentIssue> Issues, bool Changed)
{
    public bool Succeeded => Issues.Count == 0;
}

/// <summary>
/// A project or a page: publishable content whose publication is kept per language (BR2). It carries the rules of U6 for writing,
/// publishing and unpublishing, and writes the old general status in the same step so an image of the previous release still shows the
/// right thing after a rollback (BR2.8).
/// </summary>
public abstract class LanguagePublishableContent : PublishableContent
{
    protected LanguagePublishableContent()
    {
    }

    protected LanguagePublishableContent(string slug, PublicationState state, LocalizedText? title, LocalizedText? body)
        : base(slug, state, title, body)
    {
        // A draft built as already published (seed data, the data of an earlier release) shows each language that has text.
        if (state is { Status: PublicationStatus.Published, PublishedAt: { } at })
        {
            var publication = new PublicationByLanguage();
            publication = HasVietnamese ? publication.WithPublished(ContentLanguage.Vi, at) : publication;
            publication = HasEnglish ? publication.WithPublished(ContentLanguage.En, at) : publication;
            Publication = publication;
        }
    }

    public PublicationByLanguage Publication { get; protected set; } = new();

    /// <summary>The summary of the item, empty for a kind without one (a page).</summary>
    protected virtual LocalizedText SummaryText => LocalizedText.Empty;

    protected virtual bool NeedsSummary => false;

    /// <summary>The slug is locked for good once any language was published (BR1.4).</summary>
    public bool SlugLocked => Publication.EverPublished;

    /// <summary>
    /// A language is shown on the site when it is published and has its text (BR2.8). With <paramref name="now"/>, a scheduled item whose
    /// time has come is shown too: the schedule belongs to U7 and keeps its meaning until U7 joins it with the languages.
    /// </summary>
    public bool IsShownIn(ContentLanguage language, DateTimeOffset? now = null) =>
        (language == ContentLanguage.Vi ? Title.Vi is not null && Body.Vi is not null : Title.En is not null && Body.En is not null)
        && (Publication.IsPublished(language) || (now is { } at && Status == PublicationStatus.Scheduled && ScheduledAt <= at));

    /// <summary>The fields a language still lacks to be published (BR2.1); a field with only blanks counts as missing.</summary>
    public static List<ContentIssue> MissingFor(
        ContentLanguage language,
        LocalizedText title,
        LocalizedText? summary,
        LocalizedText body,
        bool needsSummary)
    {
        var issues = new List<ContentIssue>();
        if (Pick(title, language) is null)
        {
            issues.Add(new ContentIssue("title", ContentIssue.MissingField, language));
        }

        if (needsSummary && Pick(summary ?? LocalizedText.Empty, language) is null)
        {
            issues.Add(new ContentIssue("summary", ContentIssue.MissingField, language));
        }

        if (Pick(body, language) is null)
        {
            issues.Add(new ContentIssue("body", ContentIssue.MissingField, language));
        }

        return issues;
    }

    /// <summary>
    /// Checks a save: the limits (BR1.2), the slug (BR1.4) and that a language already published stays complete (BR2.7).
    /// Nothing is changed.
    /// </summary>
    protected List<ContentIssue> CheckWrite(string? slug, LocalizedText title, LocalizedText? summary, LocalizedText body)
    {
        var issues = new List<ContentIssue>();
        ContentChecks.Length(issues, "title", title, WriteLimits.Title);
        if (NeedsSummary)
        {
            ContentChecks.Length(issues, "summary", summary, WriteLimits.ProjectSummary);
        }

        ContentChecks.Length(issues, "body", body, WriteLimits.Body);
        if (!ContentRules.IsValidSlug(slug))
        {
            issues.Add(new ContentIssue("slug", ContentIssue.Invalid));
        }
        else if (slug != Slug && SlugLocked)
        {
            issues.Add(new ContentIssue("slug", ContentIssue.SlugLocked));
        }

        foreach (var language in new[] { ContentLanguage.Vi, ContentLanguage.En })
        {
            if (Publication.IsPublished(language))
            {
                issues.AddRange(MissingFor(language, title, summary, body, NeedsSummary));
            }
        }

        return issues;
    }

    protected void ApplyWrite(string slug, LocalizedText title, LocalizedText body)
    {
        Slug = slug;
        Title = title;
        Body = body;
        NextVersion();
    }

    /// <summary>
    /// Publishes the languages; each is checked on its own and any gap fails the whole call without a change (BR2.1, BR2.2).
    /// A language that is published already is left alone, and then nothing changes, not even the version (BR9.5).
    /// </summary>
    public PublishResult Publish(IEnumerable<ContentLanguage> languages, DateTimeOffset now)
    {
        var wanted = languages.Distinct().Where(language => !Publication.IsPublished(language)).ToList();
        var issues = new List<ContentIssue>();
        foreach (var language in wanted)
        {
            issues.AddRange(MissingFor(language, Title, SummaryText, Body, NeedsSummary));
        }

        if (issues.Count > 0 || wanted.Count == 0)
        {
            return new PublishResult(issues, false);
        }

        foreach (var language in wanted)
        {
            Publication = Publication.WithPublished(language, now);
        }

        SyncGeneralStatus();
        NextVersion();
        return new PublishResult([], true);
    }

    /// <summary>Takes the languages down to draft, keeping the text, the slug and the first publication instants (BR2.3).</summary>
    public PublishResult Unpublish(IEnumerable<ContentLanguage> languages)
    {
        var wanted = languages.Distinct().Where(Publication.IsPublished).ToList();
        if (wanted.Count == 0)
        {
            return new PublishResult([], false);
        }

        foreach (var language in wanted)
        {
            Publication = Publication.WithDraft(language);
        }

        SyncGeneralStatus();
        NextVersion();
        return new PublishResult([], true);
    }

    /// <summary>The old general status follows the languages: published when one is, with the earliest first publication (BR2.8).</summary>
    private void SyncGeneralStatus()
    {
        Status = Publication.AnyPublished ? PublicationStatus.Published : PublicationStatus.Draft;
        PublishedAt = Publication.EarliestFirstPublishedAt ?? PublishedAt;
    }

    private static string? Pick(LocalizedText text, ContentLanguage language) =>
        language == ContentLanguage.Vi ? text.Vi : text.En;
}
