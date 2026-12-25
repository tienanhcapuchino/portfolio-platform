namespace Portfolio.Domain.Branding;

/// <summary>The light and the dark image of one logo set; only an image id, never an address (BR22.6, D-S4).</summary>
public sealed record LogoIds(Guid? Light, Guid? Dark)
{
    public static LogoIds None { get; } = new(null, null);

    public IEnumerable<Guid> Ids => new[] { Light, Dark }.OfType<Guid>();
}

/// <summary>The logo a site shows: the light image and, when the set has one, the dark image (BR22.1, BR22.2).</summary>
public sealed record LogoSelection(Guid Light, Guid? Dark)
{
    /// <summary>The image the dark theme uses: the dark image, else the light image of the same logo (BR22.2).</summary>
    public Guid DarkOrLight => Dark ?? Light;
}

/// <summary>The size of an image of the library, from the library (contract C9b).</summary>
public readonly record struct ImageSize(int Width, int Height);

/// <summary>One thing wrong with a save: the field as the API names it, a stable code and, for an unknown placeholder, the pair.</summary>
public sealed record BrandingIssue(string Field, string Code, string? Detail = null);

/// <summary>
/// What a save of the settings carries (contract C12). The theme and the display mode are text because the request can carry a value
/// that is not one of the known codes; <see cref="BrandingRules.Validate"/> tells which.
/// </summary>
public sealed record BrandingDraft(
    string? SiteName,
    string? CopyrightText,
    string? LogoDisplayMode,
    string? PublicThemeId,
    string? AdminThemeId,
    LogoIds SharedLogo,
    LogoIds PublicLogo,
    LogoIds AdminLogo,
    Guid? FaviconMediaId)
{
    /// <summary>The closing section of the public home page (U15): a title and a sentence, each in both languages. Plain text; empty is none.</summary>
    public string? ClosingTitleVi { get; init; }

    public string? ClosingTitleEn { get; init; }

    public string? ClosingTextVi { get; init; }

    public string? ClosingTextEn { get; init; }

    /// <summary>What the site shows when nothing is saved: the look before U11 (BR21.5).</summary>
    public static BrandingDraft Default { get; } = new(
        null,
        null,
        LogoDisplayModes.BesideName,
        ThemeIds.Workshop,
        ThemeIds.Workshop,
        LogoIds.None,
        LogoIds.None,
        LogoIds.None,
        null);

    /// <summary>Every image of the draft once: the logos of the three sets and the favicon.</summary>
    public IReadOnlyList<Guid> MediaIds =>
        SharedLogo.Ids.Concat(PublicLogo.Ids).Concat(AdminLogo.Ids).Concat(new[] { FaviconMediaId }.OfType<Guid>()).Distinct().ToList();

    /// <summary>The images of the logos only (the usage rows of role logo, BR22.5).</summary>
    public IReadOnlyList<Guid> LogoMediaIds =>
        SharedLogo.Ids.Concat(PublicLogo.Ids).Concat(AdminLogo.Ids).Distinct().ToList();
}
