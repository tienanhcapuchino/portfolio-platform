using Portfolio.Domain.Content;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>U12: the settings of the CV layout, their two presets and what is refused.</summary>
public sealed class CvLayoutRulesTests
{
    private static readonly CvLayout Classic = CvLayout.Default;

    private static string[] Fields(CvLayout layout) => [.. layout.Validate().Select(issue => issue.Field)];

    [Theory]
    [InlineData(CvTemplate.Classic)]
    [InlineData(CvTemplate.Professional)]
    public void A_preset_passes_the_rules(CvTemplate template) =>
        Assert.Empty(CvLayout.Preset(template).Validate());

    [Fact]
    public void The_default_is_classic_as_the_cv_has_always_been()
    {
        Assert.Equal(CvTemplate.Classic, Classic.Template);
        Assert.Equal(
            [CvSectionId.Summary, CvSectionId.Experience, CvSectionId.Education, CvSectionId.Projects, CvSectionId.Skills],
            Classic.Sections.Select(section => section.Id));
        Assert.All(Classic.Sections, section => Assert.True(section.Visible));
        Assert.Equal(CvProjectMode.Auto, Classic.ProjectMode);
        Assert.False(Classic.IncludeFreelance);
    }

    [Fact]
    public void The_colours_of_classic_are_the_ones_the_renderer_used()
    {
        Assert.Equal(Colors.Grey.Darken3, Color.FromHex(Classic.Colors.Heading));
        Assert.Equal(Colors.Black, Color.FromHex(Classic.Colors.Body));
        Assert.Equal(Colors.Grey.Darken2, Color.FromHex(Classic.Colors.Secondary));
        Assert.Equal(Colors.Blue.Darken2, Color.FromHex(Classic.Colors.Link));
        Assert.Equal(Colors.Grey.Lighten1, Color.FromHex(Classic.Colors.Divider));
    }

    [Theory]
    [InlineData("#9e9e9e")]
    [InlineData("#777")]
    [InlineData("red")]
    [InlineData("")]
    public void A_colour_of_text_that_is_faint_or_not_a_hex_colour_is_refused(string colour)
    {
        var colours = Classic.Colors;

        Assert.Equal(["colors.heading"], Fields(Classic with { Colors = colours with { Heading = colour } }));
        Assert.Equal(["colors.body"], Fields(Classic with { Colors = colours with { Body = colour } }));
        Assert.Equal(["colors.secondary"], Fields(Classic with { Colors = colours with { Secondary = colour } }));
        Assert.Equal(["colors.link"], Fields(Classic with { Colors = colours with { Link = colour } }));
    }

    [Fact]
    public void A_divider_may_be_faint_but_must_be_a_colour()
    {
        Assert.Empty(Fields(Classic with { Colors = Classic.Colors with { Divider = "#EEEEEE" } }));
        Assert.Equal(["colors.divider"], Fields(Classic with { Colors = Classic.Colors with { Divider = "grey" } }));
    }

    // Professional writes white on the band of the heading colour. The contrast of white on a colour is the contrast of that
    // colour on white, so the rule of the heading colour covers it.
    [Theory]
    [InlineData("#767676", true)]
    [InlineData("#777777", false)]
    public void The_white_text_of_the_professional_band_needs_the_same_contrast(string heading, bool accepted)
    {
        var professional = CvLayout.Preset(CvTemplate.Professional);
        var layout = professional with { Colors = professional.Colors with { Heading = heading } };

        Assert.Equal(accepted ? [] : ["colors.heading"], Fields(layout));
    }

    [Fact]
    public void Every_section_is_there_once_and_experience_is_always_shown()
    {
        var sections = Classic.Sections;

        Assert.Equal(["sections"], Fields(Classic with { Sections = [.. sections.Skip(1)] }));
        Assert.Equal(["sections"], Fields(Classic with { Sections = [.. sections.Skip(1), sections[1]] }));
        Assert.Equal(
            ["sections"],
            Fields(Classic with { Sections = [.. sections.Select(item => item.Id == CvSectionId.Experience ? item with { Visible = false } : item)] }));
        Assert.Empty(Fields(Classic with { Sections = [.. sections.Reverse().Select(item => item with { Visible = item.Id == CvSectionId.Experience })] }));
    }

    [Fact]
    public void A_manual_choice_is_one_to_three_different_projects()
    {
        var ids = Enumerable.Range(0, 4).Select(_ => Guid.NewGuid()).ToList();
        CvLayout Manual(params Guid[] chosen) => Classic with { ProjectMode = CvProjectMode.Manual, ProjectIds = chosen };

        Assert.Empty(Fields(Manual(ids[0])));
        Assert.Empty(Fields(Manual(ids[0], ids[1], ids[2])));
        Assert.Equal(["projectIds"], Fields(Manual()));
        Assert.Equal(["projectIds"], Fields(Manual([.. ids])));
        Assert.Equal(["projectIds"], Fields(Manual(ids[0], ids[0])));
    }

    [Fact]
    public void Chosen_projects_are_limited_also_while_the_mode_is_automatic()
    {
        var id = Guid.NewGuid();

        Assert.Equal(["projectIds"], Fields(Classic with { ProjectIds = [id, id] }));
        Assert.Equal(["projectIds"], Fields(Classic with { ProjectIds = [.. Enumerable.Range(0, 4).Select(_ => Guid.NewGuid())] }));
    }

    [Fact]
    public void Publishing_the_same_draft_again_keeps_the_layout_before_it()
    {
        var record = CvLayoutRecord.Create("en", CvLayout.Preset(CvTemplate.Professional));
        record.Publish(DateTimeOffset.UtcNow);
        record.Publish(DateTimeOffset.UtcNow);

        Assert.Equal(CvTemplate.Classic, record.PreviousPublished!.Template);
        Assert.Equal(2, record.PublishedVersion);
    }

    [Fact]
    public void A_schema_version_of_the_future_is_refused() =>
        Assert.Equal(["schemaVersion"], Fields(Classic with { SchemaVersion = 2 }));

    [Fact]
    public void A_missing_part_is_refused_and_does_not_throw()
    {
        var empty = Classic with { Colors = null!, Sections = null!, ProjectIds = null! };

        Assert.Equal(["colors", "sections", "projectIds"], Fields(empty));
    }
}
