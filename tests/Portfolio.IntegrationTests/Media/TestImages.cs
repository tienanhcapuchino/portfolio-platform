using System.Text;
using SkiaSharp;

namespace Portfolio.IntegrationTests.Media;

/// <summary>Images made in memory for the API tests of u5-media.</summary>
internal static class TestImages
{
    public const int FiveMegabytes = 5 * 1024 * 1024;

    public static byte[] Png(int width, int height) => Encode(width, height, SKEncodedImageFormat.Png);

    public static byte[] Jpeg(int width, int height) => Encode(width, height, SKEncodedImageFormat.Jpeg);

    /// <summary>A real image padded after its end to exactly <paramref name="size"/> bytes: decoders ignore what follows the end of a PNG.</summary>
    public static byte[] PngOfSize(int size)
    {
        var png = Png(64, 64);
        var padded = new byte[size];
        Array.Copy(png, padded, png.Length);
        return padded;
    }

    public static byte[] Svg() =>
        Encoding.UTF8.GetBytes("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"10\" height=\"10\"><script>alert(1)</script></svg>");

    public static byte[] Text() => Encoding.UTF8.GetBytes("this is only text but its name ends in .jpg");

    public static bool IsWebp(byte[] bytes) =>
        bytes.Length > 12 && Encoding.ASCII.GetString(bytes, 0, 4) == "RIFF" && Encoding.ASCII.GetString(bytes, 8, 4) == "WEBP";

    private static byte[] Encode(int width, int height, SKEncodedImageFormat format)
    {
        using var bitmap = new SKBitmap(width, height, SKColorType.Rgba8888, SKAlphaType.Unpremul);
        bitmap.Erase(new SKColor(20, 120, 220));
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(format, 90);
        return data.ToArray();
    }
}
