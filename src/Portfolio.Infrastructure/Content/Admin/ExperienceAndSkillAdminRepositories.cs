using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Portfolio.Application.Content.Admin;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Content.Admin;

/// <summary>
/// Experiences for the admin screens. A create and a reorder take an advisory lock of the whole list and lock every row, so two creates
/// never share a position and a reorder never writes over a row changed meanwhile (BR6.1, BR6.4).
/// </summary>
public sealed class ExperienceAdminRepository(PortfolioDbContext context) : IExperienceAdminRepository
{
    public async Task<IReadOnlyList<Experience>> ListAsync(CancellationToken cancellationToken) =>
        await context.Experiences.AsNoTracking()
            .OrderBy(item => item.DisplayOrder).ThenByDescending(item => item.StartMonth).ThenBy(item => item.Id)
            .ToListAsync(cancellationToken);

    public Task<Experience?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        context.Experiences.AsNoTracking().SingleOrDefaultAsync(item => item.Id == id, cancellationToken);

    public async Task<IExperienceScope> OpenAsync(Guid? id, bool lockList, CancellationToken cancellationToken)
    {
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        if (lockList)
        {
            await context.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(hashtext('experiences'))", cancellationToken);
            var all = await context.Experiences.FromSqlRaw("SELECT * FROM experiences ORDER BY display_order, start_month DESC, id FOR UPDATE")
                .AsTracking().ToListAsync(cancellationToken);
            return new ExperienceScope(context, transaction, all, id is { } wanted ? all.SingleOrDefault(item => item.Id == wanted) : null);
        }

        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT 1 FROM experiences WHERE id = {id} FOR UPDATE", cancellationToken);
        var one = await context.Experiences.AsTracking().SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        return new ExperienceScope(context, transaction, one is null ? [] : [one], one);
    }

    private sealed class ExperienceScope : ScopeBase<Experience>, IExperienceScope
    {
        public ExperienceScope(PortfolioDbContext context, IDbContextTransaction transaction, IReadOnlyList<Experience> all, Experience? entity)
            : base(context, transaction)
        {
            All = all;
            Entity = entity;
        }

        public IReadOnlyList<Experience> All { get; }

        public int NextDisplayOrder => All.Count == 0 ? 0 : All.Max(item => item.DisplayOrder) + 1;

        public void Remove(Experience entity) => Context.Remove(entity);
    }
}

/// <summary>Skills for the admin screens: a page of 20 in display order, and a locked scope for a write.</summary>
public sealed class SkillAdminRepository(PortfolioDbContext context) : ISkillAdminRepository
{
    public const int PageSize = 20;

    public async Task<AdminPage<Skill>> ListAsync(int page, CancellationToken cancellationToken)
    {
        var total = await context.Skills.LongCountAsync(cancellationToken);
        var items = await context.Skills.AsNoTracking()
            .OrderBy(item => item.DisplayOrder).ThenBy(item => item.Id)
            .Skip((page - 1) * PageSize).Take(PageSize)
            .ToListAsync(cancellationToken);
        return new AdminPage<Skill>(items, page, PageSize, total);
    }

    public Task<Skill?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        context.Skills.AsNoTracking().SingleOrDefaultAsync(item => item.Id == id, cancellationToken);

    public async Task<ISkillScope> OpenAsync(Guid? id, CancellationToken cancellationToken)
    {
        var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        if (id is null)
        {
            await context.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(hashtext('skills'))", cancellationToken);
            var next = await context.Skills.MaxAsync(item => (int?)item.DisplayOrder, cancellationToken) is { } max ? max + 1 : 0;
            return new SkillScope(context, transaction, null, next);
        }

        await context.Database.ExecuteSqlInterpolatedAsync($"SELECT 1 FROM skills WHERE id = {id} FOR UPDATE", cancellationToken);
        var skill = await context.Skills.AsTracking().SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        return new SkillScope(context, transaction, skill, 0);
    }

    private sealed class SkillScope : ScopeBase<Skill>, ISkillScope
    {
        public SkillScope(PortfolioDbContext context, IDbContextTransaction transaction, Skill? entity, int next)
            : base(context, transaction)
        {
            Entity = entity;
            NextDisplayOrder = next;
        }

        public int NextDisplayOrder { get; }

        public void Remove(Skill entity) => Context.Remove(entity);
    }
}
