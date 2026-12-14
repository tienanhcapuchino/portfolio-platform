using Portfolio.Domain.Common;

namespace Portfolio.Domain.Content;

/// <summary>What every content table carries: key, version and timestamps.</summary>
public abstract class ContentEntity : Entity, IAuditable
{
    /// <summary>Starts at 1; the write operations of later Units raise it.</summary>
    public int Version { get; private set; } = 1;

    /// <summary>Every successful write raises the version by exactly one (BR9.1).</summary>
    public void NextVersion() => Version++;

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }
}
