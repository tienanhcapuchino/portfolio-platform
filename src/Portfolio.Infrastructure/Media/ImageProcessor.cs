using System.Text;
using Portfolio.Application.Media;
using Portfolio.Domain.Media;
using SkiaSharp;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// SkiaSharp (MIT): the type comes from the content (BR1.1), the pixels are counted from the header before anything is
/// decoded (BR1.3, NFR13.2), the long edge is cut to 2000 pixels without enlarging, the EXIF orientation is applied,
/// a GIF keeps its first frame and the result is a lossy WebP of quality 80 (BR1.4). The Skia encoder writes no EXIF, ICC or
/// XMP, so no metadata reaches the output. A decode that would need too much memory is a refusal of that one image,
/// not a failure of the api (NFR13.14).
/// </summary>
public sealed class ImageProcessor : IImageProcessor
{
    public const int Quality = 80;

    /// <summary>A decoded bitmap above this size is refused before decoding; the api container has 448m (NFR13.14).</summary>
    public const long DefaultMaxDecodedBytes = 200L * 1024 * 1024;

    private readonly long _maxPixels;
    private readonly long _maxDecodedBytes;

    public ImageProcessor(MediaSettings settings)
        : this(settings.MaxPixels, DefaultMaxDecodedBytes)
    {
    }

    public ImageProcessor(long maxPixels, long maxDecodedBytes)
    {
        _maxPixels = maxPixels;
        _maxDecodedBytes = maxDecodedBytes;
    }

    public ProcessedImage Process(ReadOnlyMemory<byte> content)
    {
        if (content.IsEmpty)
        {
            throw new ImageRejectedException(ImageRejection.NotAnImage);
        }

        try
        {
            return Run(content);
        }
        catch (OutOfMemoryException)
        {
            throw new ImageRejectedException(ImageRejection.TooLargeToProcess);
        }
    }

    private ProcessedImage Run(ReadOnlyMemory<byte> content)
    {
        using var data = SKData.CreateCopy(content.Span);
        using var stream = new SKMemoryStream(data);
        using var codec = SKCodec.Create(stream);
        if (codec is null)
        {
            // A text that starts like an SVG is a type we do not accept (415); anything else is not an image (400).
            throw new ImageRejectedException(LooksLikeSvg(content.Span) ? ImageRejection.UnsupportedType : ImageRejection.NotAnImage);
        }

        if (codec.EncodedFormat is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp or SKEncodedImageFormat.Gif))
        {
            throw new ImageRejectedException(ImageRejection.UnsupportedType);
        }

        var info = codec.Info;
        long pixels = (long)info.Width * info.Height;
        if (info.Width < 1 || info.Height < 1)
        {
            throw new ImageRejectedException(ImageRejection.NotAnImage);
        }

        // Counted from the header, before a single pixel is decoded (NFR13.2).
        if (pixels > _maxPixels || pixels * 4 > _maxDecodedBytes)
        {
            throw new ImageRejectedException(ImageRejection.TooLargeToProcess);
        }

        var origin = codec.EncodedOrigin;
        var decodeInfo = new SKImageInfo(info.Width, info.Height, SKColorType.Rgba8888, SKAlphaType.Unpremul);
        using var decoded = SKBitmap.Decode(codec, decodeInfo);
        if (decoded is null)
        {
            throw new ImageRejectedException(ImageRejection.NotAnImage);
        }

        using var resized = ResizeIfNeeded(decoded);
        using var oriented = Orient(resized ?? decoded, origin);
        var final = oriented ?? resized ?? decoded;

        using var image = SKImage.FromBitmap(final);
        using var encoded = image.Encode(SKEncodedImageFormat.Webp, Quality);
        if (encoded is null)
        {
            throw new ImageRejectedException(ImageRejection.NotAnImage);
        }

        return new ProcessedImage(encoded.ToArray(), final.Width, final.Height, pixels);
    }

    /// <summary>Scales down so the long edge is at most 2000; a smaller image is never enlarged (BR1.4).</summary>
    private static SKBitmap? ResizeIfNeeded(SKBitmap source)
    {
        var longEdge = Math.Max(source.Width, source.Height);
        if (longEdge <= MediaAsset.MaxEdge)
        {
            return null;
        }

        var scale = (double)MediaAsset.MaxEdge / longEdge;
        var width = Math.Max(1, (int)Math.Round(source.Width * scale));
        var height = Math.Max(1, (int)Math.Round(source.Height * scale));
        var resized = source.Resize(
            new SKImageInfo(width, height, SKColorType.Rgba8888, SKAlphaType.Unpremul),
            new SKSamplingOptions(SKCubicResampler.Mitchell));
        return resized ?? throw new ImageRejectedException(ImageRejection.TooLargeToProcess);
    }

    /// <summary>Turns the pixels the way the EXIF orientation says, so the result needs no tag; null when no change is needed.</summary>
    private static SKBitmap? Orient(SKBitmap source, SKEncodedOrigin origin)
    {
        if (origin is SKEncodedOrigin.TopLeft or SKEncodedOrigin.Default)
        {
            return null;
        }

        float w = source.Width;
        float h = source.Height;
        var swap = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var matrix = origin switch
        {
            SKEncodedOrigin.TopRight => new SKMatrix { ScaleX = -1, TransX = w, ScaleY = 1, Persp2 = 1 },
            SKEncodedOrigin.BottomRight => new SKMatrix { ScaleX = -1, TransX = w, ScaleY = -1, TransY = h, Persp2 = 1 },
            SKEncodedOrigin.BottomLeft => new SKMatrix { ScaleX = 1, ScaleY = -1, TransY = h, Persp2 = 1 },
            SKEncodedOrigin.LeftTop => new SKMatrix { SkewX = 1, SkewY = 1, Persp2 = 1 },
            SKEncodedOrigin.RightTop => new SKMatrix { SkewX = -1, TransX = h, SkewY = 1, Persp2 = 1 },
            SKEncodedOrigin.RightBottom => new SKMatrix { SkewX = -1, TransX = h, SkewY = -1, TransY = w, Persp2 = 1 },
            SKEncodedOrigin.LeftBottom => new SKMatrix { SkewX = 1, SkewY = -1, TransY = w, Persp2 = 1 },
            _ => SKMatrix.Identity,
        };

        var target = new SKBitmap(
            swap ? source.Height : source.Width,
            swap ? source.Width : source.Height,
            SKColorType.Rgba8888,
            SKAlphaType.Unpremul);
        using var canvas = new SKCanvas(target);
        canvas.Clear(SKColors.Transparent);
        canvas.SetMatrix(matrix);
        canvas.DrawBitmap(source, 0f, 0f, new SKSamplingOptions(SKFilterMode.Nearest));
        return target;
    }

    /// <summary>An SVG is text that begins with an xml declaration or an svg element (BR1.1: refused as 415, not as 400).</summary>
    private static bool LooksLikeSvg(ReadOnlySpan<byte> bytes)
    {
        var head = bytes[..Math.Min(bytes.Length, 2048)];
        var start = head.Length >= 3 && head[0] == 0xEF && head[1] == 0xBB && head[2] == 0xBF ? 3 : 0;
        var text = Encoding.UTF8.GetString(head[start..]).TrimStart();
        if (text.StartsWith("<svg", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        var xmlLike = text.StartsWith("<?xml", StringComparison.OrdinalIgnoreCase)
            || text.StartsWith("<!DOCTYPE svg", StringComparison.OrdinalIgnoreCase)
            || text.StartsWith("<!--", StringComparison.Ordinal);
        return xmlLike && text.Contains("<svg", StringComparison.OrdinalIgnoreCase);
    }
}
