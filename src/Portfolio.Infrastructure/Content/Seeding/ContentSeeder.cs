using Microsoft.EntityFrameworkCore;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Content.Seeding;

/// <summary>
/// Writes a <see cref="SeedSet"/> in one transaction (BR6.2). A record whose key exists, also one
/// in the trash, is left alone and never overwritten; the key is the slug for projects, posts and
/// pages and the fixed identifier for experiences and skills. There is one profile at most, so a
/// profile of any kind stops the sample profile. A failure at any point stores nothing.
/// </summary>
public static class ContentSeeder
{
    public static async Task<SeedResult> SeedAsync(PortfolioDbContext db, SeedSet set, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(set);

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var projectSlugs = await SlugsAsync(db.Projects.IgnoreQueryFilters().Select(item => item.Slug), cancellationToken);
        var postSlugs = await SlugsAsync(db.Posts.IgnoreQueryFilters().Select(item => item.Slug), cancellationToken);
        var pageSlugs = await SlugsAsync(db.SitePages.IgnoreQueryFilters().Select(item => item.Slug), cancellationToken);
        var experienceIds = (await db.Experiences.Select(item => item.Id).ToListAsync(cancellationToken)).ToHashSet();
        var skillIds = (await db.Skills.Select(item => item.Id).ToListAsync(cancellationToken)).ToHashSet();
        var hasProfile = await db.Profiles.AnyAsync(cancellationToken);

        var created = 0;
        var skipped = 0;

        void Add(object entity, bool isNew)
        {
            if (isNew)
            {
                db.Add(entity);
                created++;
            }
            else
            {
                skipped++;
            }
        }

        if (set.Profile is not null)
        {
            Add(set.Profile, !hasProfile);
        }

        foreach (var item in set.Experiences)
        {
            Add(item, experienceIds.Add(item.Id));
        }

        foreach (var item in set.Skills)
        {
            Add(item, skillIds.Add(item.Id));
        }

        foreach (var item in set.Projects)
        {
            Add(item, projectSlugs.Add(item.Slug));
        }

        foreach (var item in set.Posts)
        {
            Add(item, postSlugs.Add(item.Slug));
        }

        foreach (var item in set.Pages)
        {
            Add(item, pageSlugs.Add(item.Slug));
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new SeedResult(created, skipped);
    }

    private static async Task<HashSet<string>> SlugsAsync(IQueryable<string> slugs, CancellationToken cancellationToken) =>
        (await slugs.ToListAsync(cancellationToken)).ToHashSet(StringComparer.Ordinal);
}
