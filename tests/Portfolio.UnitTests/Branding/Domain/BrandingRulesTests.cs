using Portfolio.Domain.Branding;

namespace Portfolio.UnitTests.Branding.Domain;

/// <summary>The rules of the branding settings as plain functions (BR21.4, BR22.1 to BR22.4, BR23.1, BR24.1, BR25.3, BR25.4).</summary>
[Trait("Unit", "u11-site-branding")]
public sealed class BrandingRulesTests
{
    private static readonly Guid Shared = Guid.Parse("11111111-1111-4111-8111-111111111111");
    private static readonly Guid SharedDark = Guid.Parse("22222222-2222-4222-8222-222222222222");
    private static readonly Guid Own = Guid.Parse("33333333-3333-4333-8333-333333333333");
    private static readonly Guid OwnDark = Guid.Parse("44444444-4444-4444-8444-444444444444");
    private static readonly Guid Favicon = Guid.Parse("55555555-5555-4555-8555-555555555555");

    private static readonly IReadOnlyDictionary<Guid, ImageSize> NoImages = new Dictionary<Guid, ImageSize>();

    private static Dictionary<Guid, ImageSize> Images(params Guid[] ids) => ids.ToDictionary(id => id, _ => new ImageSize(400, 400));

    private static string[] Codes(IEnumerable<BrandingIssue> issues) => issues.Select(issue => $"{issue.Field}:{issue.Code}").ToArray();

    private static string[] ExpectedCodes(bool valid, string expected) => valid ? [] : [expected];

    [Fact]
    public void The_default_draft_is_valid_and_is_the_look_before_u11()
    {
        var draft = BrandingDraft.Default;

        Assert.Empty(BrandingRules.Validate(draft, NoImages));
        Assert.Equal(ThemeIds.Workshop, draft.PublicThemeId);
        Assert.Equal(ThemeIds.Workshop, draft.AdminThemeId);
        Assert.Equal(LogoDisplayModes.BesideName, draft.LogoDisplayMode);
        Assert.Null(draft.SiteName);
        Assert.Null(draft.CopyrightText);
        Assert.Null(draft.FaviconMediaId);
        Assert.Empty(draft.MediaIds);
    }

    [Theory]
    [InlineData("workshop")]
    [InlineData("safety")]
    [InlineData("blueprint")]
    [InlineData("verdigris")]
    [InlineData("arc")]
    public void Each_of_the_five_themes_is_accepted_for_both_sites(string theme)
    {
        var draft = BrandingDraft.Default with { PublicThemeId = theme, AdminThemeId = theme };

        Assert.Empty(BrandingRules.Validate(draft, NoImages));
    }

    [Theory]
    [InlineData("Claude")]
    [InlineData("blue")]
    [InlineData("")]
    [InlineData(" ocean")]
    [InlineData(null)]
    public void A_theme_that_is_not_one_of_the_five_is_refused_and_each_site_is_named(string? theme)
    {
        var draft = BrandingDraft.Default with { PublicThemeId = theme, AdminThemeId = theme };

        var codes = Codes(BrandingRules.Validate(draft, NoImages));

        Assert.Equal(["publicTheme:invalid_theme", "adminTheme:invalid_theme"], codes);
    }

