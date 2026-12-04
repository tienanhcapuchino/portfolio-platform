namespace Portfolio.Domain.Common;

/// <summary>Base type for persisted entities of later Units: the key is a time ordered GUID (v7).</summary>
public abstract class Entity
{
    public Guid Id { get; init; } = Guid.CreateVersion7();
}
