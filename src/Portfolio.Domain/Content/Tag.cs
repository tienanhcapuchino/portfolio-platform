namespace Portfolio.Domain.Content;

/// <summary>A language independent label of a project or a post.</summary>
public sealed record Tag
{
    public const int NameMaxLength = 40;

    public Tag(string name, int displayOrder)
    {
        Name = ContentRules.RequiredText(name, NameMaxLength, "tags.name");
        DisplayOrder = ContentRules.DisplayOrder(displayOrder, "tags.displayOrder");
    }

    public string Name { get; }

    public int DisplayOrder { get; }
}
