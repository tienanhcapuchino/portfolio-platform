using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>
/// The CV layout of the admin (U12): read, save the draft, preview, publish and restore. The log holds what happened and the
/// versions, never a setting or a text of the CV.
/// </summary>
public sealed partial class CvLayoutService(
    ICvLayoutRepository repository,
    ICvDataReader reader,
    ICvPdfService pdf,
    TimeProvider clock,
    ILogger<CvLayoutService> logger)
{
    /// <summary>How long a preview waits for the one renderer of the process before it gives up.</summary>
    public static readonly TimeSpan PreviewGateWait = TimeSpan.FromMilliseconds(500);

    public async Task<CvLayoutState> GetAsync(CvLanguage language, CancellationToken cancellationToken) =>
        await ToStateAsync(await repository.GetAsync(language, cancellationToken), language, cancellationToken);

    public Task<WriteResult<CvLayoutState>> SaveDraftAsync(CvLanguage language, int expectedVersion, CvLayout draft, CancellationToken cancellationToken) =>
        WriteAsync("save", language, async (scope, source) =>
        {
            var record = scope.Record;
            if ((record?.Version ?? 0) != expectedVersion)
            {
                return Conflict;
            }

            var errors = Check(draft, source, language);
            if (errors.Count > 0)
            {
                return errors;
            }

            if (record is null)
            {
                scope.Add(CvLayoutRecord.Create(CvLanguages.Code(language), draft));
            }
            else
            {
                record.SaveDraft(draft);
            }

            return null;
        }, cancellationToken);

    public Task<WriteResult<CvLayoutState>> PublishAsync(CvLanguage language, int expectedVersion, int expectedPublishedVersion, CancellationToken cancellationToken) =>
        WriteAsync("publish", language, (scope, source) =>
        {
            var record = scope.Record;
            if (record is null || record.Version != expectedVersion || record.PublishedVersion != expectedPublishedVersion)
            {
                return Task.FromResult<IReadOnlyList<FieldError>?>(Conflict);
            }

            // Checked again: a chosen project may have been unpublished since the draft was saved.
            var errors = Check(record.Draft, source, language);
            if (errors.Count == 0)
            {
                record.Publish(clock.GetUtcNow());
            }

            return Task.FromResult<IReadOnlyList<FieldError>?>(errors.Count > 0 ? errors : null);
        }, cancellationToken);

    public Task<WriteResult<CvLayoutState>> RestoreAsync(CvLanguage language, int expectedPublishedVersion, CancellationToken cancellationToken) =>
        WriteAsync("restore", language, (scope, _) =>
        {
            var record = scope.Record;
            if ((record?.PublishedVersion ?? 0) != expectedPublishedVersion)
            {
                return Task.FromResult<IReadOnlyList<FieldError>?>(Conflict);
            }

            if (record?.PreviousPublished is null)
            {
                return Task.FromResult<IReadOnlyList<FieldError>?>([new FieldError("published", "nothing_to_restore")]);
            }

            record.Restore(clock.GetUtcNow());
            return Task.FromResult<IReadOnlyList<FieldError>?>(null);
        }, cancellationToken);

    /// <summary>The PDF of settings that need not be saved. Nothing is stored or kept, and no download is counted.</summary>
    public async Task<CvPreviewResult> PreviewAsync(CvLanguage language, CvLayout layout, CancellationToken cancellationToken)
    {
        var source = await reader.ReadAsync(cancellationToken);
        var errors = Check(layout, source, language);
        if (errors.Count > 0)
        {
            return new CvPreviewResult(CvPreviewStatus.Invalid, Errors: errors);
        }

        var data = CvAvailability.Build(source, language, layout);
        if (data is null)
        {
            return new CvPreviewResult(CvPreviewStatus.Unavailable);
        }

        var document = await pdf.TryRenderAsync(data, PreviewGateWait, cancellationToken);
        return document is null
            ? new CvPreviewResult(CvPreviewStatus.Busy)
            : new CvPreviewResult(
                CvPreviewStatus.Ok,
                new CvPreview(document.Content, PageObjects().Count(Encoding.Latin1.GetString(document.Content)), document.Fingerprint));
    }

    /// <summary>A change that finds an old version.</summary>
    private static readonly IReadOnlyList<FieldError> Conflict = [];

    /// <summary>
    /// Runs one change under the lock. The change answers null when it was made, <see cref="Conflict"/> or the wrong fields when it
    /// was not.
    /// </summary>
    private async Task<WriteResult<CvLayoutState>> WriteAsync(
        string action,
        CvLanguage language,
        Func<ICvLayoutScope, CvSource, Task<IReadOnlyList<FieldError>?>> change,
        CancellationToken cancellationToken)
    {
        var source = await reader.ReadAsync(cancellationToken);
        IReadOnlyList<FieldError>? errors;
        int version;
        int publishedVersion;
        await using (var scope = await repository.OpenAsync(language, cancellationToken))
        {
            errors = await change(scope, source);
            if (errors is null)
            {
                await scope.CommitAsync(cancellationToken);
            }

            version = scope.Record?.Version ?? 0;
            publishedVersion = scope.Record?.PublishedVersion ?? 0;
        }

        // Read again after the transaction, so the state is what is stored.
        var state = await GetAsync(language, cancellationToken);
        var result = errors is null
            ? new WriteResult<CvLayoutState>(WriteStatus.Ok, state)
            : ReferenceEquals(errors, Conflict)
                ? new WriteResult<CvLayoutState>(WriteStatus.VersionConflict, Current: state)
                : new WriteResult<CvLayoutState>(WriteStatus.Invalid, Errors: errors);
        LogWritten(action, CvLanguages.Code(language), result.Status.ToString(), version, publishedVersion);
        return result;
    }

    private static IReadOnlyList<FieldError> Check(CvLayout layout, CvSource source, CvLanguage language)
    {
        var errors = layout.Validate().Select(issue => new FieldError(issue.Field, issue.Code)).ToList();
        if (errors.Count == 0
            && layout.ProjectMode == CvProjectMode.Manual
            && layout.ProjectIds.Except(CvAvailability.ListedProjects(source, language).Select(item => item.Id)).Any())
        {
            errors.Add(new FieldError("projectIds", "not_public"));
        }

        return errors;
    }

    private async Task<CvLayoutState> ToStateAsync(CvLayoutRecord? record, CvLanguage language, CancellationToken cancellationToken)
    {
        var source = await reader.ReadAsync(cancellationToken);
        return new CvLayoutState(
            Shown(record?.Draft) ?? CvLayout.Default,
            record?.Version ?? 0,
            Shown(record?.Published),
            record?.PublishedVersion ?? 0,
            record?.PublishedAt,
            record?.PreviousPublished is not null,
            Enum.GetValues<CvTemplate>().Select(CvLayout.Preset).ToList(),
            CvAvailability.ListedProjects(source, language)
                .Select(item => new CvProjectChoice(item.Id, item.Slug, (language == CvLanguage.Vi ? item.Title.Vi : item.Title.En)!))
                .ToList());
    }

    /// <summary>A stored layout the rules refuse is shown as the default, which is what the public PDF does with it.</summary>
    private static CvLayout? Shown(CvLayout? stored) =>
        stored is null || stored.Validate().Count == 0 ? stored : CvLayout.Default;

    [GeneratedRegex(@"/Type\s*/Page\b")]
    private static partial Regex PageObjects();

    [LoggerMessage(Level = LogLevel.Information, Message = "CV layout {Action} in {Language}: {Outcome}, draft version {Version}, published version {PublishedVersion}")]
    private partial void LogWritten(string action, string language, string outcome, int version, int publishedVersion);
}

public enum CvPreviewStatus
{
    Ok,
    Invalid,
    Unavailable,
    Busy,
}

public sealed record CvPreviewResult(CvPreviewStatus Status, CvPreview? Preview = null, IReadOnlyList<FieldError>? Errors = null);
