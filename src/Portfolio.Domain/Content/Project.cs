using Portfolio.Domain.Common;

namespace Portfolio.Domain.Content;

/// <summary>
/// What a save of a project carries: the text of the editor of U6 and, from the review hotfix, the facts of the case study.
/// A fact that is null is left as it is; an empty list or an empty link clears it.
/// </summary>
public sealed record ProjectEdit(string Slug, LocalizedText Title, LocalizedText Summary, LocalizedText Body)
{
    public bool? Featured { get; init; }

    public string? RepositoryUrl { get; init; }

    public string? DemoUrl { get; init; }

    public IReadOnlyList<ProjectMetric>? Metrics { get; init; }

    public IReadOnlyList<Tag>? Tags { get; init; }

    public ProductionSystemBlock? ProductionSystem { get; init; }
}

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
public sealed class Project : LanguagePublishableContent, ISoftDeletable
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

    protected override LocalizedText SummaryText => Summary;

    protected override bool NeedsSummary => true;

    /// <summary>Sets or clears the cover; the usage row is changed by the caller in the same transaction.</summary>
    public void SetCover(Guid? mediaId) => CoverMediaId = mediaId;

    public static Project Create(ProjectDraft draft) => new(draft);

    /// <summary>A new project as a draft in both languages (BR1.1); nothing is created when the text breaks a rule (BR1.2).</summary>
    public static (Project? Project, IReadOnlyList<ContentIssue> Issues) CreateDraft(ProjectEdit edit, Guid? coverMediaId)
    {
        ArgumentNullException.ThrowIfNull(edit);
        var issues = new Project().CheckWrite(edit.Slug, edit.Title, edit.Summary, edit.Body);
        issues.AddRange(CheckFacts(edit));
        if (issues.Count > 0)
        {
            return (null, issues);
        }

        var project = new Project(new ProjectDraft(edit.Slug, PublicationState.Draft)
        {
            Title = edit.Title,
            Summary = edit.Summary,
            Body = edit.Body,
            CoverMediaId = coverMediaId,
            Featured = edit.Featured ?? false,
            RepositoryUrl = ContentRules.OptionalWebUrl(edit.RepositoryUrl, "repositoryUrl"),
            DemoUrl = ContentRules.OptionalWebUrl(edit.DemoUrl, "demoUrl"),
            Metrics = edit.Metrics ?? [],
            Tags = edit.Tags ?? [],
            ProductionSystem = edit.ProductionSystem,
        });
        return (project, []);
    }

    /// <summary>
    /// Saves new text and slug (BR1.2, BR1.4, BR2.7) and raises the version by one. Featured, tags, metrics, the production-system
    /// block and the links are changed only when the edit carries them. Nothing changes when an issue is returned.
    /// </summary>
    public IReadOnlyList<ContentIssue> Edit(ProjectEdit edit)
    {
        ArgumentNullException.ThrowIfNull(edit);
        var issues = Validate(edit);
        if (issues.Count > 0)
        {
            return issues;
        }

        Summary = edit.Summary;
        ApplyFacts(edit);
        ApplyWrite(edit.Slug, edit.Title, edit.Body);
        return [];
    }

    /// <summary>Every rule an edit has to meet (text, slug and facts), without changing the project.</summary>
    public IReadOnlyList<ContentIssue> Validate(ProjectEdit edit)
    {
        ArgumentNullException.ThrowIfNull(edit);
        var issues = CheckWrite(edit.Slug, edit.Title, edit.Summary, edit.Body);
        issues.AddRange(CheckFacts(edit));
        return issues;
    }

    /// <summary>Moves the project to the trash; slug, publication and image usages stay (BR3.1).</summary>
    public void MoveToTrash(DateTimeOffset now)
    {
        DeletedAt = now.ToUniversalTime();
        NextVersion();
    }

    public void Restore()
    {
        DeletedAt = null;
        NextVersion();
    }

    private static List<ContentIssue> CheckFacts(ProjectEdit edit)
    {
        var issues = new List<ContentIssue>();
        ContentChecks.Guard(issues, () => ContentRules.OptionalWebUrl(edit.RepositoryUrl, "repositoryUrl"));
        ContentChecks.Guard(issues, () => ContentRules.OptionalWebUrl(edit.DemoUrl, "demoUrl"));
        if (edit.Metrics is not null)
        {
            ContentChecks.Guard(issues, () => ContentRules.Ordered(edit.Metrics, metric => metric.DisplayOrder, "metrics"));
        }

        if (edit.Tags is not null)
        {
            ContentChecks.Guard(issues, () => ContentRules.Tags(edit.Tags));
        }

        return issues;
    }

    // Runs after CheckFacts, so none of the rules below can throw.
    private void ApplyFacts(ProjectEdit edit)
    {
        if (edit.Featured is { } featured)
        {
            Featured = featured;
        }

        if (edit.RepositoryUrl is not null)
        {
            RepositoryUrl = ContentRules.OptionalWebUrl(edit.RepositoryUrl, "repositoryUrl");
        }

        if (edit.DemoUrl is not null)
        {
            DemoUrl = ContentRules.OptionalWebUrl(edit.DemoUrl, "demoUrl");
        }

        if (edit.Metrics is not null)
        {
            Metrics = ContentRules.Ordered(edit.Metrics, metric => metric.DisplayOrder, "metrics");
        }

        if (edit.Tags is not null)
        {
            Tags = ContentRules.Tags(edit.Tags);
        }

        if (edit.ProductionSystem is not null)
        {
            ProductionSystem = edit.ProductionSystem;
        }
    }

    /// <summary>Raised by the change of a cover, so a form that read an older version is told (FR6B.1).</summary>
    public void CoverChanged() => NextVersion();
}
