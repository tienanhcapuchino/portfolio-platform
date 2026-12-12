namespace Portfolio.Domain.Media;

/// <summary>The kinds of place that can use an image. U5 has only the cover of a project; later Units add more.</summary>
public static class MediaUsageKinds
{
    public const string Project = "project";

    public static IReadOnlyList<string> All { get; } = [Project];
}

/// <summary>
/// One place that uses an image (ADR-002, ADR-003): the source of truth for "where is this image used".
/// Deleting an image that still has a usage is refused by the database (ON DELETE RESTRICT, BR3.2).
/// </summary>
public sealed class MediaUsage
{
    private MediaUsage()
    {
    }

    public Guid MediaId { get; private set; }

    public string UsedByKind { get; private set; } = MediaUsageKinds.Project;

    public Guid UsedById { get; private set; }

    public static MediaUsage Create(Guid mediaId, string usedByKind, Guid usedById)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(usedByKind);
        if (!MediaUsageKinds.All.Contains(usedByKind))
        {
            throw new ArgumentException("The kind of usage is not known.", nameof(usedByKind));
        }

        return new MediaUsage { MediaId = mediaId, UsedByKind = usedByKind, UsedById = usedById };
    }
}
