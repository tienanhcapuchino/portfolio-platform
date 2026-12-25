namespace Portfolio.Domain.Content;

/// <summary>The icons a hobby can have: a closed list of the site, drawn by the web app (U15). The admin picks a code, never a picture.</summary>
public static class HobbyIcons
{
    public static IReadOnlyList<string> All { get; } =
        ["wrench", "headphones", "plane", "camera", "bike", "book", "music", "coffee", "gamepad", "mountain", "shuttle", "film", "phones", "spark"];

    public static bool IsKnown(string? icon) => icon is not null && All.Contains(icon);
}

/// <summary>A thing the owner does outside work, shown in the "outside work" section of the home page: an icon code and one short sentence.</summary>
public sealed record ProfileHobby
{
    public const int TextMaxLength = 140;
    public const int MaxCount = 6;

    public ProfileHobby(string icon, LocalizedText text, int displayOrder)
    {
        Icon = HobbyIcons.IsKnown(icon) ? icon : throw new ContentValidationException("hobbies.icon", "is not a known icon");
        Text = ContentRules.Localized(text, TextMaxLength, "hobbies.text", required: true);
        DisplayOrder = ContentRules.DisplayOrder(displayOrder, "hobbies.displayOrder");
    }

    public string Icon { get; }

    public LocalizedText Text { get; }

    public int DisplayOrder { get; }
}
