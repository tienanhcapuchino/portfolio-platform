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

    private static string Serialize<T>(IReadOnlyList<T> list) => JsonSerializer.Serialize(list, Options);

    private static IReadOnlyList<T> Deserialize<T>(string json) =>
        JsonSerializer.Deserialize<List<T>>(json, Options) ?? [];
}
