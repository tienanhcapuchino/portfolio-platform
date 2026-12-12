using Portfolio.Application.Content;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.Media;

/// <summary>The public <c>cover</c> of a project: path from the id, alt always a pair of languages (BR2.1, BR6.1, BR6.3, C1c).</summary>
[Trait("Unit", "u5-media")]
public sealed class PublicCoverMapperTests
{
    private static readonly DateTimeOffset Date = new(2026, 12, 1, 0, 0, 0, TimeSpan.Zero);

    private static ProjectListRow Row(Guid? cover, string? altVi = null, string? altEn = null) =>
        new(
            "slug",
            Date,
            new LocalizedText("Tên", "Name"),
            new LocalizedText("Tóm tắt", "Summary"),
            [],
            [],
            false,
            cover,
            true,
            true,
            altVi,
            altEn);

    private static Project ProjectWith(Guid? cover) =>
        Project.Create(new ProjectDraft("slug", PublicationState.Published(Date))
        {
            Title = new LocalizedText("Tên", "Name"),
            Summary = new LocalizedText("Tóm tắt", "Summary"),
            Body = new LocalizedText("Nội dung", "Body"),
            CoverMediaId = cover,
        });

    [Fact]
    public void A_project_without_a_cover_has_a_null_cover_in_the_list_and_the_detail()
    {
        Assert.Null(PublicContentMapper.ToSummary(Row(null)).Cover);
        Assert.Null(PublicContentMapper.ToDetail(ProjectWith(null)).Cover);
    }

    [Fact]
    public void A_cover_has_the_public_path_of_its_id_and_the_alt_in_both_languages()
    {
        var id = Guid.CreateVersion7();

        var cover = PublicContentMapper.ToSummary(Row(id, "Ảnh bìa", "Cover")).Cover!;

        Assert.Equal($"/api/public/media/{id}.webp", cover.PublicPath);
        Assert.Equal(new Localized("Ảnh bìa", "Cover"), cover.Alt);
    }

    [Fact]
    public void A_cover_without_alt_text_has_an_object_with_two_empty_strings_not_null()
    {
        var id = Guid.CreateVersion7();

        var list = PublicContentMapper.ToSummary(Row(id)).Cover!;
        var detail = PublicContentMapper.ToDetail(ProjectWith(id), null).Cover!;

        Assert.Equal(new Localized(string.Empty, string.Empty), list.Alt);
        Assert.Equal(new Localized(string.Empty, string.Empty), detail.Alt);
        Assert.Equal(list.PublicPath, detail.PublicPath);
    }

    [Fact]
    public void The_detail_uses_the_alt_the_reader_found()
    {
        var id = Guid.CreateVersion7();

        var cover = PublicContentMapper.ToDetail(ProjectWith(id), new CoverAlt("Vi", "En")).Cover!;

        Assert.Equal(new Localized("Vi", "En"), cover.Alt);
    }

    [Fact]
    public void A_cover_does_not_change_the_other_fields_of_the_answer()
    {
        var id = Guid.CreateVersion7();

        var with = PublicContentMapper.ToSummary(Row(id));
        var without = PublicContentMapper.ToSummary(Row(null));

        Assert.Equal(without.Slug, with.Slug);
        Assert.Equal(without.Title, with.Title);
        Assert.Equal(without.Summary, with.Summary);
        Assert.Equal(without.Featured, with.Featured);
    }
}
