using Portfolio.Domain.Common;

namespace Portfolio.Domain.Content;

public sealed record ProjectDraft(string Slug, PublicationState State)
{
    public LocalizedText? Title { get; init; }

    public LocalizedText? Summary { get; init; }

    public LocalizedText? Body { get; init; }

    public ProductionSystemBlock? ProductionSystem { get; init; }

    public IReadOnlyList<ProjectMetric> Metrics { get; init; } = [];

    public IReadOnlyList<Tag> Tags { get; init; } = [];

    public bool Featured { get; init; }

    public string? RepositoryUrl { get; init; }

    public string? DemoUrl { get; init; }

    public Guid? CoverMediaId { get; init; }
}

/// <summary>A case study.</summary>
public sealed class Project : PublishableContent, ISoftDeletable
{
    public const int SummaryMaxLength = 500;

    private Project()
    {
    }

    private Project(ProjectDraft draft)
        : base(draft.Slug, draft.State, draft.Title, draft.Body)
    {
        Summary = ContentRules.Localized(draft.Summary, SummaryMaxLength, "summary");
        ProductionSystem = draft.ProductionSystem ?? ProductionSystemBlock.Empty;
        Metrics = ContentRules.Ordered(draft.Metrics, metric => metric.DisplayOrder, "metrics");
        Tags = ContentRules.Tags(draft.Tags);
        Featured = draft.Featured;
        RepositoryUrl = ContentRules.OptionalWebUrl(draft.RepositoryUrl, "repositoryUrl");
        DemoUrl = ContentRules.OptionalWebUrl(draft.DemoUrl, "demoUrl");
        CoverMediaId = draft.CoverMediaId;
    }

    public LocalizedText Summary { get; private set; } = LocalizedText.Empty;

    public ProductionSystemBlock ProductionSystem { get; private set; } = ProductionSystemBlock.Empty;

    public IReadOnlyList<ProjectMetric> Metrics { get; private set; } = [];

    public IReadOnlyList<Tag> Tags { get; private set; } = [];

    public bool Featured { get; private set; }

    public string? RepositoryUrl { get; private set; }

    public string? DemoUrl { get; private set; }

    /// <summary>The cover image (a media asset). Empty means no cover; it always matches the media usage row (BR4.1).</summary>
    public Guid? CoverMediaId { get; private set; }

    public DateTimeOffset? DeletedAt { get; set; }

    /// <summary>Sets or clears the cover; the usage row is changed by the caller in the same transaction.</summary>
    public void SetCover(Guid? mediaId) => CoverMediaId = mediaId;

    public static Project Create(ProjectDraft draft) => new(draft);
}
