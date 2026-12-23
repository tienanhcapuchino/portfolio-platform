using System.Text.Json.Serialization;
using Portfolio.Application.Content;

namespace Portfolio.Application.Branding;

// The bodies of the branding API: the admin write and read (contract C12) and the public read (contract C11).

/// <summary>
/// An image of the library in a setting (contract C12): the id is what is stored. <c>Path</c>, <c>Width</c> and <c>Height</c> are only
/// in an answer, to draw a thumbnail; the server ignores them when it receives them.
/// </summary>
public sealed record MediaRef(
    Guid MediaId,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Path = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Width = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] int? Height = null);

/// <summary>A logo in its light and dark variants; the dark one needs the light one (BR22.3).</summary>
public sealed record LogoSet(MediaRef? Light, MediaRef? Dark);

/// <summary>
/// The body of <c>PUT /api/admin/branding</c>. Every field is nullable so a missing one is a validation error with a name (for
/// example <c>invalid_theme</c>), not a failed model binding. The whole record is sent every time (BR21.3).
/// </summary>
public sealed record BrandingSettingsRequest(
    string? SiteName,
    string? CopyrightText,
    string? LogoDisplayMode,
    string? PublicTheme,
    string? AdminTheme,
    LogoSet? SharedLogo,
    LogoSet? PublicLogo,
    LogoSet? AdminLogo,
    MediaRef? Favicon,
    Localized? ClosingTitle = null,
    Localized? ClosingText = null);

/// <summary>
/// The settings as the admin screen reads them (schema BrandingSettings, contract C12). Before the first save it holds every default at
/// version 0 (BR21.1, BR21.5).
/// </summary>
public sealed record BrandingSettingsDto(
    string? SiteName,
    string? CopyrightText,
    string LogoDisplayMode,
    string PublicTheme,
    string AdminTheme,
    LogoSet SharedLogo,
    LogoSet PublicLogo,
    LogoSet AdminLogo,
    MediaRef? Favicon,
    int Version,
    DateTimeOffset? UpdatedAt,
    Localized? ClosingTitle = null,
    Localized? ClosingText = null);

/// <summary>An image as the public site draws it (schema Image, contract C11): the public path of the library, its size and its alt text.</summary>
public sealed record PublicImage(string Path, int Width, int Height, string? Alt);

/// <summary>The logo of one site: the light image and, when there is one, the dark image; null dark means use the light one (BR22.2).</summary>
public sealed record PublicThemedLogo(PublicImage Light, PublicImage? Dark);

/// <summary>What one site shows (schema SiteBranding): its theme and its logo, null when it has no logo image (BR22.1).</summary>
public sealed record PublicSiteBranding(string Theme, PublicThemedLogo? Logo);

/// <summary>
/// The answer of <c>GET /api/public/branding</c> (schema Branding, contract C11): only what is needed to draw the site (BR21.2, D-S2).
/// There is no version, no time of change and no image id as a field of its own; it is built by hand, field by field, so a column added
/// later does not leak out.
/// </summary>
public sealed record PublicBranding(
    string SiteName,
    string? CopyrightText,
    string LogoDisplayMode,
    PublicImage? Favicon,
    PublicSiteBranding Public,
    PublicSiteBranding Admin,
    string? ClosingTitle = null,
    string? ClosingText = null);
