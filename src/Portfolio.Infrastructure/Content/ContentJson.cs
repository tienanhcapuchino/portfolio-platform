using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Portfolio.Infrastructure.Content;

/// <summary>
/// Lists that belong to their row (tags, metrics, links, achievements) are stored as JSONB, so
/// reading a list of items never needs a second query.
/// </summary>
internal static class ContentJson
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    public static void IsJsonList<T>(this PropertyBuilder<IReadOnlyList<T>> property) =>
        property
            .HasColumnType("jsonb")
            .IsRequired()
            .HasConversion(
                list => Serialize(list),
                json => Deserialize<T>(json),
                new ValueComparer<IReadOnlyList<T>>(
                    (left, right) => Serialize(left!) == Serialize(right!),
                    list => Serialize(list).GetHashCode(StringComparison.Ordinal),
                    list => Deserialize<T>(Serialize(list))));

    /// <summary>One optional document (the flow scenario of a project) as JSONB; no document is SQL NULL.</summary>
    /// <remarks>With <paramref name="unreadable"/>, a stored document that cannot be read is that value instead of an error.</remarks>
    public static void IsJsonDocument<T>(this PropertyBuilder<T?> property, T? unreadable = null)
        where T : class =>
        property
            .HasColumnType("jsonb")
            .HasConversion(
                value => value == null ? null : JsonSerializer.Serialize(value, Options),
                json => json == null ? null : Read(json, unreadable),
                new ValueComparer<T?>(
                    (left, right) => JsonSerializer.Serialize(left, Options) == JsonSerializer.Serialize(right, Options),
                    value => JsonSerializer.Serialize(value, Options).GetHashCode(StringComparison.Ordinal),
                    value => value == null ? null : JsonSerializer.Deserialize<T>(JsonSerializer.Serialize(value, Options), Options)));

    private static T? Read<T>(string json, T? unreadable)
        where T : class
    {
        try
        {
            return JsonSerializer.Deserialize<T>(json, Options);
        }
        catch (JsonException) when (unreadable is not null)
        {
            return unreadable;
        }
    }

    private static string Serialize<T>(IReadOnlyList<T> list) => JsonSerializer.Serialize(list, Options);

    private static IReadOnlyList<T> Deserialize<T>(string json) =>
        JsonSerializer.Deserialize<List<T>>(json, Options) ?? [];
}
