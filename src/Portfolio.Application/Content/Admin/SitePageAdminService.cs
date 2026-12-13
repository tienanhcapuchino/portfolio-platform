using Microsoft.Extensions.Logging;
using Portfolio.Application.Content.Markdown;
using Portfolio.Application.Errors;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content.Admin;

/// <summary>Editing and publishing the static pages (flow 6): no create, no delete, a slug that never changes (BR8).</summary>
public sealed partial class SitePageAdminService(
    ISitePageAdminRepository repository,
    MarkdownRenderer markdown,
    ContentRefresher refresher,
    TimeProvider clock,
    ILogger<SitePageAdminService> logger)
{
    public const string Kind = "sitepage";

    public Task<IReadOnlyList<SitePageListItem>> ListAsync(CancellationToken cancellationToken) => repository.ListAsync(cancellationToken);

    public async Task<SitePageDto?> GetAsync(Guid id, CancellationToken cancellationToken) =>
        await repository.FindAsync(id, cancellationToken) is { } page ? AdminContentMapper.ToDto(page) : null;

    public async Task<WriteResult<SitePageDto>> UpdateAsync(Guid id, int expectedVersion, SitePageRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("update", id, refused);
        }

        var page = scope.Entity!;
        var body = AdminContentMapper.ToText(request.Body);
        var issues = page.Edit(AdminContentMapper.ToText(request.Title), body);
        var (markdownErrors, mediaIds) = AdminContentSupport.CheckMarkdown(markdown, "body", body);
        var errors = AdminContentSupport.ToErrors(issues).Concat(markdownErrors).ToList();
        if (errors.Count > 0)
        {
            return Log("update", id, new WriteResult<SitePageDto>(WriteStatus.Invalid, Errors: errors));
        }

        if ((await scope.MissingMediaAsync([.. mediaIds], cancellationToken)).Count > 0)
        {
            return Log("update", id, new WriteResult<SitePageDto>(WriteStatus.Invalid, Errors: [new FieldError("body", "media_not_found")]));
        }

        await scope.SetBodyUsagesAsync([.. mediaIds], cancellationToken);
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForPageChange(page.Slug), Kind);
        return Log("update", id, new WriteResult<SitePageDto>(WriteStatus.Ok, AdminContentMapper.ToDto(page)));
    }

    public Task<WriteResult<PublishedResponse<SitePageDto>>> PublishAsync(Guid id, int expectedVersion, IReadOnlyList<string>? languages, CancellationToken cancellationToken) =>
        ChangeAsync(id, expectedVersion, languages, publish: true, cancellationToken);

    public Task<WriteResult<PublishedResponse<SitePageDto>>> UnpublishAsync(Guid id, int expectedVersion, IReadOnlyList<string>? languages, CancellationToken cancellationToken) =>
        ChangeAsync(id, expectedVersion, languages, publish: false, cancellationToken);

    private async Task<WriteResult<PublishedResponse<SitePageDto>>> ChangeAsync(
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
            return Log(action, id, new WriteResult<PublishedResponse<SitePageDto>>(refused.Status, Current: refused.Current));
        }

        if (languages is null)
        {
            return Log(action, id, new WriteResult<PublishedResponse<SitePageDto>>(WriteStatus.Invalid, Errors: [new FieldError("languages", ContentIssue.Invalid)]));
        }

        var page = scope.Entity!;
        var result = publish ? page.Publish(languages, clock.GetUtcNow()) : page.Unpublish(languages);
        if (!result.Succeeded)
        {
            return Log(action, id, new WriteResult<PublishedResponse<SitePageDto>>(WriteStatus.Invalid, Errors: AdminContentSupport.ToErrors(result.Issues)));
        }

        if (result.Changed)
        {
            await scope.CommitAsync(cancellationToken);
            await refresher.RefreshAsync(RevalidationTags.ForPageChange(page.Slug), Kind);
        }

        var warnings = page.Publication.AnyPublished
            ? new[] { ContentLanguage.Vi, ContentLanguage.En }
                .Where(language => !page.Publication.IsPublished(language))
                .Select(language => $"missing_translation:{AdminContentSupport.Lang(language)}")
                .ToList()
            : [];
        return Log(action, id, new WriteResult<PublishedResponse<SitePageDto>>(WriteStatus.Ok, new PublishedResponse<SitePageDto>(AdminContentMapper.ToDto(page), warnings), Warnings: warnings));
    }

    private static WriteResult<SitePageDto>? Gate(SitePage? page, int expectedVersion)
    {
        if (page is null)
        {
            return new WriteResult<SitePageDto>(WriteStatus.NotFound);
        }

        return page.Version != expectedVersion
            ? new WriteResult<SitePageDto>(WriteStatus.VersionConflict, Current: AdminContentMapper.ToDto(page))
            : null;
    }

    private WriteResult<T> Log<T>(string action, Guid id, WriteResult<T> result)
    {
        LogWrite(Kind, action, id, result.Status.ToString());
        return result;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Content {Kind} {Action} {Id}: {Outcome}")]
    private partial void LogWrite(string kind, string action, Guid id, string outcome);
}
