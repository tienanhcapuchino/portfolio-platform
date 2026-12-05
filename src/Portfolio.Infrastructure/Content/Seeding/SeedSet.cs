using Portfolio.Domain.Content;

namespace Portfolio.Infrastructure.Content.Seeding;

/// <summary>A group of sample records the seed command writes in one go.</summary>
public sealed record SeedSet(
    Profile? Profile,
    IReadOnlyList<Experience> Experiences,
    IReadOnlyList<Skill> Skills,
    IReadOnlyList<Project> Projects,
    IReadOnlyList<Post> Posts,
    IReadOnlyList<SitePage> Pages);

/// <summary>How many records a seed run wrote and how many it left alone because their key existed.</summary>
public sealed record SeedResult(int Created, int Skipped);
