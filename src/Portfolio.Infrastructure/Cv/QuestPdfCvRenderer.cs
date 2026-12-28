using System.Globalization;
using Portfolio.Application.Cv;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Portfolio.Infrastructure.Cv;

/// <summary>Draws a CV as a PDF. It is a seam so the service can be tested with a renderer that fails or hangs.</summary>
public interface ICvPdfRenderer
{
    byte[] Render(CvData data);
}

/// <summary>
/// The layout of the CV (PS32): one column, A4, the same data as the CV page. The font comes from
/// a file that travels with the application (see <see cref="CvFonts"/>), never from the system.
/// </summary>
public sealed class QuestPdfCvRenderer : ICvPdfRenderer
{
    private const float PageMargin = 36;

    // The body is 10 pt; a heading and the name of a position or a project stand out from it (12c).
    private const float HeadingSize = 11.5f;
    private const float EntrySize = 10.5f;

    public byte[] Render(CvData data)
    {
        ArgumentNullException.ThrowIfNull(data);
        CvFonts.EnsureRegistered();
        var labels = Labels.For(data.Language);

        var document = Document.Create(container => container.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(PageMargin);
            page.DefaultTextStyle(style => style.FontFamily(CvFonts.Family).FontSize(10).LineHeight(1.35f));
            page.Content().Column(column =>
            {
                column.Spacing(9);
                Header(column, data, labels);
                Section(column, labels.Summary, [body => body.Text(data.Summary)], gap: 0);
                Experiences(column, labels.Experience, data.Work, labels);
                Experiences(column, labels.Education, data.Education, labels);
                Projects(column, labels.Projects, data.ProjectList);
                Skills(column, labels.Skills, data.SkillGroups);
            });
        }))
        .WithMetadata(new DocumentMetadata
        {
            Title = $"{data.FullName} - {labels.CvTitle}",
            Author = data.FullName,
            Language = data.Language == CvLanguage.Vi ? "vi-VN" : "en-US",
        });

        return document.GeneratePdf();
    }

    /// <summary>An address as it is read: without its scheme and <c>www.</c>, so a line does not break in the middle of it.</summary>
    public static string ShownAddress(string url)
    {
        ArgumentNullException.ThrowIfNull(url);
        if (url.StartsWith("mailto:", StringComparison.OrdinalIgnoreCase))
        {
            return url["mailto:".Length..];
        }

        var shown = url;
        foreach (var prefix in (string[])["https://", "http://", "www."])
        {
            if (shown.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            {
                shown = shown[prefix.Length..];
            }
        }

        return shown;
    }

    private static void Header(ColumnDescriptor column, CvData data, Labels labels)
    {
        column.Item().Text(data.FullName).FontSize(22).Bold();
        if (data.Headline is not null)
        {
            column.Item().Text(data.Headline).FontSize(12).FontColor(Colors.Grey.Darken2);
        }

        column.Item().Column(open =>
        {
            open.Item().Text(labels.Availability).FontColor(Colors.Grey.Darken2);
            open.Item().Text(labels.BasedIn).FontColor(Colors.Grey.Darken2);
        });

        if (data.Links.Count > 0)
        {
            // Each link is a block of its own: a line that is full goes on with the next link, not inside an address.
            column.Item().Inlined(line =>
            {
                line.HorizontalSpacing(7);
                for (var index = 0; index < data.Links.Count; index++)
                {
                    var link = data.Links[index];
                    if (index > 0)
                    {
                        line.Item().Text("|").FontColor(Colors.Grey.Medium);
                    }

                    var shown = ShownAddress(link.Url);
                    line.Item().Text(text => text
                        .Hyperlink(link.Label is null ? shown : $"{link.Label}: {shown}", link.Url)
                        .FontColor(Colors.Blue.Darken2));
                }
            });
        }
    }

    /// <summary>
    /// A heading, its rule and its items. The heading goes to the next page together with the first item: it is never the last
    /// thing on a page. An item taller than a page still breaks.
    /// </summary>
    private static void Section(ColumnDescriptor column, string title, IReadOnlyList<Action<IContainer>> items, float gap)
    {
        column.Item().Column(section =>
        {
            section.Item().PreventPageBreak().Column(head =>
            {
                head.Spacing(3);
                head.Item().Text(title.ToUpperInvariant()).FontSize(HeadingSize).Bold().FontColor(Colors.Grey.Darken3);
                head.Item().LineHorizontal(0.75f).LineColor(Colors.Grey.Lighten1);
                head.Item().PaddingTop(2).Element(items[0]);
            });
            foreach (var item in items.Skip(1))
            {
                section.Item().PaddingTop(gap).Element(item);
            }
        });
    }

    private static void Experiences(ColumnDescriptor column, string title, IReadOnlyList<CvExperience> items, Labels labels)
    {
        if (items.Count == 0)
        {
            return;
        }

        Section(column, title, [.. items.Select(item => (Action<IContainer>)(container => container.Column(entry =>
        {
            entry.Spacing(1);
            entry.Item().Row(row =>
            {
                row.RelativeItem().Text(text =>
                {
                    text.Span(item.Role).Bold().FontSize(EntrySize);
                    text.Span($" - {item.Organization}");
                });
                if (!item.HideDates)
                {
                    row.AutoItem().Text(Period(item, labels)).FontColor(Colors.Grey.Darken2);
                }
            });
            if (item.Description is not null)
            {
                entry.Item().Text(item.Description);
            }

            foreach (var achievement in item.Achievements)
            {
                entry.Item().Row(bullet =>
                {
                    bullet.ConstantItem(10).Text("•");
                    bullet.RelativeItem().Text(achievement);
                });
            }
        })))], gap: 7);
    }

    private static void Projects(ColumnDescriptor column, string title, IReadOnlyList<CvProject> items)
    {
        if (items.Count == 0)
        {
            return;
        }

        Section(column, title, [.. items.Select(item => (Action<IContainer>)(container => container.ShowEntire().Column(entry =>
        {
            entry.Spacing(1);
            entry.Item().Text(item.Title).FontSize(EntrySize).Bold();
            if (item.Facts is not null)
            {
                entry.Item().Text(item.Facts).FontColor(Colors.Grey.Darken2);
            }

            if (item.Tags.Count > 0)
            {
                entry.Item().Text(string.Join(", ", item.Tags)).FontColor(Colors.Grey.Darken2);
            }

            if (item.Summary is not null)
            {
                entry.Item().Text(item.Summary);
            }

            foreach (var highlight in item.Highlights)
            {
                entry.Item().Row(bullet =>
                {
                    bullet.ConstantItem(10).Text("•");
                    bullet.RelativeItem().Text(highlight);
                });
            }

            if (item.Url is not null)
            {
                entry.Item().Hyperlink(item.Url).Text(ShownAddress(item.Url)).FontColor(Colors.Blue.Darken2);
            }
        })))], gap: 7);
    }

    private static void Skills(ColumnDescriptor column, string title, IReadOnlyList<CvSkillGroup> groups)
    {
        if (groups.Count == 0)
        {
            return;
        }

        Section(column, title, [.. groups.Select(group => (Action<IContainer>)(container => container.Text(text =>
        {
            if (group.Group is not null)
            {
                text.Span(group.Group + ": ").Bold();
            }

            text.Span(string.Join(", ", group.Skills));
        })))], gap: 2);
    }

    private static string Period(CvExperience item, Labels labels) =>
        string.Create(
            CultureInfo.InvariantCulture,
            $"{item.StartMonth:MM/yyyy} - {(item.EndMonth is { } end ? end.ToString("MM/yyyy", CultureInfo.InvariantCulture) : labels.Present)}");

    private sealed record Labels(
        string CvTitle,
        string Summary,
        string Experience,
        string Education,
        string Projects,
        string Skills,
        string Present,
        string Availability,
        string BasedIn)
    {
        public static Labels For(CvLanguage language) => language == CvLanguage.Vi
            ? new Labels("CV", "Tóm tắt", "Kinh nghiệm", "Học vấn", "Dự án", "Kỹ năng", "Hiện tại", "Nhận việc toàn thời gian và dự án riêng", "Ở Bắc Ninh. Làm tại Bắc Ninh, Hà Nội hoặc từ xa.")
            : new Labels("Curriculum vitae", "Summary", "Experience", "Education", "Projects", "Skills", "Present", "Open to full-time roles and freelance projects", "Based in Bac Ninh, Vietnam. On site in Bac Ninh or Hanoi, or remote.");
    }
}
