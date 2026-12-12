using System.Text;
using SkiaSharp;

namespace Portfolio.UnitTests.Media;

/// <summary>Sample images made in memory for the tests of u5-media; nothing is read from disk.</summary>
public static class SampleImages
{
    public static byte[] Png(int width, int height, bool alpha = false) =>
        Encode(width, height, SKEncodedImageFormat.Png, alpha ? new SKColor(10, 200, 30, 128) : new SKColor(10, 200, 30));

    public static byte[] Jpeg(int width, int height) =>
        Encode(width, height, SKEncodedImageFormat.Jpeg, new SKColor(200, 30, 30));

    public static byte[] Webp(int width, int height) =>
        Encode(width, height, SKEncodedImageFormat.Webp, new SKColor(30, 30, 200));

    /// <summary>A JPEG whose first segment after the start is an EXIF block that says the orientation is <paramref name="orientation"/>.</summary>
    public static byte[] JpegWithExifOrientation(int width, int height, ushort orientation)
    {
        var jpeg = Jpeg(width, height);
        byte[] exif =
        [
            0xFF, 0xE1, 0x00, 0x22, (byte)'E', (byte)'x', (byte)'i', (byte)'f', 0, 0,
            (byte)'I', (byte)'I', 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
            0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, (byte)(orientation & 0xFF), (byte)(orientation >> 8), 0x00, 0x00,
            0x00, 0x00, 0x00, 0x00,
        ];
        return [.. jpeg[..2], .. exif, .. jpeg[2..]];
    }

    /// <summary>A GIF of two frames of one pixel: the first is red, the second blue.</summary>
    public static byte[] AnimatedGif()
    {
        List<byte> bytes = [.. Encoding.ASCII.GetBytes("GIF89a")];
        bytes.AddRange([0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00]);
        bytes.AddRange([0xFF, 0x00, 0x00, 0x00, 0x00, 0xFF]);
        bytes.AddRange([0x21, 0xFF, 0x0B, .. Encoding.ASCII.GetBytes("NETSCAPE2.0"), 0x03, 0x01, 0x00, 0x00, 0x00]);
        bytes.AddRange([0x21, 0xF9, 0x04, 0x00, 0x0A, 0x00, 0x00, 0x00]);
        bytes.AddRange([0x2C, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x44, 0x01, 0x00]);
        bytes.AddRange([0x21, 0xF9, 0x04, 0x00, 0x0A, 0x00, 0x00, 0x00]);
        bytes.AddRange([0x2C, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x4C, 0x01, 0x00]);
        bytes.Add(0x3B);
        return [.. bytes];
    }

    /// <summary>A 1 by 1 BMP: an image type the library does not accept.</summary>
    public static byte[] Bmp() =>
    [
        0x42, 0x4D, 0x3A, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x36, 0x00, 0x00, 0x00,
        0x28, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x00, 0x18, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x13, 0x0B, 0x00, 0x00, 0x13, 0x0B, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0x00, 0x00, 0x00,
    ];

    public static byte[] Svg() =>
        Encoding.UTF8.GetBytes("<?xml version=\"1.0\"?><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"10\" height=\"10\"><script>alert(1)</script></svg>");

    public static byte[] Text() => Encoding.UTF8.GetBytes("this is not an image, only a text file named photo.jpg");

    private static byte[] Encode(int width, int height, SKEncodedImageFormat format, SKColor color)
    {
        using var bitmap = new SKBitmap(width, height, SKColorType.Rgba8888, SKAlphaType.Unpremul);
        bitmap.Erase(color);
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(format, 90);
        return data.ToArray();
    }

    /// <summary>The pixel colour of the first pixel of an encoded image.</summary>
    public static SKColor FirstPixel(byte[] encoded)
    {
        using var bitmap = SKBitmap.Decode(encoded);
        return bitmap.GetPixel(0, 0);
    }

    public static (int Width, int Height) SizeOf(byte[] encoded)
    {
        using var bitmap = SKBitmap.Decode(encoded);
        return (bitmap.Width, bitmap.Height);
    }
}
