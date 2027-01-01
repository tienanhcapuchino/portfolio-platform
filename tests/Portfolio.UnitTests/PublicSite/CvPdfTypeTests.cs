using System.Globalization;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Cv;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>12c: the headings of the CV and the names of a position or a project stand out from the text.</summary>
public sealed partial class CvPdfTypeTests
{
    [GeneratedRegex(@"stream\r?\n(.*?)\r?\nendstream", RegexOptions.Singleline)]
    private static partial Regex Streams();

    [GeneratedRegex(@"/\w+ ([\d.]+) Tf")]
    private static partial Regex FontSizes();

    [Fact]
    public void The_pdf_uses_a_size_for_headings_and_one_for_names_above_the_body()
    {
        var data = CvSamples.Data(
            CvSamples.Source(
                CvSamples.Profile(),
                experiences: [CvSamples.Work()],
                skills: [CvSamples.Skill("C#", "C#")]));

        var sizes = Sizes(new QuestPdfCvRenderer().Render(data));

        // Body, position and project names, section headings, headline, name.
        Assert.Equal([10f, 10.5f, 11.5f, 12f, 22f], sizes);
    }

    [Fact]
    public void Professional_has_a_larger_name_and_a_headline_of_the_body_size()
    {
        var data = CvSamples.Data(
            CvSamples.Source(
                CvSamples.Profile(),
                experiences: [CvSamples.Work()],
                skills: [CvSamples.Skill("C#", "C#")]))
            with
        { Layout = CvLayout.Preset(CvTemplate.Professional) };

        var sizes = Sizes(new QuestPdfCvRenderer().Render(data));

        // Body and headline, position and project names, section headings, name.
        Assert.Equal([10f, 10.5f, 11.5f, 24f], sizes);
    }

    private static float[] Sizes(byte[] pdf)
    {
        var found = new SortedSet<float>();
        foreach (Match stream in Streams().Matches(Encoding.Latin1.GetString(pdf)))
        {
            var bytes = Encoding.Latin1.GetBytes(stream.Groups[1].Value);
            try
            {
                using var inflate = new ZLibStream(new MemoryStream(bytes), CompressionMode.Decompress);
                using var reader = new StreamReader(inflate, Encoding.Latin1);
                foreach (Match size in FontSizes().Matches(reader.ReadToEnd()))
                {
                    found.Add(float.Parse(size.Groups[1].Value, CultureInfo.InvariantCulture));
                }
            }
            catch (InvalidDataException)
            {
                // Not a compressed stream (an image or a font file).
            }
        }

        return [.. found];
    }
}
