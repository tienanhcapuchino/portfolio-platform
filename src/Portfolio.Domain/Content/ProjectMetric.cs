namespace Portfolio.Domain.Content;

/// <summary>A figure shown on a project card and page.</summary>
public sealed record ProjectMetric
{
    public const int LabelMaxLength = 80;
    public const int ValueMaxLength = 40;

    public ProjectMetric(LocalizedText label, string value, int displayOrder)
    {
        Label = ContentRules.Localized(label, LabelMaxLength, "metrics.label", required: true);
        Value = ContentRules.RequiredText(value, ValueMaxLength, "metrics.value");
        DisplayOrder = ContentRules.DisplayOrder(displayOrder, "metrics.displayOrder");
    }

    public LocalizedText Label { get; }

    public string Value { get; }

    public int DisplayOrder { get; }
}
