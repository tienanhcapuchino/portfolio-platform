using Microsoft.Extensions.Logging;
using Portfolio.Application.Content.Markdown;
using Portfolio.Application.Errors;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content.Admin;

/// <summary>
/// Create, change, publish, unpublish, trash, restore and erase of projects (flows 1 to 3, 8). Every write on an existing project
/// opens a locked scope, checks the version first and the trash state second (BR9.5), and saves the project and its usage rows in one
/// transaction (BR10.1). The public site is told after the commit, and a failure there never undoes the save (BR12.2). The log gets
/// the kind, the id, the action and the outcome, never a text (BR14.4).
/// </summary>
public sealed partial class ProjectAdminService(
    IProjectAdminRepository repository,
    MarkdownRenderer markdown,
    ContentRefresher refresher,
    TimeProvider clock,
    ILogger<ProjectAdminService> logger)
{
    public const string Kind = "project";

    public Task<AdminPage<ProjectListItem>> ListAsync(bool trash, int page, CancellationToken cancellationToken) =>
        repository.ListAsync(trash, page, cancellationToken);

    public async Task<ProjectDto?> GetAsync(Guid id, CancellationToken cancellationToken) =>
        await repository.FindAsync(id, cancellationToken) is { } project ? AdminContentMapper.ToDto(project) : null;

    public async Task<WriteResult<ProjectDto>> CreateAsync(ProjectRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var title = AdminContentMapper.ToText(request.Title);
        var slug = string.IsNullOrWhiteSpace(request.Slug)
            ? AdminContentSupport.Slugify(title.En ?? title.Vi)
            : request.Slug.Trim();
        var factIssues = new List<ContentIssue>();
        var edit = WithFacts(
            new ProjectEdit(slug, title, AdminContentMapper.ToText(request.Summary), AdminContentMapper.ToText(request.Body)),
            request,
            factIssues);

        var (project, issues) = Project.CreateDraft(edit, request.CoverMediaId);
        var (markdownErrors, mediaIds) = AdminContentSupport.CheckMarkdown(markdown, "body", edit.Body);
        var errors = AdminContentSupport.ToErrors(factIssues.Concat(issues).ToList()).Concat(markdownErrors).ToList();
        if (errors.Count > 0 || project is null)
        {
            return Log("create", Guid.Empty, new WriteResult<ProjectDto>(WriteStatus.Invalid, Errors: errors));
        }

        await using var scope = await repository.OpenNewAsync(cancellationToken);
        if (await scope.FindSlugConflictAsync(slug, cancellationToken) is { } conflict)
        {
            return Log("create", project.Id, new WriteResult<ProjectDto>(WriteStatus.SlugTaken, Conflict: conflict));
        }

        var missing = await scope.MissingMediaAsync([.. mediaIds], cancellationToken);
        if (missing.Count > 0)
        {
            return Log("create", project.Id, MediaNotInLibrary());
        }

        scope.Add(project);
        if (request.CoverMediaId is { } cover && !await scope.SetCoverAsync(cover, cancellationToken))
        {
            return Log("create", project.Id, new WriteResult<ProjectDto>(WriteStatus.MediaNotFound));
        }

        await scope.SetBodyUsagesAsync([.. mediaIds], cancellationToken);
        try
        {
            await scope.CommitAsync(cancellationToken);
        }
        catch (SlugTakenException)
        {
            return Log("create", project.Id, new WriteResult<ProjectDto>(WriteStatus.SlugTaken));
        }

        await refresher.RefreshAsync(RevalidationTags.ForProjectChange(project.Slug), Kind);
        return Log("create", project.Id, new WriteResult<ProjectDto>(WriteStatus.Created, AdminContentMapper.ToDto(project)));
    }

    public async Task<WriteResult<ProjectDto>> UpdateAsync(Guid id, int expectedVersion, ProjectRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("update", id, refused);
        }

        var project = scope.Entity!;
        var factIssues = new List<ContentIssue>();
        var edit = WithFacts(
            new ProjectEdit(
                string.IsNullOrWhiteSpace(request.Slug) ? project.Slug : request.Slug.Trim(),
                AdminContentMapper.ToText(request.Title),
                AdminContentMapper.ToText(request.Summary),
                AdminContentMapper.ToText(request.Body)),
            request,
            factIssues);
        var previousSlug = project.Slug;

        // One answer with every problem: the ones found while reading the facts and the ones in the text, slug and facts of the edit.
        IReadOnlyList<ContentIssue> issues = factIssues.Count > 0 ? [.. factIssues.Concat(project.Validate(edit)).Distinct()] : project.Edit(edit);
        var (markdownErrors, mediaIds) = AdminContentSupport.CheckMarkdown(markdown, "body", edit.Body);
        var errors = AdminContentSupport.ToErrors(issues).Concat(markdownErrors).ToList();
        if (errors.Count > 0)
        {
            return Log("update", id, new WriteResult<ProjectDto>(WriteStatus.Invalid, Errors: errors));
        }

        if (edit.Slug != previousSlug && await scope.FindSlugConflictAsync(edit.Slug, cancellationToken) is { } conflict)
        {
            return Log("update", id, new WriteResult<ProjectDto>(WriteStatus.SlugTaken, Conflict: conflict));
        }

        var missing = await scope.MissingMediaAsync([.. mediaIds], cancellationToken);
        if (missing.Count > 0)
        {
            return Log("update", id, MediaNotInLibrary());
        }

        // The cover goes through the code the cover endpoint of the library uses (BR10.3); the form's own version bump covers it.
        if (request.CoverMediaId != project.CoverMediaId && !await scope.SetCoverAsync(request.CoverMediaId, cancellationToken))
        {
            return Log("update", id, new WriteResult<ProjectDto>(WriteStatus.MediaNotFound));
        }

        await scope.SetBodyUsagesAsync([.. mediaIds], cancellationToken);
        try
        {
            await scope.CommitAsync(cancellationToken);
        }
        catch (SlugTakenException)
        {
            return Log("update", id, new WriteResult<ProjectDto>(WriteStatus.SlugTaken));
        }

        await refresher.RefreshAsync(RevalidationTags.ForProjectChange(project.Slug, previousSlug == project.Slug ? null : previousSlug), Kind);
        return Log("update", id, new WriteResult<ProjectDto>(WriteStatus.Ok, AdminContentMapper.ToDto(project)));
    }

    /// <summary>
    /// Adds the facts of the request (featured, links, metrics, tags, running-system block) to an edit. A part the request does not
    /// carry stays null and so stays as stored; a part that breaks a rule becomes an issue and nothing is saved.
    /// </summary>
    private static ProjectEdit WithFacts(ProjectEdit edit, ProjectRequest request, List<ContentIssue> issues)
    {
        IReadOnlyList<ProjectMetric>? metrics = null;
        if (request.Metrics is { } metricRequests)
        {
            var built = new List<ProjectMetric>();
            foreach (var metric in metricRequests)
            {
                ContentChecks.Guard(issues, () => built.Add(new ProjectMetric(AdminContentMapper.ToText(metric.Label), metric.Value ?? string.Empty, metric.DisplayOrder)));
            }

            metrics = built;
        }

        IReadOnlyList<Tag>? tags = null;
        if (request.Tags is { } tagRequests)
        {
            var built = new List<Tag>();
            foreach (var (name, order) in tagRequests.Select((name, order) => (name, order)))
            {
                ContentChecks.Guard(issues, () => built.Add(new Tag(name ?? string.Empty, order)));
            }

            tags = built;
        }

        ProductionSystemBlock? block = null;
        if (request.ProductionSystem is { } system)
        {
            ContentChecks.Guard(issues, () => block = new ProductionSystemBlock(
                AdminContentMapper.ToText(system.Scale),
                AdminContentMapper.ToText(system.Architecture),
                AdminContentMapper.ToText(system.TradeOffs),
                AdminContentMapper.ToText(system.MeasuredResults)));
        }

        DateOnly? start = null;
        DateOnly? end = null;
        var clearPeriod = false;
        if (request.Period is { } period)
        {
            clearPeriod = period.Start is null && period.End is null;
            if (period.Start is not null)
            {
                ContentChecks.Guard(issues, () => start = ParseMonth(period.Start, "period.start"));
            }

            if (period.End is not null)
            {
                ContentChecks.Guard(issues, () => end = ParseMonth(period.End, "period.end"));
            }

            if (period.Start is null && period.End is not null)
            {
                issues.Add(new ContentIssue("period.start", ContentIssue.MissingField));
            }
        }

        return edit with
        {
            CaseTitle = request.CaseTitle is null ? null : AdminContentMapper.ToText(request.CaseTitle),
            CaseLead = request.CaseLead is null ? null : AdminContentMapper.ToText(request.CaseLead),
            Place = request.Place is null ? null : AdminContentMapper.ToText(request.Place),
            StartMonth = start,
            EndMonth = end,
            ClearPeriod = clearPeriod,
            FlowScenario = request.FlowScenario,
            ClearFlowScenario = request.ClearFlowScenario == true,
            Showcase = request.Showcase,
            Featured = request.Featured,
            RepositoryUrl = request.RepositoryUrl,
            DemoUrl = request.DemoUrl,
            Metrics = metrics,
            Tags = tags,
            ProductionSystem = block,
        };
    }

    private static DateOnly ParseMonth(string value, string field) =>
        DateOnly.TryParseExact(value + "-01", "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var month)
            ? month
            : throw new ContentValidationException(field, "must be a month as yyyy-MM");

    public Task<WriteResult<PublishedResponse<ProjectDto>>> PublishAsync(Guid id, int expectedVersion, IReadOnlyList<string>? languages, CancellationToken cancellationToken) =>
        ChangePublicationAsync(id, expectedVersion, languages, publish: true, cancellationToken);

    public Task<WriteResult<PublishedResponse<ProjectDto>>> UnpublishAsync(Guid id, int expectedVersion, IReadOnlyList<string>? languages, CancellationToken cancellationToken) =>
        ChangePublicationAsync(id, expectedVersion, languages, publish: false, cancellationToken);

    public async Task<WriteResult<ProjectDto>> TrashAsync(Guid id, int expectedVersion, CancellationToken cancellationToken)
    {
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("trash", id, refused);
        }

        scope.Entity!.MoveToTrash(clock.GetUtcNow());
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProjectChange(scope.Entity.Slug), Kind);
        return Log("trash", id, new WriteResult<ProjectDto>(WriteStatus.Deleted, AdminContentMapper.ToDto(scope.Entity)));
    }

    public async Task<WriteResult<ProjectDto>> RestoreAsync(Guid id, int expectedVersion, CancellationToken cancellationToken)
    {
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (GateTrashed(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("restore", id, refused);
        }

        scope.Entity!.Restore();
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProjectChange(scope.Entity.Slug), Kind);
        return Log("restore", id, new WriteResult<ProjectDto>(WriteStatus.Ok, AdminContentMapper.ToDto(scope.Entity)));
    }

    public async Task<WriteResult<ProjectDto>> ErasePermanentlyAsync(Guid id, int expectedVersion, CancellationToken cancellationToken)
    {
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (GateTrashed(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("erase", id, refused);
        }

        var slug = scope.Entity!.Slug;
        await scope.ErasePermanentlyAsync(cancellationToken);
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProjectChange(slug), Kind);
        return Log("erase", id, new WriteResult<ProjectDto>(WriteStatus.Deleted));
    }

    private async Task<WriteResult<PublishedResponse<ProjectDto>>> ChangePublicationAsync(
        Guid id,
        int expectedVersion,
        IReadOnlyList<string>? names,
        bool publish,
        CancellationToken cancellationToken)
    {
        var action = publish ? "publish" : "unpublish";
        var languages = AdminContentSupport.ParseLanguages(names);
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log(action, id, Convert(refused));
        }

        if (languages is null)
        {
            return Log(action, id, new WriteResult<PublishedResponse<ProjectDto>>(WriteStatus.Invalid, Errors: [new FieldError("languages", ContentIssue.Invalid)]));
        }

        var project = scope.Entity!;
        var result = publish ? project.Publish(languages, clock.GetUtcNow()) : project.Unpublish(languages);
        if (!result.Succeeded)
        {
            return Log(action, id, new WriteResult<PublishedResponse<ProjectDto>>(WriteStatus.Invalid, Errors: AdminContentSupport.ToErrors(result.Issues)));
        }

        if (result.Changed)
        {
            await scope.CommitAsync(cancellationToken);
            await refresher.RefreshAsync(RevalidationTags.ForProjectChange(project.Slug), Kind);
        }

        // One language is live and the other is not: the owner is told which one is missing (BR2.2).
        var warnings = project.Publication.AnyPublished
            ? new[] { ContentLanguage.Vi, ContentLanguage.En }
                .Where(language => !project.Publication.IsPublished(language))
                .Select(language => $"missing_translation:{AdminContentSupport.Lang(language)}")
                .ToList()
            : [];
        return Log(action, id, new WriteResult<PublishedResponse<ProjectDto>>(WriteStatus.Ok, new PublishedResponse<ProjectDto>(AdminContentMapper.ToDto(project), warnings), Warnings: warnings));
    }

    /// <summary>Not found, then an old version, then the trash (BR9.5). Null means the write may go on.</summary>
    private static WriteResult<ProjectDto>? Gate(Project? project, int expectedVersion)
    {
        if (project is null)
        {
            return new WriteResult<ProjectDto>(WriteStatus.NotFound);
        }

        if (project.Version != expectedVersion)
        {
            return new WriteResult<ProjectDto>(WriteStatus.VersionConflict, Current: AdminContentMapper.ToDto(project));
        }

        return project.DeletedAt is not null ? new WriteResult<ProjectDto>(WriteStatus.ProjectDeleted) : null;
    }

    private static WriteResult<ProjectDto>? GateTrashed(Project? project, int expectedVersion)
    {
        if (project is null)
        {
            return new WriteResult<ProjectDto>(WriteStatus.NotFound);
        }

        if (project.Version != expectedVersion)
        {
            return new WriteResult<ProjectDto>(WriteStatus.VersionConflict, Current: AdminContentMapper.ToDto(project));
        }

        return project.DeletedAt is null ? new WriteResult<ProjectDto>(WriteStatus.ProjectNotDeleted) : null;
    }

    private static WriteResult<PublishedResponse<ProjectDto>> Convert(WriteResult<ProjectDto> result) =>
        new(result.Status, Current: result.Current, Errors: result.Errors);

    /// <summary>An image in the text that is not in the library (BR4.7); the ids are not named, only the field.</summary>
    private static WriteResult<ProjectDto> MediaNotInLibrary() =>
        new(WriteStatus.Invalid, Errors: [new FieldError("body", "media_not_found")]);

    private WriteResult<T> Log<T>(string action, Guid id, WriteResult<T> result)
    {
        LogWrite(Kind, action, id, result.Status.ToString());
        return result;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Content {Kind} {Action} {Id}: {Outcome}")]
    private partial void LogWrite(string kind, string action, Guid id, string outcome);
}
