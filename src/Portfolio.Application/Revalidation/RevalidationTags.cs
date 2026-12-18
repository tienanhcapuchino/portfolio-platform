using Portfolio.Domain.Content;

namespace Portfolio.Application.Revalidation;

/// <summary>
/// The cache tags of the web (PS21) and which saves raise which tags (PS37). A caller that has
/// saved something asks for its request here and hands it to <see cref="IRevalidationNotifier"/>.
/// A removed or trashed item raises the same tags, so its detail page turns into a 404 at once.
/// </summary>
public static class RevalidationTags
{
    public const string Projects = "projects";
    public const string Posts = "posts";
    public const string Profile = "profile";
    public const string Pages = "pages";
    public const string Rss = "rss";
    public const string Sitemap = "sitemap";

    /// <summary>The look of the site (U11, C8b): logo, favicon, theme, site name and copyright.</summary>
    public const string Branding = "branding";

    private const string ProjectPrefix = "project:";
    private const string PostPrefix = "post:";
    private const string PagePrefix = "page:";

    /// <summary>Profile, experiences and skills: added, changed, removed or reordered.</summary>
    public static RevalidationRequest ForProfileChange() => new(tags: [Profile]);

    /// <summary>The branding settings were saved: a new logo, favicon, theme, site name or copyright (U11, BR21.6).</summary>
    public static RevalidationRequest ForBrandingChange() => new(tags: [Branding]);

    /// <summary>A project: published, changed, unpublished, trashed, restored or given another slug (both slugs).</summary>
    public static RevalidationRequest ForProjectChange(string slug, string? previousSlug = null) =>
        new(tags: Distinct([Projects, ProjectPrefix + slug, previousSlug is null ? null : ProjectPrefix + previousSlug, Sitemap]));

    /// <summary>A static page.</summary>
    public static RevalidationRequest ForPageChange() => new(tags: [Pages, Sitemap]);

    /// <summary>A static page by slug: the list of pages, the page itself and the sitemap (C8u).</summary>
    public static RevalidationRequest ForPageChange(string slug) => new(tags: [Pages, PagePrefix + slug, Sitemap]);

    /// <summary>A post, with the feed and the sitemap.</summary>
    public static RevalidationRequest ForPostChange(string slug, string? previousSlug = null) =>
        new(tags: Distinct([Posts, PostPrefix + slug, previousSlug is null ? null : PostPrefix + previousSlug, Rss, Sitemap]));

    /// <summary>One of the nine forms of PS21 and C8b; anything else is not a tag of the web.</summary>
    public static bool IsKnownTag(string? tag)
    {
        if (tag is null)
        {
            return false;
        }

        return tag is Projects or Posts or Profile or Pages or Rss or Sitemap or Branding
            || (tag.StartsWith(ProjectPrefix, StringComparison.Ordinal) && ContentRules.IsValidSlug(tag[ProjectPrefix.Length..]))
            || (tag.StartsWith(PostPrefix, StringComparison.Ordinal) && ContentRules.IsValidSlug(tag[PostPrefix.Length..]))
            || (tag.StartsWith(PagePrefix, StringComparison.Ordinal) && ContentRules.IsValidSlug(tag[PagePrefix.Length..]));
    }

    private static List<string> Distinct(IEnumerable<string?> tags) =>
        tags.OfType<string>().Distinct(StringComparer.Ordinal).ToList();
}
