namespace Portfolio.Domain.Common;

/// <summary>Timestamps assigned by the persistence layer, never by use cases.</summary>
public interface IAuditable
{
    DateTimeOffset CreatedAt { get; set; }

    DateTimeOffset UpdatedAt { get; set; }
}
