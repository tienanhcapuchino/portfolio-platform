using Portfolio.Domain.Common;

namespace Portfolio.Domain.Content;

/// <summary>
/// Content that is drafted, scheduled and published: a slug shared by both languages, a status and
/// a bilingual title and body. A language exists only when it has both.
/// </summary>
public abstract class PublishableContent : ContentEntity
{
    public const int TitleMaxLength = 200;
    public const int BodyMaxLength = 100_000;

    protected PublishableContent()
    {
    }

    protected PublishableContent(string slug, PublicationState state, LocalizedText? title, LocalizedText? body)
    {
        ArgumentNullException.ThrowIfNull(state);
        if (!Enum.IsDefined(state.Status))
        {
            throw new ContentValidationException("status", "is not a known status");
        }

        if (state is { Status: PublicationStatus.Scheduled, ScheduledAt: null })
        {
            throw new ContentValidationException("scheduledAt", "is required for a scheduled item");
        }

        if (state is { Status: PublicationStatus.Published, PublishedAt: null })
        {
            throw new ContentValidationException("publishedAt", "is required for a published item");
        }

        Slug = ContentRules.Slug(slug);
        Status = state.Status;
        ScheduledAt = state.ScheduledAt?.ToUniversalTime();
        PublishedAt = state.PublishedAt?.ToUniversalTime();
        Title = ContentRules.Localized(title, TitleMaxLength, "title");
        Body = ContentRules.Localized(body, BodyMaxLength, "body");
    }

    public string Slug { get; protected set; } = string.Empty;

    public PublicationStatus Status { get; protected set; }

    public DateTimeOffset? ScheduledAt { get; private set; }

    public DateTimeOffset? PublishedAt { get; protected set; }

    public LocalizedText Title { get; protected set; } = LocalizedText.Empty;

    public LocalizedText Body { get; protected set; } = LocalizedText.Empty;

    /// <summary>
    /// Slugs of this kind never change (the static pages). The default allows a change until the
    /// item has been public.
    /// </summary>
    protected virtual bool SlugIsAlwaysFixed => false;

    /// <summary>
    /// Whether the item has ever been public (BR3.2): it has a publication date, or it is scheduled
    /// for a time that has come and is not in the trash.
    /// </summary>
    public bool HasBeenPublic(DateTimeOffset now) =>
        PublishedAt is not null || IsDueScheduled(now);

    /// <summary>
    /// Writes <c>publishedAt = scheduledAt</c> on a scheduled item that is due and has no
    /// publication date yet. Every write to such an item calls this first, so the date shown to
    /// readers (BR1.3) is the same before and after the background job runs. It never changes or
    /// clears a date that exists.
    /// </summary>
    public void FixPublicationDate(DateTimeOffset now)
    {
        if (PublishedAt is null && IsDueScheduled(now))
        {
            PublishedAt = ScheduledAt;
        }
    }

    /// <summary>
    /// The publication date a move to published gets: the one the item has, else the scheduled time
    /// if it has come, else <paramref name="now"/>.
    /// </summary>
    public DateTimeOffset PublishedAtOnPublish(DateTimeOffset now) =>
        PublishedAt ?? (IsDueScheduled(now) ? ScheduledAt!.Value : now.ToUniversalTime());

    /// <summary>
    /// Changes the slug while the item has never been public. After that, and always for the static
    /// pages, it is refused and says the slug is locked (BR3.2).
    /// </summary>
    public void ChangeSlug(string slug, DateTimeOffset now)
    {
        var next = ContentRules.Slug(slug);
        if (next == Slug)
        {
            return;
        }

        if (SlugIsAlwaysFixed || HasBeenPublic(now))
        {
            throw new ContentValidationException("slug", "is locked because the item has been public");
        }

        Slug = next;
    }

    /// <summary>The Vietnamese version exists when it has a title and a body (BR2.1).</summary>
    public bool HasVietnamese => Title.Vi is not null && Body.Vi is not null;

    /// <summary>The English version exists when it has a title and a body (BR2.1).</summary>
    public bool HasEnglish => Title.En is not null && Body.En is not null;

    private bool IsDueScheduled(DateTimeOffset now) =>
        Status == PublicationStatus.Scheduled
        && ScheduledAt <= now
        && this is not ISoftDeletable { DeletedAt: not null };
}
