namespace Portfolio.Domain.Content;

/// <summary>The two languages of the site.</summary>
public enum ContentLanguage
{
    Vi,
    En,
}

/// <summary>The state of one language of a project or a page (the general status stays for the schedule of U7).</summary>
public enum LanguageVisibility
{
    Draft,
    Published,
}

/// <summary>
/// The publication of a project or a page, kept per language (BR2.1): each language is a draft or published, and remembers the
/// instant it was first published, which locks the slug for good (BR1.4) and is the date shown for that language (BR2.9).
/// </summary>
public sealed record PublicationByLanguage
{
    public LanguageVisibility ViVisible { get; init; }

    public LanguageVisibility EnVisible { get; init; }

    public DateTimeOffset? ViFirstPublishedAt { get; init; }

    public DateTimeOffset? EnFirstPublishedAt { get; init; }

    /// <summary>True once any language has been published, also after it was taken down.</summary>
    public bool EverPublished => ViFirstPublishedAt is not null || EnFirstPublishedAt is not null;

    public bool AnyPublished => ViVisible == LanguageVisibility.Published || EnVisible == LanguageVisibility.Published;

    /// <summary>The earliest first publication of the two languages: the value of the old general <c>published_at</c> (BR2.8).</summary>
    public DateTimeOffset? EarliestFirstPublishedAt =>
        (ViFirstPublishedAt, EnFirstPublishedAt) switch
        {
            ({ } vi, { } en) => vi <= en ? vi : en,
            ({ } vi, null) => vi,
            (null, { } en) => en,
            _ => null,
        };

    public LanguageVisibility Of(ContentLanguage language) =>
        language == ContentLanguage.Vi ? ViVisible : EnVisible;

    public bool IsPublished(ContentLanguage language) => Of(language) == LanguageVisibility.Published;

    public DateTimeOffset? FirstPublishedAt(ContentLanguage language) =>
        language == ContentLanguage.Vi ? ViFirstPublishedAt : EnFirstPublishedAt;

    /// <summary>Publishes a language; the first time it also records the instant (BR2.2). Publishing again changes nothing.</summary>
    public PublicationByLanguage WithPublished(ContentLanguage language, DateTimeOffset now) =>
        language == ContentLanguage.Vi
            ? this with { ViVisible = LanguageVisibility.Published, ViFirstPublishedAt = ViFirstPublishedAt ?? now.ToUniversalTime() }
            : this with { EnVisible = LanguageVisibility.Published, EnFirstPublishedAt = EnFirstPublishedAt ?? now.ToUniversalTime() };

    /// <summary>Takes a language down; the first publication instant stays (BR2.3).</summary>
    public PublicationByLanguage WithDraft(ContentLanguage language) =>
        language == ContentLanguage.Vi
            ? this with { ViVisible = LanguageVisibility.Draft }
            : this with { EnVisible = LanguageVisibility.Draft };
}
