using System.Globalization;
using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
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
/// The drawing of the CV (PS32): one column, A4. The layout of the data (U12) chooses the template, the colours and the
/// order of the sections. Classic is black text with ruled headings; Professional has a band of the heading colour with
/// the name and the links, coloured headings and names, square bullets and skills in two columns. The font comes from
/// a file that travels with the application (see <see cref="CvFonts"/>), never from the system.
/// </summary>
public sealed class QuestPdfCvRenderer : ICvPdfRenderer
{
    private const float PageMargin = 36;

    // The body is 10 pt; a heading and the name of a position or a project stand out from it (12c).
    private const float HeadingSize = 11.5f;
    private const float EntrySize = 10.5f;

    private const float BlockGap = 9;

    // Professional: the column of the group names of the skills.
    private const float SkillGroupWidth = 100;

    public byte[] Render(CvData data)
    {
        ArgumentNullException.ThrowIfNull(data);
        CvFonts.EnsureRegistered();
        return Build(data).GeneratePdf();
    }

    private Document Build(CvData data)
    {
        var labels = Labels.For(data.Language);
        var look = Look.Of(data.Settings);

        return Document.Create(container => container.Page(page =>
        {
            page.Size(PageSizes.A4);
            if (look.Professional)
            {
                // The band reaches the edges of the first page, so the margins belong to the content.
                page.MarginBottom(PageMargin);
            }
            else
            {
                page.Margin(PageMargin);
            }

            page.DefaultTextStyle(style => style.FontFamily(CvFonts.Family).FontSize(10).LineHeight(1.35f).FontColor(look.Body));

            if (look.Professional)
            {
                page.Header().Column(header =>
                {
                    header.Item().ShowOnce().PaddingBottom(BlockGap).Element(band => Band(band, data, look));
                    header.Item().SkipOnce().Height(PageMargin);
                });
            }

            var content = look.Professional ? page.Content().PaddingHorizontal(PageMargin) : page.Content();
            content.Column(column =>
            {
                column.Spacing(BlockGap);
                if (!look.Professional)
                {
                    Header(column, data, look);
                }

                foreach (var section in HeadingsOf(data))
                {
                    switch (section)
                    {
                        case CvSectionId.Summary:
                            Section(column, labels.Summary, [body => body.Text(data.Summary)], gap: 0, look);
                            break;
                        case CvSectionId.Experience:
                            Experiences(column, labels.Experience, data.Work, labels, look);
                            break;
                        case CvSectionId.Education:
                            Experiences(column, labels.Education, data.Education, labels, look);
                            break;
                        case CvSectionId.Projects:
                            Projects(column, labels.Projects, data.ProjectList, look);
                            break;
                        default:
                            Skills(column, labels.Skills, data.SkillGroups, look);
                            break;
                    }
                }
            });
        }))
        .WithMetadata(new DocumentMetadata
        {
            Title = $"{data.FullName} - {labels.CvTitle}",
            Author = data.FullName,
            Language = data.Language == CvLanguage.Vi ? "vi-VN" : "en-US",
        });
    }

