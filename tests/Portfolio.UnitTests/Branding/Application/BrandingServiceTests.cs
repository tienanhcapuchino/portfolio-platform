using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Branding;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Branding;
using Portfolio.UnitTests.Media;

namespace Portfolio.UnitTests.Branding.Application;

/// <summary>The save and the reads of the branding settings (BR21.1 to BR21.6, BR22.1 to BR22.6) over a repository in memory.</summary>
[Trait("Unit", "u11-site-branding")]
public sealed class BrandingServiceTests
{
    private readonly FakeBrandingRepository _repository = new();
    private readonly RecordingNotifier _notifier = new();
    private readonly ListLogger<BrandingService> _log = new();

    private BrandingService Service() =>
        new(_repository, new ContentRefresher(_notifier, NullLogger<ContentRefresher>.Instance), _log);

    private static BrandingSettingsRequest Request(
        string? siteName = null,
        string? copyright = null,
        string? mode = LogoDisplayModes.BesideName,
        string? publicTheme = ThemeIds.Workshop,
        string? adminTheme = ThemeIds.Workshop,
        LogoSet? shared = null,
        LogoSet? publicLogo = null,
        LogoSet? adminLogo = null,
        MediaRef? favicon = null) =>
        new(siteName, copyright, mode, publicTheme, adminTheme, shared, publicLogo, adminLogo, favicon);

    private static MediaRef Ref(Guid id) => new(id);

    private static string[] Codes(WriteResult<BrandingSettingsDto> result) =>
        (result.Errors ?? []).Select(error => $"{error.Field}:{error.Code}").ToArray();

    [Fact]
    public async Task Without_a_record_the_admin_read_has_every_default_at_version_0()
    {
        var dto = await Service().GetAdminAsync(CancellationToken.None);

        Assert.Equal(0, dto.Version);
        Assert.Null(dto.UpdatedAt);
        Assert.Null(dto.SiteName);
        Assert.Null(dto.CopyrightText);
        Assert.Equal(LogoDisplayModes.BesideName, dto.LogoDisplayMode);
        Assert.Equal(ThemeIds.Workshop, dto.PublicTheme);
        Assert.Equal(ThemeIds.Workshop, dto.AdminTheme);
        Assert.Equal(new LogoSet(null, null), dto.SharedLogo);
        Assert.Null(dto.Favicon);
    }

    [Fact]
    public async Task The_first_save_with_if_match_0_creates_version_1_and_registers_the_usages()
    {
        var logo = _repository.AddImage(300, 80);
        var favicon = _repository.AddImage(256, 256);

        var result = await Service().SaveAsync(
            0,
            Request("  My Name ", "© {year} {name}", shared: new LogoSet(Ref(logo.Id), null), favicon: Ref(favicon.Id)),
            CancellationToken.None);

        Assert.Equal(WriteStatus.Ok, result.Status);
        Assert.Equal(1, result.Value!.Version);
        Assert.Equal("My Name", result.Value.SiteName);
        Assert.Equal(logo.PublicPath, result.Value.SharedLogo.Light!.Path);
        Assert.Equal(300, result.Value.SharedLogo.Light!.Width);
        Assert.Equal(favicon.Id, result.Value.Favicon!.MediaId);
        Assert.Equal(1, _repository.Commits);
        var usage = Assert.Single(_repository.Usages);
        Assert.Equal([logo.Id], usage.Logos);
        Assert.Equal(favicon.Id, usage.Favicon);
    }

    [Fact]
    public async Task A_save_tells_the_site_with_the_branding_tag_and_nothing_else()
    {
        await Service().SaveAsync(0, Request(), CancellationToken.None);

        var request = Assert.Single(_notifier.Requests);
        Assert.Equal([RevalidationTags.Branding], request.Tags);
    }

    [Fact]
    public async Task A_failure_to_tell_the_site_does_not_fail_the_save()
    {
        _notifier.Failure = new HttpRequestException("down");

        var result = await Service().SaveAsync(0, Request("Name"), CancellationToken.None);

        Assert.Equal(WriteStatus.Ok, result.Status);
        Assert.Equal(1, _repository.Commits);
    }

