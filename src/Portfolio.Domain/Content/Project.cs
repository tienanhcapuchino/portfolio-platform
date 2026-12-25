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

    /// <summary>The case title and lead of the home page (U15). Null leaves what is stored; an empty text clears it.</summary>
    public LocalizedText? CaseTitle { get; init; }

    public LocalizedText? CaseLead { get; init; }

    /// <summary>Where the project was done (the company or client) and when (U15). Null leaves what is stored.</summary>
    public LocalizedText? Place { get; init; }

    /// <summary>The period replaces the stored one as a whole when either month is given: a start without an end means the work goes on.</summary>
    public DateOnly? StartMonth { get; init; }

    public DateOnly? EndMonth { get; init; }

    /// <summary>True clears the period (both months); the months of one save cannot say "no value" by being null.</summary>
    public bool ClearPeriod { get; init; }

    /// <summary>The flow simulation script (U15). Null leaves what is stored; <see cref="ClearFlowScenario"/> removes it.</summary>
    public FlowScenario? FlowScenario { get; init; }

    public bool ClearFlowScenario { get; init; }

    /// <summary>Short name, one line, home figure, band figure and departure board (U15, v7). Null leaves what is stored; a value replaces it as a whole.</summary>
    public ProjectShowcase? Showcase { get; init; }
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

    public LocalizedText? CaseTitle { get; init; }

    public LocalizedText? CaseLead { get; init; }

    public LocalizedText? Place { get; init; }

    public DateOnly? StartMonth { get; init; }

    public DateOnly? EndMonth { get; init; }

    public FlowScenario? FlowScenario { get; init; }

    public ProjectShowcase? Showcase { get; init; }
}

/// <summary>A case study.</summary>
public sealed class Project : LanguagePublishableContent, ISoftDeletable
{
    public const int SummaryMaxLength = 500;
    public const int CaseTitleMaxLength = 160;
    public const int CaseLeadMaxLength = 500;
    public const int PlaceMaxLength = 80;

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
        CaseTitle = ContentRules.Localized(draft.CaseTitle, CaseTitleMaxLength, "caseTitle");
        CaseLead = ContentRules.Localized(draft.CaseLead, CaseLeadMaxLength, "caseLead");
        Place = ContentRules.Localized(draft.Place, PlaceMaxLength, "place");
        StartMonth = Month(draft.StartMonth);
        EndMonth = Month(draft.EndMonth);
        FlowScenario = draft.FlowScenario?.Normalized();
        Showcase = draft.Showcase?.Normalized();
    }

    public LocalizedText Summary { get; private set; } = LocalizedText.Empty;

    public ProductionSystemBlock ProductionSystem { get; private set; } = ProductionSystemBlock.Empty;

    public IReadOnlyList<ProjectMetric> Metrics { get; private set; } = [];

    public IReadOnlyList<Tag> Tags { get; private set; } = [];

    public bool Featured { get; private set; }

    /// <summary>The title of the case on the home page, put as the problem it solves; empty means the title of the project is used (U15).</summary>
    public LocalizedText CaseTitle { get; private set; } = LocalizedText.Empty;

    /// <summary>Two or three sentences under the case title; empty means the summary is used (U15).</summary>
    public LocalizedText CaseLead { get; private set; } = LocalizedText.Empty;

    /// <summary>Where it was done: a company or a client (U15).</summary>
    public LocalizedText Place { get; private set; } = LocalizedText.Empty;

    /// <summary>The first day of the first and of the last month of the work; no end means it still goes on (U15).</summary>
    public DateOnly? StartMonth { get; private set; }

    public DateOnly? EndMonth { get; private set; }

    /// <summary>The script of the flow simulation; null means the project has none and the site shows the cover (U15, ADR-0045).</summary>
    public FlowScenario? FlowScenario { get; private set; }

    /// <summary>What the redesigned site shows besides the text above (U15, v7); null means nothing of it is set yet.</summary>
    public ProjectShowcase? Showcase { get; private set; }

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
            CaseTitle = edit.CaseTitle,
            CaseLead = edit.CaseLead,
            Place = edit.Place,
            StartMonth = edit.ClearPeriod ? null : edit.StartMonth,
            EndMonth = edit.ClearPeriod ? null : edit.EndMonth,
            FlowScenario = edit.ClearFlowScenario ? null : edit.FlowScenario,
            Showcase = edit.Showcase,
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

        ContentChecks.Length(issues, "caseTitle", edit.CaseTitle, CaseTitleMaxLength);
        ContentChecks.Length(issues, "caseLead", edit.CaseLead, CaseLeadMaxLength);
        ContentChecks.Length(issues, "place", edit.Place, PlaceMaxLength);
        if (!edit.ClearPeriod && edit.EndMonth is { } end && edit.StartMonth is { } start && Month(end) < Month(start))
        {
            issues.Add(new ContentIssue("endMonth", ContentIssue.Invalid));
        }

        if (!edit.ClearFlowScenario)
        {
            issues.AddRange(FlowScenarioRules.Validate(edit.FlowScenario));
        }

        issues.AddRange(ProjectShowcase.Validate(edit.Showcase, "showcase"));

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

        if (edit.CaseTitle is not null)
        {
            CaseTitle = edit.CaseTitle;
        }

        if (edit.CaseLead is not null)
        {
            CaseLead = edit.CaseLead;
        }

        if (edit.Place is not null)
        {
            Place = edit.Place;
        }

        if (edit.ClearPeriod)
        {
            StartMonth = null;
            EndMonth = null;
        }
        else if (edit.StartMonth is not null || edit.EndMonth is not null)
        {
            StartMonth = Month(edit.StartMonth) ?? StartMonth;
            EndMonth = Month(edit.EndMonth);
        }

        if (edit.ClearFlowScenario)
        {
            FlowScenario = null;
        }
        else if (edit.FlowScenario is not null)
        {
            FlowScenario = edit.FlowScenario.Normalized();
        }

        if (edit.Showcase is not null)
        {
            Showcase = edit.Showcase.Normalized();
        }
    }

    private static DateOnly? Month(DateOnly? day) => day is { } value ? new DateOnly(value.Year, value.Month, 1) : null;

    private static DateOnly Month(DateOnly day) => new(day.Year, day.Month, 1);

    /// <summary>Raised by the change of a cover, so a form that read an older version is told (FR6B.1).</summary>
    public void CoverChanged() => NextVersion();
}
