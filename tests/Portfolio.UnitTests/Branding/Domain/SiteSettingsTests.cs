using Portfolio.Domain.Branding;

namespace Portfolio.UnitTests.Branding.Domain;

/// <summary>The one branding record: fixed id, version 1 at the first save, plus one at each save (BR21.1), texts cleaned (BR25.3).</summary>
[Trait("Unit", "u11-site-branding")]
public sealed class SiteSettingsTests
{
    private static readonly Guid Logo = Guid.Parse("11111111-1111-4111-8111-111111111111");
    private static readonly Guid Dark = Guid.Parse("22222222-2222-4222-8222-222222222222");
    private static readonly Guid Favicon = Guid.Parse("33333333-3333-4333-8333-333333333333");

    [Fact]
    public void The_first_save_has_the_fixed_id_and_version_1()
    {
        var settings = SiteSettings.Create(BrandingDraft.Default);

        Assert.Equal(SiteSettings.SingletonId, settings.Id);
        Assert.Equal(1, settings.Version);
        Assert.Equal(ThemeIds.Workshop, settings.PublicThemeId);
        Assert.Equal(LogoDisplayModes.BesideName, settings.LogoDisplayMode);
    }

    [Fact]
    public void Each_update_raises_the_version_by_one_and_keeps_the_id()
    {
        var settings = SiteSettings.Create(BrandingDraft.Default);

        settings.Update(BrandingDraft.Default with { SiteName = "One" });
        settings.Update(BrandingDraft.Default with { SiteName = "Two" });

        Assert.Equal(3, settings.Version);
        Assert.Equal("Two", settings.SiteName);
        Assert.Equal(SiteSettings.SingletonId, settings.Id);
    }

    [Fact]
    public void An_update_replaces_every_value_so_a_value_not_sent_again_is_cleared()
    {
        var settings = SiteSettings.Create(BrandingDraft.Default with
        {
            SiteName = "Name",
            CopyrightText = "text {year}",
            SharedLogo = new LogoIds(Logo, Dark),
            FaviconMediaId = Favicon,
        });

        settings.Update(BrandingDraft.Default);

        Assert.Null(settings.SiteName);
        Assert.Null(settings.CopyrightText);
        Assert.Equal(LogoIds.None, settings.SharedLogo);
        Assert.Null(settings.FaviconMediaId);
    }

    [Fact]
    public void The_texts_are_cleaned_and_the_images_are_kept_by_set()
    {
        var settings = SiteSettings.Create(BrandingDraft.Default with
        {
            SiteName = "  Name  ",
            CopyrightText = "   ",
            PublicThemeId = ThemeIds.Blueprint,
            AdminThemeId = ThemeIds.Safety,
            LogoDisplayMode = LogoDisplayModes.ReplacesName,
            SharedLogo = new LogoIds(Logo, null),
            PublicLogo = new LogoIds(Logo, Dark),
            AdminLogo = new LogoIds(Dark, null),
            FaviconMediaId = Favicon,
        });

        Assert.Equal("Name", settings.SiteName);
        Assert.Null(settings.CopyrightText);
        Assert.Equal(ThemeIds.Blueprint, settings.PublicThemeId);
        Assert.Equal(ThemeIds.Safety, settings.AdminThemeId);
        Assert.Equal(LogoDisplayModes.ReplacesName, settings.LogoDisplayMode);
        Assert.Equal(new LogoIds(Logo, null), settings.SharedLogo);
        Assert.Equal(new LogoIds(Logo, Dark), settings.PublicLogo);
        Assert.Equal(new LogoIds(Dark, null), settings.AdminLogo);
        Assert.Equal(Favicon, settings.FaviconMediaId);
    }

    [Fact]
    public void The_draft_of_a_record_gives_back_what_was_stored()
    {
        var draft = BrandingDraft.Default with
        {
            SiteName = "Name",
            PublicThemeId = ThemeIds.Verdigris,
            PublicLogo = new LogoIds(Logo, Dark),
            FaviconMediaId = Favicon,
        };

        Assert.Equal(draft, SiteSettings.Create(draft).ToDraft());
    }

    [Theory]
    [InlineData("nope", "workshop", "besideName")]
    [InlineData("workshop", "nope", "besideName")]
    [InlineData("workshop", "workshop", "nope")]
    public void A_draft_that_was_not_validated_is_refused_by_the_record(string publicTheme, string adminTheme, string mode)
    {
        var draft = BrandingDraft.Default with { PublicThemeId = publicTheme, AdminThemeId = adminTheme, LogoDisplayMode = mode };

        Assert.Throws<ArgumentException>(() => SiteSettings.Create(draft));
        Assert.Throws<ArgumentException>(() => SiteSettings.Create(BrandingDraft.Default).Update(draft));
    }

    [Fact]
    public void A_refused_update_leaves_the_version_alone()
    {
        var settings = SiteSettings.Create(BrandingDraft.Default);

        Assert.Throws<ArgumentException>(() => settings.Update(BrandingDraft.Default with { PublicThemeId = "nope" }));

        Assert.Equal(1, settings.Version);
    }
}
