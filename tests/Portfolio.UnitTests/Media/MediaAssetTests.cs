using Portfolio.Domain.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>The rules of an image asset that need no database (BR1.1, BR2.1, BR7.1, NFR6.6).</summary>
[Trait("Unit", "u5-media")]
public sealed class MediaAssetTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 12, 8, 0, 0, TimeSpan.Zero);

    [Fact]
    public void The_public_path_and_the_storage_key_come_from_the_id()
    {
        var id = Guid.CreateVersion7();
        var asset = MediaAsset.Create(id, "a.jpg", 10, 100, 50, Now);

        Assert.Equal($"/api/public/media/{id}.webp", asset.PublicPath);
        Assert.Equal($"media/{id}.webp", asset.StorageKey);
        Assert.Equal("image/webp", asset.ContentType);
    }

    [Theory]
    [InlineData("C:\\users\\x\\photo.jpg", "photo.jpg")]
    [InlineData("../../etc/passwd", "passwd")]
    [InlineData("tab\there\u0000.png", "tabhere.png")]
    [InlineData("   ", "image")]
    [InlineData("", "image")]
    [InlineData(null, "image")]
    [InlineData("ảnh đẹp.jpg", "ảnh đẹp.jpg")]
    public void A_file_name_loses_its_path_and_control_characters(string? input, string expected) =>
        Assert.Equal(expected, MediaAsset.SanitizeFileName(input));

    [Fact]
    public void A_long_file_name_is_cut_to_200_characters_without_splitting_a_pair()
    {
        var name = string.Concat(Enumerable.Repeat("😀", 250));

        var cleaned = MediaAsset.SanitizeFileName(name);

        Assert.Equal(200, MediaAsset.LengthOf(cleaned));
    }

    [Theory]
    [InlineData(0, 10)]
    [InlineData(10, 0)]
    [InlineData(2001, 10)]
    [InlineData(10, 2001)]
    public void A_size_outside_1_to_2000_is_refused(int width, int height) =>
        Assert.ThrowsAny<ArgumentException>(() => MediaAsset.Create(Guid.CreateVersion7(), "a", 5, width, height, Now));

    [Fact]
    public void A_size_in_bytes_below_one_is_refused() =>
        Assert.ThrowsAny<ArgumentException>(() => MediaAsset.Create(Guid.CreateVersion7(), "a", 0, 5, 5, Now));

    [Fact]
    public void The_alt_text_is_trimmed_and_limited_to_300_characters_per_language()
    {
        var asset = MediaAsset.Create(Guid.CreateVersion7(), "a", 5, 5, 5, Now);

        asset.SetAlt("  xin chào ", null);
        Assert.Equal("xin chào", asset.AltVi);
        Assert.Equal(string.Empty, asset.AltEn);

        asset.SetAlt(new string('a', 300), new string('b', 300));
        Assert.Equal(300, asset.AltVi.Length);

        Assert.Throws<ArgumentException>(() => asset.SetAlt(new string('a', 301), string.Empty));
        Assert.Throws<ArgumentException>(() => asset.SetAlt(string.Empty, new string('b', 301)));
    }

    [Fact]
    public void A_usage_needs_a_known_kind()
    {
        var usage = MediaUsage.Create(Guid.CreateVersion7(), MediaUsageKinds.Project, Guid.CreateVersion7());

        Assert.Equal("project", usage.UsedByKind);
        Assert.Throws<ArgumentException>(() => MediaUsage.Create(Guid.CreateVersion7(), "post", Guid.CreateVersion7()));
        Assert.Throws<ArgumentException>(() => MediaUsage.Create(Guid.CreateVersion7(), " ", Guid.CreateVersion7()));
    }
}
