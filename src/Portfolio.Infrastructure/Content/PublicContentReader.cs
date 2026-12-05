using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Content;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Content;

/// <summary>
/// Reads public content. One query per list and per detail, three for the profile; read only and
/// untracked. A read has one deadline for the connection wait, the queries and the retries, and a
/// read that runs out of it fails with <see cref="ContentReadTimeoutException"/>.
/// </summary>
public sealed class PublicContentReader(PortfolioDbContext db, ReadRetryPolicy retry, TimeProvider timeProvider)
    : IPublicContentReader
{
    public static readonly TimeSpan Deadline = TimeSpan.FromMilliseconds(1500);

    public Task<ProfileData> GetProfileAsync(CancellationToken cancellationToken) =>
        ReadAsync(
            async token =>
            {
                var profile = await db.Profiles.AsNoTracking().FirstOrDefaultAsync(token);
                var experiences = await db.Experiences.AsNoTracking()
                    .OrderBy(item => item.DisplayOrder)
                    .ThenByDescending(item => item.StartMonth)
                    .ThenBy(item => item.Id)
                    .ToListAsync(token);
                var skills = await db.Skills.AsNoTracking()
                    .OrderBy(item => item.DisplayOrder)
                    .ThenBy(item => item.Id)
                    .ToListAsync(token);
                return new ProfileData(profile, experiences, skills);
            },
            cancellationToken);

    public Task<IReadOnlyList<ProjectListRow>> ListProjectsAsync(DateTimeOffset now, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<ProjectListRow>>(
            async token => await db.Projects.AsNoTracking()
                .Where(PublicVisibility.IsPublic<Project>(now))
                .OrderByDescending(PublicVisibility.EffectivePublishedAt<Project>())
                .ThenBy(item => item.Slug)
                .Select(item => new ProjectListRow(
                    item.Slug,
                    (item.PublishedAt ?? item.ScheduledAt)!.Value,
                    new LocalizedText(item.Title.Vi, item.Title.En),
                    new LocalizedText(item.Summary.Vi, item.Summary.En),
                    item.Tags,
                    item.Metrics,
                    item.Featured,
                    item.CoverMediaId,
                    item.Title.Vi != null && item.Body.Vi != null,
                    item.Title.En != null && item.Body.En != null))
                .ToListAsync(token),
            cancellationToken);

    public Task<IReadOnlyList<PostListRow>> ListPostsAsync(DateTimeOffset now, CancellationToken cancellationToken) =>
        ReadAsync<IReadOnlyList<PostListRow>>(
            async token => await db.Posts.AsNoTracking()
                .Where(PublicVisibility.IsPublic<Post>(now))
                .OrderByDescending(PublicVisibility.EffectivePublishedAt<Post>())
                .ThenBy(item => item.Slug)
                .Select(item => new PostListRow(
                    item.Slug,
                    (item.PublishedAt ?? item.ScheduledAt)!.Value,
                    new LocalizedText(item.Title.Vi, item.Title.En),
                    new LocalizedText(item.Excerpt.Vi, item.Excerpt.En),
                    item.Tags,
                    item.CoverMediaId,
                    item.Title.Vi != null && item.Body.Vi != null,
                    item.Title.En != null && item.Body.En != null))
                .ToListAsync(token),
            cancellationToken);

    public Task<Project?> FindProjectAsync(string slug, DateTimeOffset now, CancellationToken cancellationToken) =>
        ReadAsync(
            token => db.Projects.AsNoTracking()
                .Where(PublicVisibility.IsPublic<Project>(now))
                .Where(item => item.Slug == slug)
                .FirstOrDefaultAsync(token),
            cancellationToken);

    public Task<Post?> FindPostAsync(string slug, DateTimeOffset now, CancellationToken cancellationToken) =>
        ReadAsync(
            token => db.Posts.AsNoTracking()
                .Where(PublicVisibility.IsPublic<Post>(now))
                .Where(item => item.Slug == slug)
                .FirstOrDefaultAsync(token),
            cancellationToken);

    public Task<SitePage?> FindPageAsync(string slug, DateTimeOffset now, CancellationToken cancellationToken) =>
        ReadAsync(
            token => db.SitePages.AsNoTracking()
                .Where(PublicVisibility.IsPublic<SitePage>(now))
                .Where(item => item.Slug == slug)
                .FirstOrDefaultAsync(token),
            cancellationToken);

    private async Task<T> ReadAsync<T>(Func<CancellationToken, Task<T>> read, CancellationToken requestAborted)
    {
        var deadline = new CancellationTokenSource(Deadline, timeProvider);
        var linked = CancellationTokenSource.CreateLinkedTokenSource(requestAborted, deadline.Token);
        var work = retry.ExecuteReadAsync(read, linked.Token);

        // The sources live as long as the work does, which can be longer than this call (see below).
        _ = work.ContinueWith(
            static (task, state) =>
            {
                var (first, second) = ((CancellationTokenSource, CancellationTokenSource))state!;
                first.Dispose();
                second.Dispose();
                _ = task.Exception;
            },
            (linked, deadline),
            CancellationToken.None,
            TaskContinuationOptions.ExecuteSynchronously,
            TaskScheduler.Default);

        try
        {
            // Cancelling the token is not enough: against a database whose process stopped
            // answering, Npgsql takes the command timeout plus the connect timeout (about 13
            // seconds with the limits of the api) to give up. The caller stops waiting at the
            // deadline; the abandoned work is cancelled by the same token and ends on its own.
            return await work.WaitAsync(Deadline, timeProvider, requestAborted);
        }
        catch (TimeoutException)
        {
            throw new ContentReadTimeoutException();
        }
        catch (Exception exception) when (deadline.IsCancellationRequested && !requestAborted.IsCancellationRequested)
        {
            // The provider reports a cancelled command in several shapes; the deadline is what
            // matters. The inner exception stays for the log, which prints only its type.
            throw new ContentReadTimeoutException("The content read did not finish within its deadline.", exception);
        }
    }
}