    [Fact]
    public async Task A_later_save_with_the_current_version_raises_it_by_one()
    {
        await Service().SaveAsync(0, Request("One"), CancellationToken.None);

        var second = await Service().SaveAsync(1, Request("Two"), CancellationToken.None);
        var third = await Service().SaveAsync(2, Request("Three"), CancellationToken.None);

        Assert.Equal(2, second.Value!.Version);
        Assert.Equal(3, third.Value!.Version);
        Assert.Equal("Three", (await Service().GetAdminAsync(CancellationToken.None)).SiteName);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(2)]
    [InlineData(9)]
    public async Task A_save_with_another_version_is_a_conflict_that_carries_the_stored_settings(int sent)
    {
        await Service().SaveAsync(0, Request("Stored"), CancellationToken.None);
        var commits = _repository.Commits;

        var result = await Service().SaveAsync(sent, Request("Other"), CancellationToken.None);

        Assert.Equal(WriteStatus.VersionConflict, result.Status);
        var current = Assert.IsType<BrandingSettingsDto>(result.Current);
        Assert.Equal(1, current.Version);
        Assert.Equal("Stored", current.SiteName);
        Assert.Equal(commits, _repository.Commits);
        Assert.Equal("Stored", _repository.Stored!.SiteName);
    }

    [Fact]
    public async Task A_first_save_with_a_version_above_0_is_a_conflict_with_the_defaults_at_version_0()
    {
        var result = await Service().SaveAsync(1, Request("Name"), CancellationToken.None);

        Assert.Equal(WriteStatus.VersionConflict, result.Status);
        Assert.Equal(0, Assert.IsType<BrandingSettingsDto>(result.Current).Version);
        Assert.Null(_repository.Stored);
    }

    [Fact]
    public async Task The_version_is_checked_before_the_fields_so_an_old_version_with_wrong_fields_is_a_conflict()
    {
        await Service().SaveAsync(0, Request("Stored"), CancellationToken.None);

        var result = await Service().SaveAsync(5, Request(publicTheme: "nope"), CancellationToken.None);

        Assert.Equal(WriteStatus.VersionConflict, result.Status);
        Assert.Null(result.Errors);
    }

