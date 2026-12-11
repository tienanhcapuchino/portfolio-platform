using Portfolio.Domain.Contact;
using Portfolio.Domain.Content;

namespace Portfolio.Infrastructure.Content.Seeding;

/// <summary>A group of sample records the seed command writes in one go.</summary>
public sealed record SeedSet(
    Profile? Profile,
    IReadOnlyList<Experience> Experiences,
    IReadOnlyList<Skill> Skills,
    IReadOnlyList<Project> Projects,
    IReadOnlyList<Post> Posts,
    IReadOnlyList<SitePage> Pages)
{
    /// <summary>Made up contact messages; their key is the sender's email address.</summary>
    public IReadOnlyList<SampleMessage> Messages { get; init; } = [];
}

/// <summary>A made up contact message and whether the owner has read it.</summary>
public sealed record SampleMessage(ContactMessage Message, bool Read);

/// <summary>
/// How many records a seed run wrote and how many it left alone because their key existed. The contact
/// messages are counted apart from the content.
/// </summary>
public sealed record SeedResult(int Created, int Skipped, int MessagesCreated = 0, int MessagesSkipped = 0);
