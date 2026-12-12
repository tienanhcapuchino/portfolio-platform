using Microsoft.Extensions.Logging;
using Portfolio.Application.Revalidation;

namespace Portfolio.Application.Media;

/// <summary>The result of setting or removing a cover, for the API to turn into a status (contract C5c).</summary>
public sealed record CoverOutcome(CoverStatus Status, Guid? PreviousMediaId);

/// <summary>
/// Set, replace and remove the cover of a project (flows 3 and 4). The change and the usage row are saved by the repository in one
/// transaction; only after it succeeded is the public site told to refresh, and a failure of that call never undoes the save
/// (BR4.3, convention of C5).
/// </summary>
public sealed partial class ProjectCoverService(
    IProjectCoverRepository repository,
    IRevalidationNotifier notifier,
    ILogger<ProjectCoverService> logger)
{
    public Task<IReadOnlyList<ProjectOption>> ListOptionsAsync(CancellationToken cancellationToken) =>
        repository.ListOptionsAsync(cancellationToken);

    public async Task<CoverOutcome> SetCoverAsync(Guid projectId, Guid mediaId, CancellationToken cancellationToken)
    {
        var change = await repository.SetCoverAsync(projectId, mediaId, cancellationToken);
        if (change.Status == CoverStatus.Changed)
        {
            await RefreshAsync(change.ProjectSlug);
        }

        return new CoverOutcome(change.Status, change.PreviousMediaId);
    }

    public async Task<CoverOutcome> RemoveCoverAsync(Guid projectId, CancellationToken cancellationToken)
    {
        var change = await repository.RemoveCoverAsync(projectId, cancellationToken);
        if (change.Status == CoverStatus.Changed)
        {
            await RefreshAsync(change.ProjectSlug);
        }

        return new CoverOutcome(change.Status, change.PreviousMediaId);
    }

    private async Task RefreshAsync(string? slug)
    {
        if (string.IsNullOrEmpty(slug))
        {
            return;
        }

        try
        {
            await notifier.NotifyAsync(RevalidationTags.ForProjectChange(slug), CancellationToken.None);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // Saved already: the page shows the new cover at its next refresh (BR4.3).
            LogRefreshFailed(exception.GetType().Name);
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The public site could not be told about a cover change: {ErrorType}")]
    private partial void LogRefreshFailed(string errorType);
}
