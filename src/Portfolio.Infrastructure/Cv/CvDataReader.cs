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
                var profile = await db.Profiles.AsNoTracking()
                    .Select(item => new CvSourceProfile(item.FullName, item.Headline, item.Summary, item.Links))
                    .FirstOrDefaultAsync(token);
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
                var projects = await db.Projects.AsNoTracking()
                    .Where(PublicVisibility.IsPublic<Project>(now))
                    .OrderByDescending(PublicVisibility.EffectivePublishedAt<Project>())
                    .ThenBy(item => item.Slug)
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
                        item.Showcase == null ? null : item.Showcase.HomeCaseOrder))
                    .ToListAsync(token);
                return new CvSource(profile, experiences, skills, projects);
            },
            cancellationToken);
}
