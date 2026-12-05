using System.Text.Json.Serialization;

namespace Portfolio.Domain.Content;

/// <summary>
/// A text field with a Vietnamese and an English version. An empty or blank version is stored as
/// <c>null</c>, so "this language has a value" is a null check everywhere, also in the database.
/// </summary>
public sealed record LocalizedText
{
    public LocalizedText(string? vi, string? en)
    {
        Vi = Normalize(vi);
        En = Normalize(en);
    }

    public static LocalizedText Empty => new(null, null);

    public string? Vi { get; }

    public string? En { get; }

    [JsonIgnore]
    public bool IsEmpty => Vi is null && En is null;

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value;
}
