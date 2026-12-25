using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Portfolio.Domain.Branding;

/// <summary>
/// The rules of the branding settings, as plain functions so the server and the tests share one source: the values a save accepts
/// (BR22.3, BR22.4, BR23.1, BR24.1, BR25.1, BR25.3, BR25.4), the placeholders of the copyright text (BR25.1, BR25.2), the site name
/// that shows (BR21.4) and the logo that shows (BR22.1, BR22.2).
/// </summary>
public static partial class BrandingRules
{
    /// <summary>The copyright text when none is saved (BR21.5, BR25.2).</summary>
    public const string DefaultCopyrightTemplate = "© {year} {name}";

    /// <summary>The site name when neither the settings nor the profile have one: the fallback the web already uses (BR21.4).</summary>
    public const string FallbackSiteName = "Portfolio";

    public const string YearPlaceholder = "{year}";
    public const string NamePlaceholder = "{name}";

    /// <summary>The text without spaces at both ends, or null when nothing is left (BR25.3).</summary>
    public static string? Clean(string? text)
    {
        var trimmed = text?.Trim();
        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }

    /// <summary>The length in Unicode code points, the unit of every length rule (as the browser counts it).</summary>
    public static int LengthOf(string text)
    {
        ArgumentNullException.ThrowIfNull(text);
        return text.EnumerateRunes().Count();
    }

    /// <summary>True when the text holds a control character, a line break included (BR25.4).</summary>
    public static bool HasControlCharacters(string text)
    {
        ArgumentNullException.ThrowIfNull(text);
        foreach (var rune in text.EnumerateRunes())
        {
            if (Rune.IsControl(rune))
            {
                return true;
            }
        }

        return false;
    }

    /// <summary>
    /// The first pair of braces that is not <c>{year}</c> or <c>{name}</c>, or null (BR25.1). A pair is a <c>{</c>, text with no brace
    /// and a <c>}</c>: <c>{}</c>, <c>{ year }</c> and <c>{Year}</c> are unknown, <c>{year</c> is plain text, and in <c>{{year}}</c>
    /// the inner pair is the placeholder.
    /// </summary>
    public static string? FirstUnknownPlaceholder(string? text)
    {
        if (string.IsNullOrEmpty(text))
        {
            return null;
        }

        foreach (Match pair in PlaceholderPair().Matches(text))
        {
            if (pair.Value is not (YearPlaceholder or NamePlaceholder))
            {
                return pair.Value;
            }
        }

        return null;
    }

    /// <summary>
    /// The text the visitor sees (BR25.2): one pass that puts the year and the site name in; what is put in is not scanned again, so a
    /// site name that holds <c>{year}</c> shows as written. An empty or missing text is the default template. A pair that is neither
    /// placeholder (old data; a save refuses it) stays as written.
    /// </summary>
    public static string ReplacePlaceholders(string? template, int year, string siteName)
    {
        ArgumentNullException.ThrowIfNull(siteName);
        var source = Clean(template) ?? DefaultCopyrightTemplate;
        return PlaceholderPair().Replace(source, pair => pair.Value switch
        {
            YearPlaceholder => year.ToString(CultureInfo.InvariantCulture),
            NamePlaceholder => siteName,
            _ => pair.Value,
        });
    }

    /// <summary>The site name that shows: the saved name, else the name in the profile, else the fallback (BR21.4).</summary>
    public static string ResolveSiteName(string? siteName, string? profileName) =>
        Clean(siteName) ?? Clean(profileName) ?? FallbackSiteName;

    /// <summary>
    /// The logo of one site (BR22.1): its own set when it has a light image, else the shared set, else none. The dark theme uses
    /// <see cref="LogoSelection.DarkOrLight"/> (BR22.2).
    /// </summary>
    public static LogoSelection? ChooseLogo(LogoIds? own, LogoIds? shared)
    {
        var chosen = own is { Light: not null } ? own : shared is { Light: not null } ? shared : null;
        return chosen?.Light is { } light ? new LogoSelection(light, chosen.Dark) : null;
    }

    /// <summary>The code that refuses a favicon, or null when it is square and at least the minimum edge (BR23.1).</summary>
    public static string? FaviconIssueOf(ImageSize size)
    {
        if (size.Width != size.Height)
        {
            return BrandingIssueCodes.FaviconNotSquare;
        }

        return size.Width < BrandingLimits.FaviconMinEdge ? BrandingIssueCodes.FaviconTooSmall : null;
    }

    /// <summary>The draft with its two texts cleaned: no space at both ends, empty becomes null (BR25.3). What is stored.</summary>
    public static BrandingDraft Normalize(BrandingDraft draft)
    {
        ArgumentNullException.ThrowIfNull(draft);
        return draft with
        {
            SiteName = Clean(draft.SiteName),
            CopyrightText = Clean(draft.CopyrightText),
            ClosingTitleVi = Clean(draft.ClosingTitleVi),
            ClosingTitleEn = Clean(draft.ClosingTitleEn),
            ClosingTextVi = Clean(draft.ClosingTextVi),
            ClosingTextEn = Clean(draft.ClosingTextEn),
        };
    }

