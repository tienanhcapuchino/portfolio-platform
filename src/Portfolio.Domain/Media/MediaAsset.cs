using Portfolio.Domain.Common;

namespace Portfolio.Domain.Media;

/// <summary>
/// An image that was uploaded and processed (FR7.3). Only the WebP file made by the processor is kept; the
/// original is never stored (BR1.5). The public path is not stored: it is derived from <see cref="Entity.Id"/>
/// (<see cref="PublicPathOf"/>), so it can never differ from the id and never changes (BR2.1).
/// </summary>
public sealed class MediaAsset : Entity, IAuditable
{
    public const int FileNameMaxLength = 200;
    public const int AltMaxLength = 300;
    public const int MaxEdge = 2000;
    public const string WebpContentType = "image/webp";
    public const string PublicPathPrefix = "/api/public/media/";
    public const string PublicPathSuffix = ".webp";

    private MediaAsset()
    {
    }

    public string FileName { get; private set; } = string.Empty;

    /// <summary>The key of the WebP file in the store; made by the system, never shown to a client.</summary>
    public string StorageKey { get; private set; } = string.Empty;

    public string ContentType { get; private set; } = WebpContentType;

    public long SizeBytes { get; private set; }

    public int Width { get; private set; }

    public int Height { get; private set; }

    public string AltVi { get; private set; } = string.Empty;

    public string AltEn { get; private set; } = string.Empty;

    public DateTimeOffset UploadedAt { get; private set; }

    public DateTimeOffset CreatedAt { get; set; }

    public DateTimeOffset UpdatedAt { get; set; }

    public static string PublicPathOf(Guid id) => $"{PublicPathPrefix}{id:D}{PublicPathSuffix}";

    /// <summary>The key a new file gets: the id, so a key never repeats and never carries a user name (NFR6.6).</summary>
    public static string StorageKeyOf(Guid id) => $"media/{id:D}.webp";

    public string PublicPath => PublicPathOf(Id);

    public static MediaAsset Create(Guid id, string fileName, long sizeBytes, int width, int height, DateTimeOffset uploadedAt)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(sizeBytes, 1);
        ArgumentOutOfRangeException.ThrowIfLessThan(width, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(width, MaxEdge);
        ArgumentOutOfRangeException.ThrowIfLessThan(height, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(height, MaxEdge);

        return new MediaAsset
        {
            Id = id,
            FileName = SanitizeFileName(fileName),
            StorageKey = StorageKeyOf(id),
            SizeBytes = sizeBytes,
            Width = width,
            Height = height,
            UploadedAt = uploadedAt,
        };
    }

    /// <summary>Sets the description in both languages; each is at most <see cref="AltMaxLength"/> characters (BR7.1).</summary>
    public void SetAlt(string? altVi, string? altEn)
    {
        var vi = (altVi ?? string.Empty).Trim();
        var en = (altEn ?? string.Empty).Trim();
        if (LengthOf(vi) > AltMaxLength)
        {
            throw new ArgumentException($"The text must have at most {AltMaxLength} characters.", nameof(altVi));
        }

        if (LengthOf(en) > AltMaxLength)
        {
            throw new ArgumentException($"The text must have at most {AltMaxLength} characters.", nameof(altEn));
        }

        AltVi = vi;
        AltEn = en;
    }

    /// <summary>Counts Unicode code points, the unit of every length rule (as the browser and the form do).</summary>
    public static int LengthOf(string text) => text.EnumerateRunes().Count();

    /// <summary>
    /// The name the owner sees: no path, no control character, at most <see cref="FileNameMaxLength"/> characters
    /// (NFR6.6). An empty result becomes "image".
    /// </summary>
    public static string SanitizeFileName(string? name)
    {
        var text = name ?? string.Empty;
        var slash = text.LastIndexOfAny(['/', '\\']);
        if (slash >= 0)
        {
            text = text[(slash + 1)..];
        }

        var builder = new System.Text.StringBuilder(text.Length);
        foreach (var rune in text.EnumerateRunes())
        {
            if (!System.Text.Rune.IsControl(rune) && rune.Value != 0xFFFD)
            {
                builder.Append(rune.ToString());
            }
        }

        var cleaned = builder.ToString().Trim();
        if (cleaned.Length == 0)
        {
            return "image";
        }

        var runes = cleaned.EnumerateRunes().Take(FileNameMaxLength).ToList();
        return string.Concat(runes.Select(rune => rune.ToString()));
    }
}
