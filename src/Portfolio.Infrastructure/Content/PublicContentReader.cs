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

    /// <summary>How long a cancelled read may take to let go of its connection before the request ends (real time).</summary>
    public static readonly TimeSpan UnwindGrace = TimeSpan.FromMilliseconds(100);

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
                .Where(PublicVisibility.IsPublicInAnyLanguage<Project>(now))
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
                    item.Title.Vi != null && item.Body.Vi != null && (item.Publication.ViVisible == LanguageVisibility.Published || (item.Status == PublicationStatus.Scheduled && item.ScheduledAt <= now)),
                    item.Title.En != null && item.Body.En != null && (item.Publication.EnVisible == LanguageVisibility.Published || (item.Status == PublicationStatus.Scheduled && item.ScheduledAt <= now)),
                    db.MediaAssets.Where(media => media.Id == item.CoverMediaId).Select(media => media.AltVi).FirstOrDefault(),
                    db.MediaAssets.Where(media => media.Id == item.CoverMediaId).Select(media => media.AltEn).FirstOrDefault(),
                    new LocalizedText(item.CaseTitle.Vi, item.CaseTitle.En),
                    new LocalizedText(item.CaseLead.Vi, item.CaseLead.En),
                    new LocalizedText(item.Place.Vi, item.Place.En),
                    item.StartMonth,
                    item.EndMonth,
                    item.Featured ? item.FlowScenario : null,
                    item.Showcase))
                .ToListAsync(token),
            cancellationToken);

    public Task<CoverAlt?> FindCoverAltAsync(Guid mediaId, CancellationToken cancellationToken) =>
        ReadAsync(
            token => db.MediaAssets.AsNoTracking()
                .Where(media => media.Id == mediaId)
                .Select(media => new CoverAlt(media.AltVi, media.AltEn))
                .FirstOrDefaultAsync(token),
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
                .Where(PublicVisibility.IsPublicInAnyLanguage<Project>(now))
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
                .Where(PublicVisibility.IsPublicInAnyLanguage<SitePage>(now))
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
            await LetCancelledWorkUnwindAsync(deadline, work);
            throw new ContentReadTimeoutException();
        }
        catch (Exception exception) when (deadline.IsCancellationRequested && !requestAborted.IsCancellationRequested)
        {
            // The provider reports a cancelled command in several shapes; the deadline is what
            // matters. The inner exception stays for the log, which prints only its type.
            throw new ContentReadTimeoutException("The content read did not finish within its deadline.", exception);
        }
    }

    /// <summary>
    /// The request ends right after the deadline and its scope closes the connection of the abandoned work; a connection that is
    /// still opening cannot be closed (Npgsql: "Can't close, connection is in state Connecting"). The work is cancelled first,
    /// then given a moment of real time to leave that state. It never waits for a database that does not answer.
    /// </summary>
    private static async Task LetCancelledWorkUnwindAsync(CancellationTokenSource deadline, Task work)
    {
        try
        {
            await deadline.CancelAsync();
        }
        catch (ObjectDisposedException)
        {
            // The work has already ended and released its sources.
            return;
        }

        await Task.WhenAny(work, Task.Delay(UnwindGrace, TimeProvider.System));
    }
}