    /// <summary>
    /// Every reason a draft cannot be saved, all at once (BR21.3). <paramref name="images"/> holds the images of the draft that the
    /// library has, with their size: an image that is not there is <c>media_not_found</c> (BR22.6).
    /// </summary>
    public static IReadOnlyList<BrandingIssue> Validate(BrandingDraft draft, IReadOnlyDictionary<Guid, ImageSize> images)
    {
        ArgumentNullException.ThrowIfNull(draft);
        ArgumentNullException.ThrowIfNull(images);
        var issues = new List<BrandingIssue>();

        if (!ThemeIds.IsKnown(draft.PublicThemeId))
        {
            issues.Add(new BrandingIssue(BrandingFields.PublicTheme, BrandingIssueCodes.InvalidTheme));
        }

        if (!ThemeIds.IsKnown(draft.AdminThemeId))
        {
            issues.Add(new BrandingIssue(BrandingFields.AdminTheme, BrandingIssueCodes.InvalidTheme));
        }

        if (!LogoDisplayModes.IsKnown(draft.LogoDisplayMode))
        {
            issues.Add(new BrandingIssue(BrandingFields.LogoDisplayMode, BrandingIssueCodes.InvalidDisplayMode));
        }

        var logoSets = new[]
        {
            (Name: BrandingFields.SharedLogo, Logo: draft.SharedLogo),
            (Name: BrandingFields.PublicLogo, Logo: draft.PublicLogo),
            (Name: BrandingFields.AdminLogo, Logo: draft.AdminLogo),
        };

        foreach (var (set, logo) in logoSets)
        {
            CheckLogoImages(issues, set, logo, images);
        }

        foreach (var (set, logo) in logoSets)
        {
            if (logo.Dark is not null && logo.Light is null)
            {
                issues.Add(new BrandingIssue(BrandingFields.Of(set, BrandingFields.Dark), BrandingIssueCodes.LogoLightRequired));
            }
        }

        if (draft.FaviconMediaId is { } favicon)
        {
            if (!images.TryGetValue(favicon, out var size))
            {
                issues.Add(new BrandingIssue(BrandingFields.Favicon, BrandingIssueCodes.MediaNotFound));
            }
            else if (FaviconIssueOf(size) is { } code)
            {
                issues.Add(new BrandingIssue(BrandingFields.Favicon, code));
            }
        }

        CheckText(issues, BrandingFields.SiteName, Clean(draft.SiteName), BrandingLimits.SiteNameMaxLength, checkPlaceholders: false);
        CheckText(issues, BrandingFields.CopyrightText, Clean(draft.CopyrightText), BrandingLimits.CopyrightTextMaxLength, checkPlaceholders: true);
        CheckText(issues, BrandingFields.ClosingTitleVi, Clean(draft.ClosingTitleVi), BrandingLimits.ClosingTitleMaxLength, checkPlaceholders: false);
        CheckText(issues, BrandingFields.ClosingTitleEn, Clean(draft.ClosingTitleEn), BrandingLimits.ClosingTitleMaxLength, checkPlaceholders: false);
        CheckText(issues, BrandingFields.ClosingTextVi, Clean(draft.ClosingTextVi), BrandingLimits.ClosingTextMaxLength, checkPlaceholders: false);
        CheckText(issues, BrandingFields.ClosingTextEn, Clean(draft.ClosingTextEn), BrandingLimits.ClosingTextMaxLength, checkPlaceholders: false);
        return issues;
    }

    /// <summary>The groups of the screen in which the two drafts differ (BR26.2); both are compared after cleaning the texts.</summary>
    public static IReadOnlyList<string> ChangedGroups(BrandingDraft before, BrandingDraft after)
    {
        ArgumentNullException.ThrowIfNull(before);
        ArgumentNullException.ThrowIfNull(after);
        before = Normalize(before);
        after = Normalize(after);
        var groups = new List<string>();
        if (before.LogoDisplayMode != after.LogoDisplayMode
            || before.SharedLogo != after.SharedLogo
            || before.PublicLogo != after.PublicLogo
            || before.AdminLogo != after.AdminLogo)
        {
            groups.Add(BrandingGroups.Logo);
        }

        if (before.FaviconMediaId != after.FaviconMediaId)
        {
            groups.Add(BrandingGroups.Favicon);
        }

        if (before.PublicThemeId != after.PublicThemeId || before.AdminThemeId != after.AdminThemeId)
        {
            groups.Add(BrandingGroups.Theme);
        }

        if (before.SiteName != after.SiteName
            || before.CopyrightText != after.CopyrightText
            || before.ClosingTitleVi != after.ClosingTitleVi
            || before.ClosingTitleEn != after.ClosingTitleEn
            || before.ClosingTextVi != after.ClosingTextVi
            || before.ClosingTextEn != after.ClosingTextEn)
        {
            groups.Add(BrandingGroups.Text);
        }

        return groups;
    }

    private static void CheckLogoImages(List<BrandingIssue> issues, string set, LogoIds logo, IReadOnlyDictionary<Guid, ImageSize> images)
    {
        if (logo.Light is { } light && !images.ContainsKey(light))
        {
            issues.Add(new BrandingIssue(BrandingFields.Of(set, BrandingFields.Light), BrandingIssueCodes.MediaNotFound));
        }

        if (logo.Dark is { } dark && !images.ContainsKey(dark))
        {
            issues.Add(new BrandingIssue(BrandingFields.Of(set, BrandingFields.Dark), BrandingIssueCodes.MediaNotFound));
        }
    }

    private static void CheckText(List<BrandingIssue> issues, string field, string? text, int maxLength, bool checkPlaceholders)
    {
        if (text is null)
        {
            return;
        }

        if (LengthOf(text) > maxLength)
        {
            issues.Add(new BrandingIssue(field, BrandingIssueCodes.TooLong));
        }

        if (checkPlaceholders && FirstUnknownPlaceholder(text) is { } pair)
        {
            issues.Add(new BrandingIssue(field, BrandingIssueCodes.UnknownPlaceholder, pair));
        }

        if (HasControlCharacters(text))
        {
            issues.Add(new BrandingIssue(field, BrandingIssueCodes.InvalidCharacters));
        }
    }

    [GeneratedRegex("\\{[^{}]*\\}")]
    private static partial Regex PlaceholderPair();
}
