using System.Diagnostics;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Content;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Branding;

namespace Portfolio.Application.Branding;

/// <summary>
/// The branding settings (flows 1 to 7 of U11): the raw read for the admin screen, the save of the whole record under a version, and the
/// public read of what the site shows. One record; a save is all or nothing (BR21.3) and tells the public site afterwards (BR21.6).
/// The log never holds the site name or the copyright text, only what happened and which groups changed (D-O1).
/// </summary>
public sealed partial class BrandingService(
    IBrandingRepository repository,
    ContentRefresher refresher,
    ILogger<BrandingService> logger)
{
    public const string Kind = "branding";

    /// <summary>The language of a request with no <c>lang</c> or one that is not <c>vi</c> or <c>en</c> (contract C11).</summary>
    public const string DefaultLanguage = "en";

    /// <summary>The settings as saved, for the form; every default at version 0 before the first save (BR21.1).</summary>
    public async Task<BrandingSettingsDto> GetAdminAsync(CancellationToken cancellationToken) =>
        await ToDtoAsync(await repository.GetAsync(cancellationToken), cancellationToken);

    /// <summary>
    /// Saves the whole record. The order is fixed: the version of <c>If-Match</c> first (an old version wins and is a conflict whatever
    /// else is wrong), then every field at once; nothing is stored when anything is wrong (BR21.1, BR21.3).
    /// </summary>
    public async Task<WriteResult<BrandingSettingsDto>> SaveAsync(int expectedVersion, BrandingSettingsRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var started = Stopwatch.GetTimestamp();
        var draft = ToDraft(request);
        try
        {
            return await SaveCoreAsync(expectedVersion, draft, request.ClosingTitle is null, request.ClosingText is null, started, cancellationToken);
        }
        catch (BrandingMediaMissingException)
        {
            // An image was deleted between the check and the write (BR22.6). Everything was rolled back: tell which image is gone.
            var gone = BrandingRules.Validate(draft, await ImageSizesAsync(draft, cancellationToken))
                .Where(issue => issue.Code == BrandingIssueCodes.MediaNotFound)
                .Select(ToError)
                .ToList();
            if (gone.Count == 0)
            {
                gone.Add(new FieldError("media", BrandingIssueCodes.MediaNotFound));
            }

            return Finish(new WriteResult<BrandingSettingsDto>(WriteStatus.Invalid, Errors: gone), expectedVersion, expectedVersion, started);
        }
    }

    /// <summary>
    /// What the site shows, decided here (contract C11): the logo of each site by BR22.1, the site name resolved by BR21.4 and the alt
    /// text of the language. The copyright text is the raw template; the client puts the year and the name in (BR25.2). Nothing that is
    /// not needed to draw the site leaves this method (BR21.2, D-S2).
    /// </summary>
    public async Task<PublicBranding> GetPublicAsync(string? lang, CancellationToken cancellationToken)
    {
        var language = (lang is "vi" or "en") ? lang : DefaultLanguage;
        var settings = await repository.GetAsync(cancellationToken);
        var draft = settings?.ToDraft() ?? BrandingDraft.Default;

        // The profile is read only when the saved name is empty (D-P5).
        var profileName = BrandingRules.Clean(draft.SiteName) is null
            ? await repository.GetProfileNameAsync(language, cancellationToken)
            : null;
        var images = (await repository.GetDimensionsAsync(draft.MediaIds, cancellationToken)).ToDictionary(item => item.Id);

        PublicImage? ImageOf(Guid? id)
        {
            if (id is not { } value || !images.TryGetValue(value, out var image))
            {
                return null;
            }

            return new PublicImage(image.PublicPath, image.Width, image.Height, BrandingRules.Clean(language == "vi" ? image.AltVi : image.AltEn));
        }

        PublicSiteBranding SiteOf(string themeId, LogoIds own)
        {
            var selection = BrandingRules.ChooseLogo(own, draft.SharedLogo);
            PublicThemedLogo? logo = null;
            if (selection is not null && ImageOf(selection.Light) is { } light)
            {
                logo = new PublicThemedLogo(light, ImageOf(selection.Dark));
            }

            return new PublicSiteBranding(themeId, logo);
        }

        return new PublicBranding(
            BrandingRules.ResolveSiteName(draft.SiteName, profileName),
            BrandingRules.Clean(draft.CopyrightText),
            draft.LogoDisplayMode ?? LogoDisplayModes.BesideName,
            ImageOf(draft.FaviconMediaId),
            SiteOf(draft.PublicThemeId ?? ThemeIds.Workshop, draft.PublicLogo),
            SiteOf(draft.AdminThemeId ?? ThemeIds.Workshop, draft.AdminLogo),
            BrandingRules.Clean(language == "vi" ? draft.ClosingTitleVi : draft.ClosingTitleEn),
            BrandingRules.Clean(language == "vi" ? draft.ClosingTextVi : draft.ClosingTextEn));
    }

    private async Task<WriteResult<BrandingSettingsDto>> SaveCoreAsync(int expectedVersion, BrandingDraft draft, bool keepClosingTitle, bool keepClosingText, long started, CancellationToken cancellationToken)
    {
        await using var scope = await repository.OpenAsync(cancellationToken);
        var current = scope.Entity;
        var versionBefore = current?.Version ?? 0;
        if (versionBefore != expectedVersion)
        {
            return Finish(
                new WriteResult<BrandingSettingsDto>(WriteStatus.VersionConflict, Current: await ToDtoAsync(current, cancellationToken)),
                versionBefore,
                versionBefore,
                started);
        }

        var issues = BrandingRules.Validate(draft, await ImageSizesAsync(draft, cancellationToken));
        if (issues.Count > 0)
        {
            return Finish(new WriteResult<BrandingSettingsDto>(WriteStatus.Invalid, Errors: issues.Select(ToError).ToList()), versionBefore, versionBefore, started);
        }

        var stored = current?.ToDraft() ?? BrandingDraft.Default;

        // A request that does not carry the closing text (null, not empty) leaves what is stored, so a client that does not know the
        // fields does not wipe them. An object with empty texts clears them.
        if (keepClosingTitle || keepClosingText)
        {
            draft = draft with
            {
                ClosingTitleVi = keepClosingTitle ? stored.ClosingTitleVi : draft.ClosingTitleVi,
                ClosingTitleEn = keepClosingTitle ? stored.ClosingTitleEn : draft.ClosingTitleEn,
                ClosingTextVi = keepClosingText ? stored.ClosingTextVi : draft.ClosingTextVi,
                ClosingTextEn = keepClosingText ? stored.ClosingTextEn : draft.ClosingTextEn,
            };
        }

        var changed = BrandingRules.ChangedGroups(stored, draft);
        SiteSettings settings;
        if (current is null)
        {
            settings = SiteSettings.Create(draft);
            scope.Add(settings);
        }
        else
        {
            current.Update(draft);
            settings = current;
        }

        await scope.SetImageUsagesAsync(draft.LogoMediaIds, draft.FaviconMediaId, cancellationToken);
        await scope.CommitAsync(cancellationToken);

        // The save is done and its answer does not wait for this: a failure is logged by the refresher and never reaches the caller.
        await refresher.RefreshAsync(RevalidationTags.ForBrandingChange(), Kind);
        return Finish(
            new WriteResult<BrandingSettingsDto>(WriteStatus.Ok, await ToDtoAsync(settings, cancellationToken)),
            versionBefore,
            settings.Version,
            started,
            string.Join(',', changed));
    }

    private async Task<IReadOnlyDictionary<Guid, ImageSize>> ImageSizesAsync(BrandingDraft draft, CancellationToken cancellationToken)
    {
        var found = await repository.GetDimensionsAsync(draft.MediaIds, cancellationToken);
        return found.ToDictionary(item => item.Id, item => new ImageSize(item.Width, item.Height));
    }

    private async Task<BrandingSettingsDto> ToDtoAsync(SiteSettings? settings, CancellationToken cancellationToken)
    {
        var draft = settings?.ToDraft() ?? BrandingDraft.Default;
        var images = (await repository.GetDimensionsAsync(draft.MediaIds, cancellationToken)).ToDictionary(item => item.Id);

        MediaRef? RefOf(Guid? id)
        {
            if (id is not { } value)
            {
                return null;
            }

            return images.TryGetValue(value, out var image) ? new MediaRef(value, image.PublicPath, image.Width, image.Height) : new MediaRef(value);
        }

        LogoSet SetOf(LogoIds ids) => new(RefOf(ids.Light), RefOf(ids.Dark));

        return new BrandingSettingsDto(
            draft.SiteName,
            draft.CopyrightText,
            draft.LogoDisplayMode ?? LogoDisplayModes.BesideName,
            draft.PublicThemeId ?? ThemeIds.Workshop,
            draft.AdminThemeId ?? ThemeIds.Workshop,
            SetOf(draft.SharedLogo),
            SetOf(draft.PublicLogo),
            SetOf(draft.AdminLogo),
            RefOf(draft.FaviconMediaId),
            settings?.Version ?? 0,
            settings?.UpdatedAt,
            new Localized(draft.ClosingTitleVi, draft.ClosingTitleEn),
            new Localized(draft.ClosingTextVi, draft.ClosingTextEn));
    }

    private static BrandingDraft ToDraft(BrandingSettingsRequest request) => new(
        request.SiteName,
        request.CopyrightText,
        request.LogoDisplayMode,
        request.PublicTheme,
        request.AdminTheme,
        IdsOf(request.SharedLogo),
        IdsOf(request.PublicLogo),
        IdsOf(request.AdminLogo),
        request.Favicon?.MediaId)
    {
        ClosingTitleVi = request.ClosingTitle?.Vi,
        ClosingTitleEn = request.ClosingTitle?.En,
        ClosingTextVi = request.ClosingText?.Vi,
        ClosingTextEn = request.ClosingText?.En,
    };

    private static LogoIds IdsOf(LogoSet? set) => new(set?.Light?.MediaId, set?.Dark?.MediaId);

    private static FieldError ToError(BrandingIssue issue) => new(issue.Field, issue.Code, Detail: issue.Detail);

    /// <summary>
    /// Logs how the save ended and hands the result on: the status, the version before and after, the groups that changed, the fields and
    /// codes of the errors and the time taken (NFR23.13, NFR22.15). Never a value a person typed, and never the detail of an error.
    /// </summary>
    private WriteResult<BrandingSettingsDto> Finish(WriteResult<BrandingSettingsDto> result, int versionBefore, int versionAfter, long started, string groups = "")
    {
        var errors = string.Join(',', (result.Errors ?? []).Select(error => $"{error.Field}:{error.Code}"));
        LogSaved(result.Status.ToString(), versionBefore, versionAfter, groups, errors, Math.Round(Stopwatch.GetElapsedTime(started).TotalMilliseconds, 3));
        return result;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Branding save: {Outcome}, version {VersionBefore} to {VersionAfter}, groups {Groups}, errors {Errors}, {DurationMs} ms")]
    private partial void LogSaved(string outcome, int versionBefore, int versionAfter, string groups, string errors, double durationMs);
}
