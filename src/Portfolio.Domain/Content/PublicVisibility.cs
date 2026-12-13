using System.Linq.Expressions;

namespace Portfolio.Domain.Content;

/// <summary>
/// The one definition of "this item is public" (BR1.1, BR1.3) and of its effective publication
/// date. The database queries use the expressions as they are; code that holds an entity in memory
/// uses the compiled form of the same expressions, so the two can not drift apart. An item in the
/// trash is not public: the query filter of the soft delete hides it before these run.
/// </summary>
public static class PublicVisibility
{
    /// <summary>
    /// A published item, or a scheduled one whose time has come, that has at least one language
    /// (a title and a body, BR2.1).
    /// </summary>
    public static Expression<Func<T, bool>> IsPublic<T>(DateTimeOffset now)
        where T : PublishableContent
    {
        var instant = now.ToUniversalTime();
        return item =>
            (item.Status == PublicationStatus.Published
                || (item.Status == PublicationStatus.Scheduled && item.ScheduledAt <= instant))
            && ((item.Title.Vi != null && item.Body.Vi != null) || (item.Title.En != null && item.Body.En != null));
    }

    /// <summary>
    /// A project or page is public when at least one language is published and has its text (BR2.8). The status of each language
    /// decides, not the old general status (a scheduled item whose time has come still counts, as before); an item in the trash is
    /// hidden by the query filter before this runs.
    /// </summary>
    public static Expression<Func<T, bool>> IsPublicInAnyLanguage<T>(DateTimeOffset now)
        where T : LanguagePublishableContent
    {
        var instant = now.ToUniversalTime();
        return item =>
            (item.Title.Vi != null && item.Body.Vi != null
                && (item.Publication.ViVisible == LanguageVisibility.Published
                    || (item.Status == PublicationStatus.Scheduled && item.ScheduledAt <= instant)))
            || (item.Title.En != null && item.Body.En != null
                && (item.Publication.EnVisible == LanguageVisibility.Published
                    || (item.Status == PublicationStatus.Scheduled && item.ScheduledAt <= instant)));
    }

    /// <summary>The date shown and sorted on: <c>publishedAt</c> if there is one, else <c>scheduledAt</c> (BR1.3).</summary>
    public static Expression<Func<T, DateTimeOffset?>> EffectivePublishedAt<T>()
        where T : PublishableContent =>
        item => item.PublishedAt ?? item.ScheduledAt;

    /// <summary>The in-memory form of <see cref="IsPublic{T}"/>.</summary>
    public static bool IsVisible(this PublishableContent item, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(item);
        return IsPublic<PublishableContent>(now).Compile()(item);
    }

    /// <summary>The in-memory form of <see cref="EffectivePublishedAt{T}"/>.</summary>
    public static DateTimeOffset? EffectiveDate(this PublishableContent item)
    {
        ArgumentNullException.ThrowIfNull(item);
        return Effective(item);
    }

    private static readonly Func<PublishableContent, DateTimeOffset?> Effective =
        EffectivePublishedAt<PublishableContent>().Compile();
}
