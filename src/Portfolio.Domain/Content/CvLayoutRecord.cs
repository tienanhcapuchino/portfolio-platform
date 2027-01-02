using Portfolio.Domain.Common;

namespace Portfolio.Domain.Content;

/// <summary>
/// The CV layout of one language (U12): the draft the owner edits, what the public PDF follows, and the one before it.
/// <see cref="Version"/> belongs to the draft, <see cref="PublishedVersion"/> to what is public.
/// </summary>
public sealed class CvLayoutRecord : IAuditable
{
    private CvLayoutRecord()
    {
    }

    /// <summary><c>en</c> or <c>vi</c>; the key.</summary>
    public string Language { get; private set; } = null!;

    public CvLayout Draft { get; private set; } = null!;

    public int Version { get; private set; } = 1;

    public CvLayout? Published { get; private set; }

    public int PublishedVersion { get; private set; }

    public CvLayout? PreviousPublished { get; private set; }

    public DateTimeOffset? PublishedAt { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public static CvLayoutRecord Create(string language, CvLayout draft) => new() { Language = language, Draft = draft };

    public void SaveDraft(CvLayout draft)
    {
        Draft = draft;
        Version++;
    }

    /// <summary>The draft becomes public; what was public before, the default at first, is kept for one step back.</summary>
    public void Publish(DateTimeOffset now)
    {
        // Publishing what is public already must not lose the step back.
        if (Published is null || !Published.SameAs(Draft))
        {
            PreviousPublished = Published ?? CvLayout.Default;
        }

        Published = Draft;
        PublishedVersion++;
        PublishedAt = now;
    }

    /// <summary>Swaps what is public with the one before it; only after a publish.</summary>
    public void Restore(DateTimeOffset now)
    {
        if (PreviousPublished is null)
        {
            throw new InvalidOperationException("Nothing was published, so there is nothing to restore.");
        }

        (Published, PreviousPublished) = (PreviousPublished, Published);
        PublishedVersion++;
        PublishedAt = now;
    }
}