    [Fact]
    public async Task Every_wrong_field_is_reported_at_once_and_nothing_is_stored()
    {
        var missing = Guid.NewGuid();
        var small = _repository.AddImage(100, 100);

        var result = await Service().SaveAsync(
            0,
            Request(
                siteName: new string('a', 121),
                copyright: "{x}",
                mode: "wide",
                publicTheme: "red",
                adminTheme: "blue",
                publicLogo: new LogoSet(null, Ref(small.Id)),
                adminLogo: new LogoSet(Ref(missing), null),
                favicon: Ref(small.Id)),
            CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        Assert.Equal(
            [
                "publicTheme:invalid_theme",
                "adminTheme:invalid_theme",
                "logoDisplayMode:invalid_display_mode",
                "adminLogo.light:media_not_found",
                "publicLogo.dark:logo_light_required",
                "favicon:favicon_too_small",
                "siteName:too_long",
                "copyrightText:unknown_placeholder",
            ],
            Codes(result));
        Assert.Null(_repository.Stored);
        Assert.Equal(0, _repository.Commits);
        Assert.Empty(_repository.Usages);
        Assert.Empty(_notifier.Requests);
    }

    [Fact]
    public async Task An_unknown_placeholder_carries_the_pair_in_the_detail()
    {
        var result = await Service().SaveAsync(0, Request(copyright: "© {year} {nope}"), CancellationToken.None);

        var error = Assert.Single(result.Errors!);
        Assert.Equal("copyrightText", error.Field);
        Assert.Equal("unknown_placeholder", error.Code);
        Assert.Equal("{nope}", error.Detail);
    }

    [Fact]
    public async Task A_missing_body_field_is_a_field_error_with_a_name_not_a_failure()
    {
        var result = await Service().SaveAsync(0, new BrandingSettingsRequest(null, null, null, null, null, null, null, null, null), CancellationToken.None);

        Assert.Equal(
            ["publicTheme:invalid_theme", "adminTheme:invalid_theme", "logoDisplayMode:invalid_display_mode"],
            Codes(result));
    }

    [Fact]
    public async Task An_image_deleted_between_the_check_and_the_write_is_media_not_found_at_its_field()
    {
        var logo = _repository.AddImage(300, 80);
        _repository.MissingAtCommit = true;

        var result = await Service().SaveAsync(0, Request(publicLogo: new LogoSet(Ref(logo.Id), null)), CancellationToken.None);

        Assert.Equal(WriteStatus.Invalid, result.Status);
        Assert.Equal(["publicLogo.light:media_not_found"], Codes(result));
        Assert.Null(_repository.Stored);
        Assert.Empty(_notifier.Requests);
    }

    [Fact]
    public async Task The_admin_read_holds_the_path_and_size_of_each_image_for_the_thumbnail()
    {
        var logo = _repository.AddImage(300, 80);
        var dark = _repository.AddImage(310, 90);
        await Service().SaveAsync(0, Request(adminLogo: new LogoSet(Ref(logo.Id), Ref(dark.Id))), CancellationToken.None);

        var dto = await Service().GetAdminAsync(CancellationToken.None);

        Assert.Equal(new MediaRef(logo.Id, logo.PublicPath, 300, 80), dto.AdminLogo.Light);
        Assert.Equal(new MediaRef(dark.Id, dark.PublicPath, 310, 90), dto.AdminLogo.Dark);
        Assert.Equal(1, dto.Version);
        Assert.NotNull(dto.UpdatedAt);
    }

    [Fact]
    public async Task Without_a_record_the_public_read_is_the_look_before_u11_with_the_profile_name()
    {
        _repository.ProfileNameVi = "Tien Anh VN";
        _repository.ProfileNameEn = "Tien Anh EN";

        var vi = await Service().GetPublicAsync("vi", CancellationToken.None);
        var en = await Service().GetPublicAsync("en", CancellationToken.None);

        Assert.Equal("Tien Anh VN", vi.SiteName);
        Assert.Equal("Tien Anh EN", en.SiteName);
        Assert.Null(vi.CopyrightText);
        Assert.Equal(LogoDisplayModes.BesideName, vi.LogoDisplayMode);
        Assert.Null(vi.Favicon);
        Assert.Equal("workshop", vi.Public.Theme);
        Assert.Null(vi.Public.Logo);
        Assert.Equal("workshop", vi.Admin.Theme);
        Assert.Null(vi.Admin.Logo);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("fr")]
    [InlineData("VI")]
    public async Task A_lang_that_is_not_vi_or_en_is_en(string? lang)
    {
        _repository.ProfileNameVi = "VN";
        _repository.ProfileNameEn = "EN";

        var result = await Service().GetPublicAsync(lang, CancellationToken.None);

        Assert.Equal("EN", result.SiteName);
    }

    [Fact]
    public async Task Without_a_saved_name_and_without_a_profile_the_name_is_the_fallback()
    {
        Assert.Equal("Portfolio", (await Service().GetPublicAsync("en", CancellationToken.None)).SiteName);
    }

    [Fact]
    public async Task A_saved_name_wins_and_the_profile_is_not_read()
    {
        await Service().SaveAsync(0, Request("Saved"), CancellationToken.None);
        _repository.ProfileNameEn = "Profile";

        var result = await Service().GetPublicAsync("en", CancellationToken.None);

        Assert.Equal("Saved", result.SiteName);
        Assert.Equal(0, _repository.ProfileReads);
    }

    [Fact]
    public async Task The_copyright_text_is_the_raw_template_for_the_client_to_fill_in()
    {
        await Service().SaveAsync(0, Request("N", "© {year} {name}"), CancellationToken.None);

        var result = await Service().GetPublicAsync("en", CancellationToken.None);

        Assert.Equal("© {year} {name}", result.CopyrightText);
    }

    [Fact]
    public async Task A_save_that_does_not_carry_the_closing_text_keeps_it_and_an_empty_one_clears_it()
    {
        var withText = Request("Name") with { ClosingTitle = new Portfolio.Application.Content.Localized("Tiêu đề", "Title"), ClosingText = new Portfolio.Application.Content.Localized("Câu", "Line") };
        await Service().SaveAsync(0, withText, CancellationToken.None);

        await Service().SaveAsync(1, Request("Name 2"), CancellationToken.None);
        var kept = await Service().GetAdminAsync(CancellationToken.None);
        Assert.Equal("Title", kept.ClosingTitle!.En);
        Assert.Equal("Câu", kept.ClosingText!.Vi);

        await Service().SaveAsync(2, Request("Name 3") with { ClosingTitle = new Portfolio.Application.Content.Localized(null, null), ClosingText = new Portfolio.Application.Content.Localized(null, null) }, CancellationToken.None);
        var cleared = await Service().GetAdminAsync(CancellationToken.None);
        Assert.Null(cleared.ClosingTitle!.En);
        Assert.Null(cleared.ClosingText!.Vi);
    }

    [Fact]
    public async Task Each_site_takes_its_own_logo_else_the_shared_one_and_the_alt_text_follows_the_language()
    {
        var shared = _repository.AddImage(200, 50, "chung", "shared");
        var sharedDark = _repository.AddImage(200, 50, "chung toi", "shared dark");
        var own = _repository.AddImage(120, 40, "rieng", "own");
        await Service().SaveAsync(
            0,
            Request(
                mode: LogoDisplayModes.ReplacesName,
                shared: new LogoSet(Ref(shared.Id), Ref(sharedDark.Id)),
                adminLogo: new LogoSet(Ref(own.Id), null)),
            CancellationToken.None);

        var vi = await Service().GetPublicAsync("vi", CancellationToken.None);
        var en = await Service().GetPublicAsync("en", CancellationToken.None);

        Assert.Equal(LogoDisplayModes.ReplacesName, vi.LogoDisplayMode);
        Assert.Equal(new PublicImage(shared.PublicPath, 200, 50, "chung"), vi.Public.Logo!.Light);
        Assert.Equal(new PublicImage(sharedDark.PublicPath, 200, 50, "chung toi"), vi.Public.Logo.Dark);
        Assert.Equal(new PublicImage(own.PublicPath, 120, 40, "own"), en.Admin.Logo!.Light);
        Assert.Null(en.Admin.Logo.Dark);
    }

    [Fact]
    public async Task A_missing_alt_text_is_null_and_the_favicon_is_a_public_image()
    {
        var favicon = _repository.AddImage(256, 256, "  ", "");
        await Service().SaveAsync(0, Request(favicon: Ref(favicon.Id)), CancellationToken.None);

        var result = await Service().GetPublicAsync("vi", CancellationToken.None);

        Assert.Equal(new PublicImage(favicon.PublicPath, 256, 256, null), result.Favicon);
    }

    [Fact]
    public async Task An_image_deleted_since_the_save_leaves_the_site_without_that_logo()
    {
        var logo = _repository.AddImage(100, 100);
        await Service().SaveAsync(0, Request(publicLogo: new LogoSet(Ref(logo.Id), null)), CancellationToken.None);
        _repository.Library.Clear();

        var result = await Service().GetPublicAsync("en", CancellationToken.None);

        Assert.Null(result.Public.Logo);
    }

    [Fact]
    public void The_public_answer_has_only_the_fields_the_site_needs()
    {
        var names = typeof(PublicBranding).GetProperties().Select(property => property.Name).Order(StringComparer.Ordinal).ToArray();

        Assert.Equal(["Admin", "ClosingText", "ClosingTitle", "CopyrightText", "Favicon", "LogoDisplayMode", "Public", "SiteName"], names);
        Assert.Equal(["Alt", "Height", "Path", "Width"], typeof(PublicImage).GetProperties().Select(property => property.Name).Order(StringComparer.Ordinal).ToArray());
        Assert.Equal(["Logo", "Theme"], typeof(PublicSiteBranding).GetProperties().Select(property => property.Name).Order(StringComparer.Ordinal).ToArray());
        Assert.DoesNotContain(typeof(PublicBranding).GetProperties(), property => property.Name is "Version" or "UpdatedAt" or "MediaId");
        Assert.DoesNotContain(typeof(PublicImage).GetProperties(), property => property.Name is "MediaId" or "Version");
    }

    [Fact]
    public async Task The_log_holds_the_outcome_and_the_groups_and_never_the_texts()
    {
        var logo = _repository.AddImage(100, 100);
        await Service().SaveAsync(0, Request("Very Secret Name", "Secret copyright {year}", publicLogo: new LogoSet(Ref(logo.Id), null)), CancellationToken.None);
        await Service().SaveAsync(7, Request("Other Secret"), CancellationToken.None);
        await Service().SaveAsync(1, Request(publicTheme: "nope", siteName: "Bad Secret"), CancellationToken.None);

        Assert.Equal(3, _log.Entries.Count);
        Assert.Contains("Ok", _log.Entries[0].Message, StringComparison.Ordinal);
        Assert.Contains("VersionConflict", _log.Entries[1].Message, StringComparison.Ordinal);
        Assert.Contains("Invalid", _log.Entries[2].Message, StringComparison.Ordinal);
        Assert.Contains("logo", _log.Entries[0].Message, StringComparison.Ordinal);
        Assert.DoesNotContain(_log.Entries, entry => entry.Message.Contains("Secret", StringComparison.Ordinal));
    }

    [Fact]
    public async Task A_null_request_is_refused_before_anything_is_read()
    {
        await Assert.ThrowsAsync<ArgumentNullException>(() => Service().SaveAsync(0, null!, CancellationToken.None));
    }
}