    [Theory]
    [InlineData("besideName", true)]
    [InlineData("replacesName", true)]
    [InlineData("BesideName", false)]
    [InlineData("hidden", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void Only_the_two_display_modes_are_accepted(string? mode, bool valid)
    {
        var issues = BrandingRules.Validate(BrandingDraft.Default with { LogoDisplayMode = mode }, NoImages);

        Assert.Equal(ExpectedCodes(valid, "logoDisplayMode:invalid_display_mode"), Codes(issues));
    }

    [Theory]
    [InlineData(120, true)]
    [InlineData(121, false)]
    [InlineData(1, true)]
    public void The_site_name_is_at_most_120_characters(int length, bool valid)
    {
        var issues = BrandingRules.Validate(BrandingDraft.Default with { SiteName = new string('a', length) }, NoImages);

        Assert.Equal(ExpectedCodes(valid, "siteName:too_long"), Codes(issues));
    }

    [Theory]
    [InlineData(500, true)]
    [InlineData(501, false)]
    public void The_copyright_text_is_at_most_500_characters(int length, bool valid)
    {
        var issues = BrandingRules.Validate(BrandingDraft.Default with { CopyrightText = new string('b', length) }, NoImages);

        Assert.Equal(ExpectedCodes(valid, "copyrightText:too_long"), Codes(issues));
    }

    [Fact]
    public void A_length_counts_code_points_not_utf16_units()
    {
        var emoji = "\U0001F600";
        var fits = string.Concat(Enumerable.Repeat(emoji, 120));
        var over = string.Concat(Enumerable.Repeat(emoji, 121));

        Assert.Equal(240, fits.Length);
        Assert.Equal(120, BrandingRules.LengthOf(fits));
        Assert.Empty(BrandingRules.Validate(BrandingDraft.Default with { SiteName = fits }, NoImages));
        Assert.Equal(["siteName:too_long"], Codes(BrandingRules.Validate(BrandingDraft.Default with { SiteName = over }, NoImages)));
    }

    [Fact]
    public void Spaces_at_both_ends_are_cleaned_before_the_length_is_checked()
    {
        var padded = "  " + new string('a', 120) + "\t ";

        Assert.Empty(BrandingRules.Validate(BrandingDraft.Default with { SiteName = padded }, NoImages));
        Assert.Equal(new string('a', 120), BrandingRules.Normalize(BrandingDraft.Default with { SiteName = padded }).SiteName);
    }

    [Theory]
    [InlineData("   ")]
    [InlineData("")]
    [InlineData("\n")]
    [InlineData(null)]
    public void A_text_with_nothing_but_spaces_is_nothing(string? text)
    {
        var draft = BrandingRules.Normalize(BrandingDraft.Default with { SiteName = text, CopyrightText = text });

        Assert.Null(draft.SiteName);
        Assert.Null(draft.CopyrightText);
        Assert.Null(BrandingRules.Clean(text));
    }

    [Theory]
    [InlineData("two\nlines")]
    [InlineData("two\r\nlines")]
    [InlineData("a\tb")]
    [InlineData("a\u0000b")]
    [InlineData("a\u007fb")]
    [InlineData("a\u0085b")]
    public void A_control_character_inside_the_text_is_refused_in_both_texts(string text)
    {
        var issues = BrandingRules.Validate(BrandingDraft.Default with { SiteName = text, CopyrightText = text }, NoImages);

        Assert.Equal(["siteName:invalid_characters", "copyrightText:invalid_characters"], Codes(issues));
    }

    [Fact]
    public void A_line_break_at_the_end_is_cleaned_with_the_spaces_and_is_not_an_error()
    {
        Assert.Empty(BrandingRules.Validate(BrandingDraft.Default with { SiteName = "Name\n", CopyrightText = "\r\nText" }, NoImages));
    }

    [Fact]
    public void Markup_is_plain_text_and_is_not_an_error()
    {
        var draft = BrandingDraft.Default with { SiteName = "<script>alert(1)</script>", CopyrightText = "<img src=x onerror=alert(1)> {name}" };

        Assert.Empty(BrandingRules.Validate(draft, NoImages));
    }

    [Fact]
    public void An_unknown_placeholder_in_the_copyright_text_is_refused_with_the_pair_in_the_detail()
    {
        var issues = BrandingRules.Validate(BrandingDraft.Default with { CopyrightText = "© {year} {nope} {other}" }, NoImages);

        var issue = Assert.Single(issues);
        Assert.Equal("copyrightText", issue.Field);
        Assert.Equal(BrandingIssueCodes.UnknownPlaceholder, issue.Code);
        Assert.Equal("{nope}", issue.Detail);
    }

    [Fact]
    public void The_site_name_may_hold_braces_because_only_the_copyright_text_has_placeholders()
    {
        Assert.Empty(BrandingRules.Validate(BrandingDraft.Default with { SiteName = "{foo} {year}" }, NoImages));
    }

    [Fact]
    public void Every_problem_of_a_draft_is_returned_at_once()
    {
        var draft = BrandingDraft.Default with
        {
            PublicThemeId = "x",
            AdminThemeId = "y",
            LogoDisplayMode = "z",
            SiteName = new string('a', 121),
            CopyrightText = "{bad}\n" + new string('b', 500),
            PublicLogo = new LogoIds(null, Own),
            FaviconMediaId = Favicon,
        };

        var codes = Codes(BrandingRules.Validate(draft, NoImages));

        Assert.Equal(
            [
                "publicTheme:invalid_theme",
                "adminTheme:invalid_theme",
                "logoDisplayMode:invalid_display_mode",
                "publicLogo.dark:media_not_found",
                "publicLogo.dark:logo_light_required",
                "favicon:media_not_found",
                "siteName:too_long",
                "copyrightText:too_long",
                "copyrightText:unknown_placeholder",
                "copyrightText:invalid_characters",
            ],
            codes);
    }

    [Fact]
    public void A_dark_logo_without_a_light_one_is_refused_for_each_of_the_three_sets()
    {
        var draft = BrandingDraft.Default with
        {
            SharedLogo = new LogoIds(null, SharedDark),
            PublicLogo = new LogoIds(null, OwnDark),
            AdminLogo = new LogoIds(null, Own),
        };

        var codes = Codes(BrandingRules.Validate(draft, Images(SharedDark, OwnDark, Own)));

        Assert.Equal(["sharedLogo.dark:logo_light_required", "publicLogo.dark:logo_light_required", "adminLogo.dark:logo_light_required"], codes);
    }

    [Fact]
    public void A_light_logo_alone_and_a_light_and_dark_pair_are_accepted()
    {
        var draft = BrandingDraft.Default with { SharedLogo = new LogoIds(Shared, null), PublicLogo = new LogoIds(Own, OwnDark) };

        Assert.Empty(BrandingRules.Validate(draft, Images(Shared, Own, OwnDark)));
    }

    [Fact]
    public void An_image_that_is_not_in_the_library_is_media_not_found_at_the_field_of_each_use()
    {
        var draft = BrandingDraft.Default with
        {
            SharedLogo = new LogoIds(Shared, SharedDark),
            AdminLogo = new LogoIds(Own, null),
        };

        var codes = Codes(BrandingRules.Validate(draft, Images(SharedDark)));

        Assert.Equal(["sharedLogo.light:media_not_found", "adminLogo.light:media_not_found"], codes);
    }

    [Theory]
    [InlineData(256, 256, null)]
    [InlineData(2000, 2000, null)]
    [InlineData(255, 255, "favicon_too_small")]
    [InlineData(16, 16, "favicon_too_small")]
    [InlineData(512, 256, "favicon_not_square")]
    [InlineData(256, 512, "favicon_not_square")]
    [InlineData(100, 200, "favicon_not_square")]
    public void A_favicon_is_square_and_at_least_256_pixels(int width, int height, string? code)
    {
        var draft = BrandingDraft.Default with { FaviconMediaId = Favicon };
        var images = new Dictionary<Guid, ImageSize> { [Favicon] = new ImageSize(width, height) };

        var issues = BrandingRules.Validate(draft, images);

        Assert.Equal(code, BrandingRules.FaviconIssueOf(new ImageSize(width, height)));
        Assert.Equal(ExpectedCodes(code is null, $"favicon:{code}"), Codes(issues));
    }

    [Fact]
    public void A_logo_image_is_not_checked_for_its_shape()
    {
        var draft = BrandingDraft.Default with { SharedLogo = new LogoIds(Shared, null) };
        var images = new Dictionary<Guid, ImageSize> { [Shared] = new ImageSize(800, 40) };

        Assert.Empty(BrandingRules.Validate(draft, images));
    }

    [Fact]
    public void The_own_logo_of_a_site_wins_over_the_shared_one()
    {
        var chosen = BrandingRules.ChooseLogo(new LogoIds(Own, OwnDark), new LogoIds(Shared, SharedDark));

        Assert.Equal(new LogoSelection(Own, OwnDark), chosen);
    }

    [Fact]
    public void A_site_without_its_own_logo_uses_the_shared_one_and_without_either_there_is_no_logo()
    {
        Assert.Equal(new LogoSelection(Shared, SharedDark), BrandingRules.ChooseLogo(LogoIds.None, new LogoIds(Shared, SharedDark)));
        Assert.Equal(new LogoSelection(Shared, null), BrandingRules.ChooseLogo(null, new LogoIds(Shared, null)));
        Assert.Null(BrandingRules.ChooseLogo(LogoIds.None, LogoIds.None));
        Assert.Null(BrandingRules.ChooseLogo(null, null));
    }

    [Fact]
    public void An_own_set_without_a_light_image_is_not_a_logo_and_the_shared_one_shows()
    {
        var chosen = BrandingRules.ChooseLogo(new LogoIds(null, OwnDark), new LogoIds(Shared, null));

        Assert.Equal(new LogoSelection(Shared, null), chosen);
    }

    [Fact]
    public void The_dark_theme_uses_the_dark_image_of_the_chosen_logo_else_its_light_image()
    {
        Assert.Equal(OwnDark, new LogoSelection(Own, OwnDark).DarkOrLight);
        Assert.Equal(Own, new LogoSelection(Own, null).DarkOrLight);
        Assert.Equal(Own, BrandingRules.ChooseLogo(new LogoIds(Own, null), new LogoIds(Shared, SharedDark))!.DarkOrLight);
    }

    [Theory]
    [InlineData("  Tien Anh ", "Profile Name", "Tien Anh")]
    [InlineData("", "  Profile Name ", "Profile Name")]
    [InlineData(null, "Profile Name", "Profile Name")]
    [InlineData("   ", null, "Portfolio")]
    [InlineData(null, "  ", "Portfolio")]
    [InlineData(null, null, "Portfolio")]
    public void The_site_name_is_the_saved_name_then_the_profile_name_then_the_fallback(string? saved, string? profile, string expected)
    {
        Assert.Equal(expected, BrandingRules.ResolveSiteName(saved, profile));
    }

    [Fact]
    public void The_groups_that_changed_are_named_after_the_screen_and_a_clean_text_is_not_a_change()
    {
        var before = BrandingDraft.Default with { SiteName = "Name" };

        Assert.Empty(BrandingRules.ChangedGroups(before, before with { SiteName = "  Name  ", CopyrightText = "  " }));
        Assert.Equal(["logo"], BrandingRules.ChangedGroups(before, before with { LogoDisplayMode = LogoDisplayModes.ReplacesName }));
        Assert.Equal(["logo"], BrandingRules.ChangedGroups(before, before with { AdminLogo = new LogoIds(Own, null) }));
        Assert.Equal(["favicon"], BrandingRules.ChangedGroups(before, before with { FaviconMediaId = Favicon }));
        Assert.Equal(["theme"], BrandingRules.ChangedGroups(before, before with { AdminThemeId = ThemeIds.Safety }));
        Assert.Equal(["text"], BrandingRules.ChangedGroups(before, before with { CopyrightText = "text" }));
        Assert.Equal(
            ["logo", "favicon", "theme", "text"],
            BrandingRules.ChangedGroups(
                before,
                before with
                {
                    SharedLogo = new LogoIds(Shared, null),
                    FaviconMediaId = Favicon,
                    PublicThemeId = ThemeIds.Arc,
                    SiteName = "Other",
                }));
    }

    [Fact]
    public void The_media_ids_of_a_draft_list_each_image_once_and_the_logos_apart_from_the_favicon()
    {
        var draft = BrandingDraft.Default with
        {
            SharedLogo = new LogoIds(Shared, SharedDark),
            PublicLogo = new LogoIds(Shared, null),
            AdminLogo = new LogoIds(Own, OwnDark),
            FaviconMediaId = Own,
        };

        Assert.Equal([Shared, SharedDark, Own, OwnDark], draft.MediaIds);
        Assert.Equal([Shared, SharedDark, Own, OwnDark], draft.LogoMediaIds);
        Assert.Equal([Shared], (BrandingDraft.Default with { SharedLogo = new LogoIds(Shared, null), FaviconMediaId = Favicon }).LogoMediaIds);
    }

    [Fact]
    public void The_lists_of_known_values_are_closed()
    {
        Assert.Equal(["workshop", "safety", "blueprint", "verdigris", "arc"], ThemeIds.All);
        Assert.Equal(["besideName", "replacesName"], LogoDisplayModes.All);
        Assert.Equal(120, BrandingLimits.SiteNameMaxLength);
        Assert.Equal(500, BrandingLimits.CopyrightTextMaxLength);
        Assert.Equal(256, BrandingLimits.FaviconMinEdge);
        Assert.Equal(BrandingIssueCodes.All.Count, BrandingIssueCodes.All.Distinct().Count());
    }
}
