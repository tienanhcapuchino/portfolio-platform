namespace Portfolio.Application.Media;

/// <summary>The WebP file made from an upload and what the owner and the log need to know about it.</summary>
public sealed record ProcessedImage(byte[] Content, int Width, int Height, long InputPixels);

public enum ImageRejection
{
    /// <summary>Not an image at all, or damaged (400 validation_failed, BR1.1).</summary>
    NotAnImage,

    /// <summary>An image or a document of a type that is not accepted, SVG included (415, BR1.1).</summary>
    UnsupportedType,

    /// <summary>Too many pixels or too much memory to decode (422 image_too_large_to_process, BR1.3).</summary>
    TooLargeToProcess,
}

/// <summary>A file the processor refused; the reason is one of <see cref="ImageRejection"/>.</summary>
public sealed class ImageRejectedException(ImageRejection reason) : Exception("The image was refused: " + reason)
{
    public ImageRejection Reason { get; } = reason;
}

/// <summary>
/// Turns an upload into one WebP file (BR1.4): the type is read from the content, the pixels are counted before the
/// file is decoded, the long edge is cut to 2000 pixels, metadata is dropped and an animated GIF keeps its first frame.
/// </summary>
public interface IImageProcessor
{
    /// <exception cref="ImageRejectedException">The file is not accepted.</exception>
    ProcessedImage Process(ReadOnlyMemory<byte> content);
}
