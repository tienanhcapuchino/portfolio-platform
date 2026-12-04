namespace Portfolio.Domain.Common;

/// <summary>
/// Deleting such an entity only sets <see cref="DeletedAt"/>; queries hide marked rows.
/// </summary>
public interface ISoftDeletable
{
    DateTimeOffset? DeletedAt { get; set; }
}
