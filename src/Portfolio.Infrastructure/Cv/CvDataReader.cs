using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Cv;

/// <summary>
/// Reads what a CV is made from: only the columns it needs, read only and untracked, the same
/// order as the public profile (BR4.3). It changes no schema. A transient connection failure is
/// retried like the other reads.
/// </summary>
public sealed class CvDataReader(PortfolioDbContext db, ReadRetryPolicy retry, TimeProvider timeProvider) : ICvDataReader
{
    public Task<CvSource> ReadAsync(CancellationToken cancellationToken) =>
        retry.ExecuteReadAsync(
            async token =>
            {
                var person = await db.Profiles.AsNoTracking()
                    .Select(item => new { item.FullName, item.Headline, item.Summary, item.Links, item.Showcase })
                    .FirstOrDefaultAsync(token);
                var profile = person is null
                    ? null
                    : new CvSourceProfile(person.FullName, person.Headline, person.Summary, person.Links, person.Showcase?.AvailabilityLine);
                var experiences = await db.Experiences.AsNoTracking()
                    .OrderBy(item => item.DisplayOrder)
                    .ThenByDescending(item => item.StartMonth)
                    .ThenBy(item => item.Id)
                    .Select(item => new CvSourceExperience(
                        item.Kind,
                        item.Organization,
                        item.Role,
                        item.StartMonth,
                        item.EndMonth,
                        item.Description,
                        item.Achievements,
                        item.HideDates))
                    .ToListAsync(token);
                var skills = await db.Skills.AsNoTracking()
                    .OrderBy(item => item.DisplayOrder)
                    .ThenBy(item => item.Id)
                    .Select(item => new CvSourceSkill(item.Name, item.Group))
                    .ToListAsync(token);
                var now = timeProvider.GetUtcNow();
                // The showcase is a jsonb column with a converter: the database cannot reach inside it, so the whole value
                // is read and the field is taken in memory (a member of it named in the query came back null).
                var projectRows = await db.Projects.AsNoTracking()
                    .Where(PublicVisibility.IsPublicInAnyLanguage<Project>(now))
                    .OrderByDescending(PublicVisibility.EffectivePublishedAt<Project>())
                    .ThenBy(item => item.Slug)
                    .Select(item => new
                    {
                        item.Id,
                        item.Slug,
                        item.Title,
                        item.Summary,
                        item.Body,
                        item.Tags,
                        item.DemoUrl,
                        item.Place,
                        item.StartMonth,
                        item.EndMonth,
                        item.Metrics,
                        item.Showcase,
                        // Whether each language is public, as on the site (BR2.8): an unpublished one keeps its text.
                        ShownVi = item.Title.Vi != null && item.Body.Vi != null && (item.Publication.ViVisible == LanguageVisibility.Published || (item.Status == PublicationStatus.Scheduled && item.ScheduledAt <= now)),
                        ShownEn = item.Title.En != null && item.Body.En != null && (item.Publication.EnVisible == LanguageVisibility.Published || (item.Status == PublicationStatus.Scheduled && item.ScheduledAt <= now)),
                    })
                    .ToListAsync(token);
                var projects = projectRows
                    .Select(item => new CvSourceProject(
                        item.Title,
                        item.Summary,
                        item.Body,
                        item.Tags,
                        item.DemoUrl,
                        item.Place,
                        item.StartMonth,
                        item.EndMonth,
                        item.Metrics,
                        item.Showcase?.HomeCaseOrder,
                        item.ShownVi,
                        item.ShownEn,
                        item.Id,
                        item.Slug))
                    .ToList();
                return new CvSource(profile, experiences, skills, projects);
            },
            cancellationToken);
}
