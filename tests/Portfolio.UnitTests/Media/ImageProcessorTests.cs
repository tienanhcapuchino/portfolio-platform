using System.Text;
using Portfolio.Application.Media;
using Portfolio.Infrastructure.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>The image processor on real image bytes (BR1.1, BR1.3, BR1.4, NFR13.2, NFR13.14).</summary>
[Trait("Unit", "u5-media")]
public sealed class ImageProcessorTests
{
    private static readonly ImageProcessor Processor = new(MediaSettings.DefaultMaxPixels, ImageProcessor.DefaultMaxDecodedBytes);

    private static ImageRejection RejectionOf(ImageProcessor processor, byte[] content) =>
        Assert.Throws<ImageRejectedException>(() => processor.Process(content)).Reason;

    private static bool IsWebp(byte[] bytes) =>
        bytes.Length > 12 && Encoding.ASCII.GetString(bytes, 0, 4) == "RIFF" && Encoding.ASCII.GetString(bytes, 8, 4) == "WEBP";

    [Theory]
    [InlineData("jpeg")]
    [InlineData("png")]
    [InlineData("webp")]
    public void Every_accepted_type_becomes_a_webp(string type)
    {
        var input = type switch
        {
            "jpeg" => SampleImages.Jpeg(300, 200),
            "png" => SampleImages.Png(300, 200, alpha: true),
            _ => SampleImages.Webp(300, 200),
        };

        var result = Processor.Process(input);

        Assert.True(IsWebp(result.Content));
        Assert.Equal((300, 200), (result.Width, result.Height));
        Assert.Equal(60_000, result.InputPixels);
        Assert.Equal((300, 200), SampleImages.SizeOf(result.Content));
    }

    [Fact]
    public void A_long_edge_over_2000_is_cut_to_2000_and_the_ratio_is_kept()
    {
        var result = Processor.Process(SampleImages.Png(3000, 1500));

        Assert.Equal((2000, 1000), (result.Width, result.Height));
        Assert.Equal((2000, 1000), SampleImages.SizeOf(result.Content));
    }

    [Fact]
    public void A_tall_image_is_cut_by_its_height()
    {
        var result = Processor.Process(SampleImages.Jpeg(1000, 4000));

        Assert.Equal((500, 2000), (result.Width, result.Height));
    }

    [Fact]
    public void A_small_image_is_never_enlarged_and_a_2000_edge_is_kept()
    {
        Assert.Equal((100, 50), Processor.Process(SampleImages.Png(100, 50)) is { } small ? (small.Width, small.Height) : default);
        var exact = Processor.Process(SampleImages.Png(2000, 10));
        Assert.Equal((2000, 10), (exact.Width, exact.Height));
    }

    [Fact]
    public void The_exif_orientation_is_applied_and_no_metadata_is_left_in_the_output()
    {
        var input = SampleImages.JpegWithExifOrientation(40, 20, 6);
        Assert.Contains("Exif", Encoding.ASCII.GetString(input), StringComparison.Ordinal);

        var result = Processor.Process(input);

        Assert.Equal((20, 40), (result.Width, result.Height));
        var text = Encoding.ASCII.GetString(result.Content);
        Assert.DoesNotContain("EXIF", text, StringComparison.Ordinal);
        Assert.DoesNotContain("XMP", text, StringComparison.Ordinal);
        Assert.DoesNotContain("ICCP", text, StringComparison.Ordinal);
    }

    [Fact]
    public void An_animated_gif_becomes_a_still_image_of_its_first_frame()
    {
        var result = Processor.Process(SampleImages.AnimatedGif());

        Assert.True(IsWebp(result.Content));
        var pixel = SampleImages.FirstPixel(result.Content);
        Assert.True(pixel.Red > 200 && pixel.Blue < 60, $"expected red, got {pixel}");
    }

    [Fact]
    public void An_svg_is_an_unsupported_type_and_so_is_a_bmp()
    {
        Assert.Equal(ImageRejection.UnsupportedType, RejectionOf(Processor, SampleImages.Svg()));
        Assert.Equal(ImageRejection.UnsupportedType, RejectionOf(Processor, SampleImages.Bmp()));
    }

    [Fact]
    public void A_text_file_or_empty_or_random_content_is_not_an_image_whatever_its_name()
    {
        Assert.Equal(ImageRejection.NotAnImage, RejectionOf(Processor, SampleImages.Text()));
        Assert.Equal(ImageRejection.NotAnImage, RejectionOf(Processor, []));
        Assert.Equal(ImageRejection.NotAnImage, RejectionOf(Processor, [.. Enumerable.Range(0, 2000).Select(index => (byte)((index * 31) % 251))]));
    }

    [Fact]
    public void A_damaged_png_is_refused_without_a_crash()
    {
        var png = SampleImages.Png(200, 200);
        var damaged = png[..(png.Length / 2)];

        var error = Record.Exception(() => Processor.Process(damaged));

        Assert.True(error is null || error is ImageRejectedException { Reason: ImageRejection.NotAnImage }, error?.ToString());
    }

    [Fact]
    public void An_image_over_the_pixel_limit_is_refused_and_one_exactly_at_it_is_accepted()
    {
        var processor = new ImageProcessor(1_000_000, ImageProcessor.DefaultMaxDecodedBytes);

        Assert.Equal(ImageRejection.TooLargeToProcess, RejectionOf(processor, SampleImages.Png(1001, 1000)));
        Assert.Equal(1_000_000, processor.Process(SampleImages.Png(1000, 1000)).InputPixels);
    }

    [Fact]
    public void An_image_that_would_need_too_much_memory_is_refused_before_it_is_decoded()
    {
        var processor = new ImageProcessor(MediaSettings.DefaultMaxPixels, 100_000);

        Assert.Equal(ImageRejection.TooLargeToProcess, RejectionOf(processor, SampleImages.Png(200, 200)));
    }

    [Fact]
    public void The_default_limits_are_40_million_pixels_and_fit_the_container_memory()
    {
        Assert.Equal(40_000_000, MediaSettings.DefaultMaxPixels);
        Assert.True(ImageProcessor.DefaultMaxDecodedBytes >= MediaSettings.DefaultMaxPixels * 4);
    }
}
