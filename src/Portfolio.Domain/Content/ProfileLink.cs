namespace Portfolio.Domain.Content;

public enum ProfileLinkKind
{
    Email,
    Github,
    Linkedin,
    Website,
    Other,
}

/// <summary>A contact link of the profile. An e-mail link is a mailto address, others are web links.</summary>
public sealed record ProfileLink
{
    public const int LabelMaxLength = 60;

    public ProfileLink(ProfileLinkKind kind, string? label, string url, int displayOrder)
    {
        Kind = Enum.IsDefined(kind) ? kind : throw new ContentValidationException("links.kind", "is not a known kind");
        Label = ContentRules.OptionalText(label, LabelMaxLength, "links.label");
        Url = kind == ProfileLinkKind.Email
            ? ContentRules.MailtoUrl(url, "links.url")
            : ContentRules.WebUrl(url, "links.url");
        DisplayOrder = ContentRules.DisplayOrder(displayOrder, "links.displayOrder");
    }

    public ProfileLinkKind Kind { get; }

    public string? Label { get; }

    public string Url { get; }

    public int DisplayOrder { get; }
}
