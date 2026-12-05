namespace Portfolio.Domain.Content;

public enum PublicationStatus
{
    Draft,
    Scheduled,
    Published,
}

/// <summary>Status and instants of a publishable item.</summary>
public sealed record PublicationState(
    PublicationStatus Status,
    DateTimeOffset? ScheduledAt = null,
    DateTimeOffset? PublishedAt = null)
{
    public static PublicationState Draft { get; } = new(PublicationStatus.Draft);

    public static PublicationState Published(DateTimeOffset at) => new(PublicationStatus.Published, PublishedAt: at);

    public static PublicationState Scheduled(DateTimeOffset at) => new(PublicationStatus.Scheduled, ScheduledAt: at);
}