    /// <summary>The sections that are drawn, in order: those the layout shows that have something in them.</summary>
    public IReadOnlyList<CvSectionId> HeadingsOf(CvData data)
    {
        ArgumentNullException.ThrowIfNull(data);
        return data.Settings.Sections
            .Where(section => section.Visible && section.Id switch
            {
                CvSectionId.Experience => data.Work.Count > 0,
                CvSectionId.Education => data.Education.Count > 0,
                CvSectionId.Projects => data.ProjectList.Count > 0,
                CvSectionId.Skills => data.SkillGroups.Count > 0,
                _ => true,
            })
            .Select(section => section.Id)
            .ToList();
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

    private static void Header(ColumnDescriptor column, CvData data, Look look)
    {
        column.Item().Text(data.FullName).FontSize(22).Bold();

        if (data.Headline is not null)
        {
            column.Item().Text(data.Headline).FontSize(12).FontColor(look.Secondary);
        }

        if (data.AvailabilityLine is not null)
        {
            column.Item().Text(data.AvailabilityLine).FontColor(look.Secondary);
        }

        if (data.Links.Count > 0)
        {
            column.Item().Element(container => Links(container, data.Links, look.Link, Colors.Grey.Medium, underline: false));
        }
    }

    /// <summary>The head of Professional: white on the heading colour, which the rules keep dark enough.</summary>
    private static void Band(IContainer container, CvData data, Look look) =>
        container.Background(look.Heading).PaddingHorizontal(PageMargin).PaddingTop(30).PaddingBottom(22)
            .DefaultTextStyle(style => style.FontColor(Colors.White))
            .Column(column =>
            {
                column.Spacing(4);
                column.Item().Text(data.FullName).FontSize(24).Bold();
                if (data.Headline is not null)
                {
                    column.Item().Text(data.Headline.ToUpperInvariant()).Bold().LetterSpacing(0.1f);
                }

                if (data.AvailabilityLine is not null)
                {
                    column.Item().Text(data.AvailabilityLine);
                }

                if (data.Links.Count > 0)
                {
                    column.Item().Element(line => Links(line, data.Links, Colors.White, Colors.White, underline: true));
                }
            });

    /// <summary>Each link is a block of its own: a line that is full goes on with the next link, not inside an address.</summary>
    private static void Links(IContainer container, IReadOnlyList<CvLink> links, Color colour, Color separator, bool underline) =>
        container.Inlined(line =>
        {
            line.HorizontalSpacing(7);
            for (var index = 0; index < links.Count; index++)
            {
                var link = links[index];
                if (index > 0)
                {
                    line.Item().Text("|").FontColor(separator);
                }

                var shown = ShownAddress(link.Url);
                line.Item().Text(text =>
                {
                    var span = text.Hyperlink(link.Label is null ? shown : $"{link.Label}: {shown}", link.Url).FontColor(colour);
                    if (underline)
                    {
                        span.Underline();
                    }
                });
            }
        });

    /// <summary>
    /// A heading, its rule and its items. The heading goes to the next page together with the first item: it is never the last
    /// thing on a page. An item taller than a page still breaks.
    /// </summary>
    private static void Section(ColumnDescriptor column, string title, IReadOnlyList<Action<IContainer>> items, float gap, Look look)
    {
        column.Item().Column(section =>
        {
            section.Item().PreventPageBreak().Column(head =>
            {
                head.Spacing(3);
                if (look.Professional)
                {
                    // The rule goes on after the heading to the end of the line.
                    head.Item().Row(row =>
                    {
                        row.Spacing(6);
                        row.AutoItem().Text(title.ToUpperInvariant()).FontSize(HeadingSize).Bold().LetterSpacing(0.1f).FontColor(look.Heading);
                        row.RelativeItem().AlignMiddle().LineHorizontal(0.75f).LineColor(look.Divider);
                    });
                }
                else
                {
                    head.Item().Text(title.ToUpperInvariant()).FontSize(HeadingSize).Bold().FontColor(look.Heading);
                    head.Item().LineHorizontal(0.75f).LineColor(look.Divider);
                }

                head.Item().PaddingTop(2).Element(items[0]);
            });
            foreach (var item in items.Skip(1))
            {
                section.Item().PaddingTop(gap).Element(item);
            }
        });
    }

    private static void Experiences(ColumnDescriptor column, string title, IReadOnlyList<CvExperience> items, Labels labels, Look look)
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
                    var role = text.Span(item.Role).Bold().FontSize(EntrySize);
                    if (look.Professional)
                    {
                        role.FontColor(look.Heading);
                    }

                    text.Span($" - {item.Organization}");
                });
                if (!item.HideDates)
                {
                    var period = row.AutoItem().Text(Period(item, labels));
                    if (look.Professional)
                    {
                        period.Bold().FontColor(look.Heading);
                    }
                    else
                    {
                        period.FontColor(look.Secondary);
                    }
                }
            });
            if (item.Description is not null)
            {
                entry.Item().Text(item.Description);
            }

            foreach (var achievement in item.Achievements)
            {
                Bullet(entry, achievement, look);
            }
        })))], gap: 7, look);
    }

    private static void Projects(ColumnDescriptor column, string title, IReadOnlyList<CvProject> items, Look look)
    {
        if (items.Count == 0)
        {
            return;
        }

        Section(column, title, [.. items.Select(item => (Action<IContainer>)(container => container.ShowEntire().Column(entry =>
        {
            entry.Spacing(1);
            var name = entry.Item().Text(item.Title).FontSize(EntrySize).Bold();
            if (look.Professional)
            {
                name.FontColor(look.Heading);
            }

            if (item.Facts is not null)
            {
                entry.Item().Text(item.Facts).FontColor(look.Secondary);
            }

            if (item.Tags.Count > 0)
            {
                entry.Item().Text(string.Join(", ", item.Tags)).FontColor(look.Secondary);
            }

            if (item.Summary is not null)
            {
                entry.Item().Text(item.Summary);
            }

            foreach (var highlight in item.Highlights)
            {
                Bullet(entry, highlight, look);
            }

            if (item.Url is not null)
            {
                entry.Item().Hyperlink(item.Url).Text(ShownAddress(item.Url)).FontColor(look.Link);
            }
        })))], gap: 7, look);
    }

    private static void Skills(ColumnDescriptor column, string title, IReadOnlyList<CvSkillGroup> groups, Look look)
    {
        if (groups.Count == 0)
        {
            return;
        }

        Section(column, title, [.. groups.Select(group => (Action<IContainer>)(container =>
        {
            if (look.Professional)
            {
                // Two columns: the group, then its skills.
                container.Row(row =>
                {
                    row.Spacing(8);
                    row.ConstantItem(SkillGroupWidth).Text(group.Group ?? string.Empty).Bold().FontColor(look.Heading);
                    row.RelativeItem().Text(string.Join(", ", group.Skills));
                });
                return;
            }

            container.Text(text =>
            {
                if (group.Group is not null)
                {
                    text.Span(group.Group + ": ").Bold();
                }

                text.Span(string.Join(", ", group.Skills));
            });
        }))], gap: 2, look);
    }

    private static void Bullet(ColumnDescriptor entry, string text, Look look) =>
        entry.Item().Row(bullet =>
        {
            if (look.Professional)
            {
                bullet.ConstantItem(10).PaddingTop(5).AlignLeft().Width(3.5f).Height(3.5f).Background(look.Heading);
            }
            else
            {
                bullet.ConstantItem(10).Text("•");
            }

            bullet.RelativeItem().Text(text);
        });

    private static string Period(CvExperience item, Labels labels) =>
        string.Create(
            CultureInfo.InvariantCulture,
            $"{item.StartMonth:MM/yyyy} - {(item.EndMonth is { } end ? end.ToString("MM/yyyy", CultureInfo.InvariantCulture) : labels.Present)}");

    private sealed record Look(bool Professional, Color Heading, Color Body, Color Secondary, Color Link, Color Divider)
    {
        public static Look Of(CvLayout layout) => new(
            layout.Template == CvTemplate.Professional,
            Color.FromHex(layout.Colors.Heading),
            Color.FromHex(layout.Colors.Body),
            Color.FromHex(layout.Colors.Secondary),
            Color.FromHex(layout.Colors.Link),
            Color.FromHex(layout.Colors.Divider));
    }

    private sealed record Labels(
        string CvTitle,
        string Summary,
        string Experience,
        string Education,
        string Projects,
        string Skills,
        string Present)
    {
        public static Labels For(CvLanguage language) => language == CvLanguage.Vi
            ? new Labels("CV", "Tóm tắt", "Kinh nghiệm", "Học vấn", "Dự án", "Kỹ năng", "Hiện tại")
            : new Labels("Curriculum vitae", "Summary", "Experience", "Education", "Projects", "Skills", "Present");
    }
}
