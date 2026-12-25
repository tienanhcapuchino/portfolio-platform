using Portfolio.Domain.Branding;

namespace Portfolio.UnitTests.PublicSiteV2;

/// <summary>The closing section text of the home page, kept with the branding settings (U15, C5 of the work file).</summary>
[Trait("Unit", "u15-public-site-v2")]
public sealed class BrandingClosingTextTests
{
    private static readonly IReadOnlyDictionary<Guid, ImageSize> NoImages = new Dictionary<Guid, ImageSize>();

    private static string[] Codes(BrandingDraft draft) =>
        BrandingRules.Validate(draft, NoImages).Select(issue => $"{issue.Field}:{issue.Code}").ToArray();

    [Fact]
    public void The_default_has_no_closing_text_and_is_valid()
    {
        var draft = BrandingDraft.Default;

        Assert.Null(draft.ClosingTitleVi);
        Assert.Empty(Codes(draft));
    }

    [Fact]
    public void The_texts_are_cleaned_and_empty_becomes_none()
    {
        var clean = BrandingRules.Normalize(BrandingDraft.Default with { ClosingTitleVi = "  Tiêu đề  ", ClosingTitleEn = "   ", ClosingTextVi = null, ClosingTextEn = " Text " });

        Assert.Equal("Tiêu đề", clean.ClosingTitleVi);
        Assert.Null(clean.ClosingTitleEn);
        Assert.Equal("Text", clean.ClosingTextEn);
    }

    [Fact]
    public void The_limits_are_120_for_the_title_and_300_for_the_sentence_and_no_line_break()
    {
        Assert.Empty(Codes(BrandingDraft.Default with { ClosingTitleVi = new string('a', 120), ClosingTextEn = new string('a', 300) }));
        Assert.Equal(["closingTitle.en:too_long"], Codes(BrandingDraft.Default with { ClosingTitleEn = new string('a', 121) }));
        Assert.Equal(["closingText.vi:too_long"], Codes(BrandingDraft.Default with { ClosingTextVi = new string('a', 301) }));
        Assert.Equal(["closingText.en:invalid_characters"], Codes(BrandingDraft.Default with { ClosingTextEn = "one\ntwo" }));
    }

    [Fact]
    public void A_change_of_the_closing_text_is_a_change_of_the_text_group()
    {
        var before = BrandingDraft.Default;

        Assert.Equal([BrandingGroups.Text], BrandingRules.ChangedGroups(before, before with { ClosingTitleVi = "Mới" }));
        Assert.Empty(BrandingRules.ChangedGroups(before, before with { ClosingTitleVi = "  " }));
    }

    [Fact]
    public void A_saved_record_gives_the_closing_text_back_in_its_draft()
    {
        var settings = SiteSettings.Create(BrandingDraft.Default with { ClosingTitleVi = "Vi", ClosingTitleEn = "En", ClosingTextVi = "Câu", ClosingTextEn = "Line" });

        var draft = settings.ToDraft();

        Assert.Equal(("Vi", "En", "Câu", "Line"), (draft.ClosingTitleVi, draft.ClosingTitleEn, draft.ClosingTextVi, draft.ClosingTextEn));
    }

    [Fact]
    public void The_five_themes_replace_the_old_codes_and_none_of_the_old_codes_is_known()
    {
        Assert.Equal(["workshop", "safety", "blueprint", "verdigris", "arc"], ThemeIds.All);
        foreach (var old in new[] { "claude", "ocean", "forest", "violet", "slate" })
        {
            Assert.False(ThemeIds.IsKnown(old));
        }
    }
}
