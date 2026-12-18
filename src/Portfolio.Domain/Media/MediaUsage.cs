namespace Portfolio.Domain.Media;

/// <summary>
/// The kinds of place that can use an image: a project, a static page and the profile (U6), and the branding settings (U11);
/// posts come with U7.
/// </summary>
public static class MediaUsageKinds
{
    public const string Project = "project";
    public const string SitePage = "sitepage";
    public const string Profile = "profile";
    public const string SiteSettings = "sitesettings";

    public static IReadOnlyList<string> All { get; } = [Project, SitePage, Profile, SiteSettings];
}

/// <summary>
/// Where in the place the image is used (Q5): the cover of a project, an image inside a text, the avatar of the profile, and, for
/// the branding settings, any logo (shared, public, admin, light or dark) or the favicon (U11, BR22.5).
/// </summary>
public static class MediaUsageRoles
{
    public const string Cover = "cover";
    public const string Body = "body";
    public const string Avatar = "avatar";
    public const string Logo = "logo";
    public const string Favicon = "favicon";

    public static IReadOnlyList<string> All { get; } = [Cover, Body, Avatar, Logo, Favicon];
}

/// <summary>
/// One place that uses an image (ADR-002, ADR-003): the source of truth for "where is this image used".
/// Deleting an image that still has a usage is refused by the database (ON DELETE RESTRICT, BR3.2). A place may use the same
/// image in two roles, which are two rows; each write replaces only the rows of its own role (BR10.1).
/// </summary>
public sealed class MediaUsage
{
    private MediaUsage()
    {
    }

    public Guid MediaId { get; private set; }

    public string UsedByKind { get; private set; } = MediaUsageKinds.Project;

    public Guid UsedById { get; private set; }

    public string Role { get; private set; } = MediaUsageRoles.Cover;

    public static MediaUsage Create(Guid mediaId, string usedByKind, Guid usedById, string role = MediaUsageRoles.Cover)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(usedByKind);
        if (!MediaUsageKinds.All.Contains(usedByKind))
        {
            throw new ArgumentException("The kind of usage is not known.", nameof(usedByKind));
        }

        if (!MediaUsageRoles.All.Contains(role))
        {
            throw new ArgumentException("The role of usage is not known.", nameof(role));
        }

        return new MediaUsage { MediaId = mediaId, UsedByKind = usedByKind, UsedById = usedById, Role = role };
    }
}
