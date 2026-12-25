namespace Portfolio.Domain.Branding;

/// <summary>
/// The five themes of the site (contract C13, BR24.1, ADR-0044): <c>workshop</c> is the base look, the others are colour sets of the
/// design tokens. The list is closed: no other code is accepted and none is ever turned into CSS (BR24.4). Until U15 the codes were
/// claude, ocean, forest, violet and slate; the migration maps them to workshop, blueprint, verdigris, arc and safety.
/// </summary>
public static class ThemeIds
{
    public const string Workshop = "workshop";
    public const string Safety = "safety";
    public const string Blueprint = "blueprint";
    public const string Verdigris = "verdigris";
    public const string Arc = "arc";

    public static IReadOnlyList<string> All { get; } = [Workshop, Safety, Blueprint, Verdigris, Arc];

    public static bool IsKnown(string? themeId) => themeId is not null && All.Contains(themeId);
}

/// <summary>How the logo shows in the header of the public site (BR22.4): next to the site name or in place of it.</summary>
public static class LogoDisplayModes
{
    public const string BesideName = "besideName";
    public const string ReplacesName = "replacesName";

    public static IReadOnlyList<string> All { get; } = [BesideName, ReplacesName];

    public static bool IsKnown(string? mode) => mode is not null && All.Contains(mode);
}

/// <summary>The limits of the branding settings (BR23.1, BR25.3); text lengths count Unicode code points.</summary>
public static class BrandingLimits
{
    public const int SiteNameMaxLength = 120;
    public const int CopyrightTextMaxLength = 500;
    public const int ClosingTitleMaxLength = 120;
    public const int ClosingTextMaxLength = 300;

    /// <summary>The shortest side of a favicon, in pixels; a favicon is also square.</summary>
    public const int FaviconMinEdge = 256;
}

/// <summary>The four groups of the settings screen (BR26.2); a save reports which of them changed.</summary>
public static class BrandingGroups
{
    public const string Logo = "logo";
    public const string Favicon = "favicon";
    public const string Theme = "theme";
    public const string Text = "text";
}

/// <summary>The names of the fields as the admin API shows them in <c>errors[].field</c> (contract C12).</summary>
public static class BrandingFields
{
    public const string PublicTheme = "publicTheme";
    public const string AdminTheme = "adminTheme";
    public const string LogoDisplayMode = "logoDisplayMode";
    public const string SiteName = "siteName";
    public const string CopyrightText = "copyrightText";
    public const string ClosingTitleVi = "closingTitle.vi";
    public const string ClosingTitleEn = "closingTitle.en";
    public const string ClosingTextVi = "closingText.vi";
    public const string ClosingTextEn = "closingText.en";
    public const string SharedLogo = "sharedLogo";
    public const string PublicLogo = "publicLogo";
    public const string AdminLogo = "adminLogo";
    public const string Favicon = "favicon";

    public const string Light = "light";
    public const string Dark = "dark";

    /// <summary>The field of one image of a logo set, for example <c>publicLogo.dark</c>.</summary>
    public static string Of(string logoSet, string variant) => $"{logoSet}.{variant}";
}

/// <summary>
/// The stable codes of <c>errors[].code</c> a save of the settings can return (contract C12, BR21.3). New codes are additive: a
/// client treats a code it does not know as a general error.
/// </summary>
public static class BrandingIssueCodes
{
    public const string InvalidTheme = "invalid_theme";
    public const string InvalidDisplayMode = "invalid_display_mode";
    public const string MediaNotFound = "media_not_found";
    public const string LogoLightRequired = "logo_light_required";
    public const string FaviconNotSquare = "favicon_not_square";
    public const string FaviconTooSmall = "favicon_too_small";
    public const string TooLong = "too_long";

    /// <summary>A pair of braces that is neither <c>{year}</c> nor <c>{name}</c> (BR25.1); the pair is in <c>detail</c>.</summary>
    public const string UnknownPlaceholder = "unknown_placeholder";

    /// <summary>A control character, a line break included, in a one line text (BR25.4).</summary>
    public const string InvalidCharacters = "invalid_characters";

    public static IReadOnlyList<string> All { get; } =
    [
        InvalidTheme, InvalidDisplayMode, MediaNotFound, LogoLightRequired, FaviconNotSquare, FaviconTooSmall, TooLong,
        UnknownPlaceholder, InvalidCharacters,
    ];
}
