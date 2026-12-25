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
                Section(column, labels.Summary, body => body.Text(data.Summary));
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

    private static void Header(ColumnDescriptor column, CvData data, Labels labels)
    {
        column.Item().Text(data.FullName).FontSize(22).Bold();
        if (data.Headline is not null)
        {
            column.Item().Text(data.Headline).FontSize(12).FontColor(Colors.Grey.Darken2);
        }

        column.Item().Text(labels.Availability).FontColor(Colors.Grey.Darken2);

        if (data.Links.Count > 0)
        {
            column.Item().Text(text =>
            {
                for (var index = 0; index < data.Links.Count; index++)
                {
                    var link = data.Links[index];
                    if (index > 0)
                    {
                        text.Span("  |  ").FontColor(Colors.Grey.Medium);
                    }

                    var shown = link.Url.StartsWith("mailto:", StringComparison.OrdinalIgnoreCase)
                        ? link.Url["mailto:".Length..]
                        : link.Url;
                    text.Span(link.Label is null ? shown : $"{link.Label}: {shown}").FontColor(Colors.Blue.Darken2);
                }
            });
        }
    }

    private static void Section(ColumnDescriptor column, string title, Action<IContainer> body)
    {
        column.Item().Column(section =>
        {
            section.Spacing(3);
            section.Item().Text(title.ToUpperInvariant()).FontSize(10).Bold().FontColor(Colors.Grey.Darken3);
            section.Item().LineHorizontal(0.75f).LineColor(Colors.Grey.Lighten1);
            section.Item().PaddingTop(2).Element(body);
        });
    }

    private static void Experiences(ColumnDescriptor column, string title, IReadOnlyList<CvExperience> items, Labels labels)
    {
        if (items.Count == 0)
        {
            return;
        }

        Section(column, title, body => body.Column(list =>
        {
            list.Spacing(7);
            foreach (var item in items)
            {
                list.Item().Column(entry =>
                {
                    entry.Spacing(1);
                    entry.Item().Row(row =>
                    {
                        row.RelativeItem().Text(text =>
                        {
                            text.Span(item.Role).Bold();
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
                });
            }
        }));
    }

    private static void Projects(ColumnDescriptor column, string title, IReadOnlyList<CvProject> items)
    {
        if (items.Count == 0)
        {
            return;
        }

        Section(column, title, body => body.Column(list =>
        {
            list.Spacing(7);
            foreach (var item in items)
            {
                list.Item().ShowEntire().Column(entry =>
                {
                    entry.Spacing(1);
                    entry.Item().Text(item.Title).Bold();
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
                        entry.Item().Text(item.Url).FontColor(Colors.Blue.Darken2);
                    }
                });
            }
        }));
    }

    private static void Skills(ColumnDescriptor column, string title, IReadOnlyList<CvSkillGroup> groups)
    {
        if (groups.Count == 0)
        {
            return;
        }

        Section(column, title, body => body.Column(list =>
        {
            list.Spacing(2);
            foreach (var group in groups)
            {
                list.Item().Text(text =>
                {
                    if (group.Group is not null)
                    {
                        text.Span(group.Group + ": ").Bold();
                    }

                    text.Span(string.Join(", ", group.Skills));
                });
            }
        }));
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
        string Availability)
    {
        public static Labels For(CvLanguage language) => language == CvLanguage.Vi
            ? new Labels("CV", "Tóm tắt", "Kinh nghiệm", "Học vấn", "Dự án", "Kỹ năng", "Hiện tại", "Nhận việc toàn thời gian và dự án riêng")
            : new Labels("Curriculum vitae", "Summary", "Experience", "Education", "Projects", "Skills", "Present", "Open to full-time roles and freelance projects");
    }
}
