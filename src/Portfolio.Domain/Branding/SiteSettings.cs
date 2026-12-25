using Portfolio.Domain.Common;

namespace Portfolio.Domain.Branding;

/// <summary>
/// The one branding record of the site: logo, favicon, theme, site name and copyright (ADR-U11-003). There is exactly one, with a
/// fixed id that the database also enforces. Before the first save there is no row and the site reads the defaults at version 0
/// (BR21.1, BR21.5). Every successful save writes the whole record and raises <see cref="Version"/> by one.
/// </summary>
public sealed class SiteSettings : Entity, IAuditable
{
    /// <summary>The id of the only row; a check constraint refuses any other (BR21.1).</summary>
    public static readonly Guid SingletonId = new("00000000-0000-0000-0000-000000000011");

    private SiteSettings()
    {
    }

    /// <summary>Starts at 1 at the first save; each save after that raises it by exactly one (BR21.1).</summary>
    public int Version { get; private set; } = 1;

    public string? SiteName { get; private set; }

    /// <summary>The raw text with the placeholders; shown after they are replaced (BR25.2).</summary>
    public string? CopyrightText { get; private set; }

    /// <summary>The closing section of the home page (U15): a title and a sentence in each language. Empty means the site's built-in words.</summary>
    public string? ClosingTitleVi { get; private set; }

    public string? ClosingTitleEn { get; private set; }

    public string? ClosingTextVi { get; private set; }

    public string? ClosingTextEn { get; private set; }

    public string LogoDisplayMode { get; private set; } = LogoDisplayModes.BesideName;

    public string PublicThemeId { get; private set; } = ThemeIds.Workshop;

    public string AdminThemeId { get; private set; } = ThemeIds.Workshop;

    public Guid? SharedLogoMediaId { get; private set; }

    public Guid? SharedLogoDarkMediaId { get; private set; }

    public Guid? PublicLogoMediaId { get; private set; }

    public Guid? PublicLogoDarkMediaId { get; private set; }

    public Guid? AdminLogoMediaId { get; private set; }

    public Guid? AdminLogoDarkMediaId { get; private set; }

    public Guid? FaviconMediaId { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public LogoIds SharedLogo => new(SharedLogoMediaId, SharedLogoDarkMediaId);

    public LogoIds PublicLogo => new(PublicLogoMediaId, PublicLogoDarkMediaId);

    public LogoIds AdminLogo => new(AdminLogoMediaId, AdminLogoDarkMediaId);

    /// <summary>
    /// The first save: a record at version 1. The draft is expected to have passed <see cref="BrandingRules.Validate"/>; the texts
    /// are cleaned here (BR25.3).
    /// </summary>
    public static SiteSettings Create(BrandingDraft draft)
    {
        var settings = new SiteSettings { Id = SingletonId };
        settings.Assign(draft);
        return settings;
    }

    /// <summary>Replaces every value with the draft and raises the version by one (BR21.1). The draft is expected to be valid.</summary>
    public void Update(BrandingDraft draft)
    {
        Assign(draft);
        Version++;
    }

    /// <summary>The values as a draft, to compare with a new one (which groups changed) and to show.</summary>
    public BrandingDraft ToDraft() => new(
        SiteName,
        CopyrightText,
        LogoDisplayMode,
        PublicThemeId,
        AdminThemeId,
        SharedLogo,
        PublicLogo,
        AdminLogo,
        FaviconMediaId)
    {
        ClosingTitleVi = ClosingTitleVi,
        ClosingTitleEn = ClosingTitleEn,
        ClosingTextVi = ClosingTextVi,
        ClosingTextEn = ClosingTextEn,
    };

    private void Assign(BrandingDraft draft)
    {
        ArgumentNullException.ThrowIfNull(draft);
        var clean = BrandingRules.Normalize(draft);
        if (!LogoDisplayModes.IsKnown(clean.LogoDisplayMode) || !ThemeIds.IsKnown(clean.PublicThemeId) || !ThemeIds.IsKnown(clean.AdminThemeId))
        {
            throw new ArgumentException("The draft has a theme or a display mode that is not known; validate it first.", nameof(draft));
        }

        SiteName = clean.SiteName;
        CopyrightText = clean.CopyrightText;
        ClosingTitleVi = clean.ClosingTitleVi;
        ClosingTitleEn = clean.ClosingTitleEn;
        ClosingTextVi = clean.ClosingTextVi;
        ClosingTextEn = clean.ClosingTextEn;
        LogoDisplayMode = clean.LogoDisplayMode!;
        PublicThemeId = clean.PublicThemeId!;
        AdminThemeId = clean.AdminThemeId!;
        SharedLogoMediaId = clean.SharedLogo.Light;
        SharedLogoDarkMediaId = clean.SharedLogo.Dark;
        PublicLogoMediaId = clean.PublicLogo.Light;
        PublicLogoDarkMediaId = clean.PublicLogo.Dark;
        AdminLogoMediaId = clean.AdminLogo.Light;
        AdminLogoDarkMediaId = clean.AdminLogo.Dark;
        FaviconMediaId = clean.FaviconMediaId;
    }
}
