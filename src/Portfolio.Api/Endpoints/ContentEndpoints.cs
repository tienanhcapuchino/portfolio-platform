using Portfolio.Api.Http;
using Portfolio.Application.Content;
using Portfolio.Application.Errors;
using Portfolio.Domain.Content;

namespace Portfolio.Api.Endpoints;

/// <summary>
/// The six public read endpoints of the content (contract C1). They answer only from public
/// content, the same way for every reason a thing is not public, with a content based ETag and no
/// shared caching of errors. All of them draw from one rate limit counter.
/// </summary>
public sealed class ContentEndpoints : IEndpointModule
{
    public const string RateLimitPolicyName = "public-read";

    public void Map(IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/public")
            .RequireRateLimiting(RateLimitPolicyName)
            .WithTags("Content");

        group.MapGet("/profile", async (HttpContext http, IPublicContentReader reader) =>
                PublicJson.Respond(http, PublicContentMapper.ToResponse(await reader.GetProfileAsync(http.RequestAborted))))
            .Produces<ProfilePageResponse>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses()
            .WithName("getPublicProfile")
            .WithSummary("The profile with its experiences and skills");

        group.MapGet("/projects", async (HttpContext http, IPublicContentReader reader, TimeProvider clock) =>
            {
                if (!LanguageParameter.IsValid(http.Request.Query[LanguageParameter.Name]))
                {
                    return PublicJson.Invalid(LanguageParameter.Name);
                }

                var rows = await reader.ListProjectsAsync(clock.GetUtcNow(), http.RequestAborted);
                return PublicJson.Respond(http, rows.Select(PublicContentMapper.ToSummary).ToList());
            })
            .Produces<IReadOnlyList<ProjectSummary>>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses(validation: true)
            .WithName("listPublicProjects")
            .WithSummary("The public projects, newest first");

        group.MapGet("/projects/{slug}", async (string slug, HttpContext http, IPublicContentReader reader, TimeProvider clock) =>
            {
                var project = IsPossibleSlug(slug)
                    ? await reader.FindProjectAsync(slug, clock.GetUtcNow(), http.RequestAborted)
                    : null;
                if (project is null)
                {
                    return PublicJson.NotFound();
                }

                // The alt text of the cover is read only when the project has a cover (BR6.3).
                var coverAlt = project.CoverMediaId is { } coverId
                    ? await reader.FindCoverAltAsync(coverId, http.RequestAborted)
                    : null;
                return PublicJson.Respond(http, PublicContentMapper.ToDetail(project, coverAlt, clock.GetUtcNow()));
            })
            .Produces<ProjectDetail>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses(notFound: true)
            .WithName("getPublicProject")
            .WithSummary("A public project by slug");

        group.MapGet("/posts", async (HttpContext http, IPublicContentReader reader, TimeProvider clock) =>
            {
                var rows = await reader.ListPostsAsync(clock.GetUtcNow(), http.RequestAborted);
                return PublicJson.Respond(http, rows.Select(PublicContentMapper.ToSummary).ToList());
            })
            .Produces<IReadOnlyList<PostSummary>>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses()
            .WithName("listPublicPosts")
            .WithSummary("The public posts, newest first");

        group.MapGet("/posts/{slug}", async (string slug, HttpContext http, IPublicContentReader reader, TimeProvider clock) =>
            {
                var post = IsPossibleSlug(slug)
                    ? await reader.FindPostAsync(slug, clock.GetUtcNow(), http.RequestAborted)
                    : null;
                return post is null ? PublicJson.NotFound() : PublicJson.Respond(http, PublicContentMapper.ToDetail(post));
            })
            .Produces<PostDetail>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses(notFound: true)
            .WithName("getPublicPost")
            .WithSummary("A public post by slug");

        group.MapGet("/pages/{slug}", async (string slug, HttpContext http, IPublicContentReader reader, TimeProvider clock) =>
            {
                var page = IsPossibleSlug(slug)
                    ? await reader.FindPageAsync(slug, clock.GetUtcNow(), http.RequestAborted)
                    : null;
                return page is null ? PublicJson.NotFound() : PublicJson.Respond(http, PublicContentMapper.ToDetail(page, clock.GetUtcNow()));
            })
            .Produces<SitePageDetail>(StatusCodes.Status200OK, PublicJson.ContentType)
            .WithPublicReadResponses(notFound: true)
            .WithName("getPublicPage")
            .WithSummary("A public static page by slug");
    }

    // A text that is not a well formed slug can never name an item; it gets the same 404 without a query.
    private static bool IsPossibleSlug(string slug) => ContentRules.IsValidSlug(slug);
}
