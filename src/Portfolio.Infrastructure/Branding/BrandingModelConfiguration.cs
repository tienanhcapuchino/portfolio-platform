using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Domain.Branding;
using Portfolio.Domain.Media;

namespace Portfolio.Infrastructure.Branding;

/// <summary>
/// The table of the branding settings (BR21.1, ADR-U11-003): <c>site_settings</c> with at most one row. The key is fixed and a check
/// constraint refuses any other, so a second row cannot exist. Every image is a key to <c>media</c> with RESTRICT, so the database
/// itself refuses to delete an image that a setting still uses (BR22.5). Theme and display mode are closed lists in a check constraint.
/// </summary>
internal static class BrandingModelConfiguration
{
    public static ModelBuilder ApplyBrandingModel(this ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<SiteSettings>(ConfigureSettings);
        return modelBuilder;
    }

    private static void ConfigureSettings(EntityTypeBuilder<SiteSettings> settings)
    {
        settings.ToTable("site_settings", table =>
        {
            table.HasCheckConstraint("ck_site_settings_admin_logo_light", "admin_logo_dark_media_id IS NULL OR admin_logo_media_id IS NOT NULL");
            table.HasCheckConstraint("ck_site_settings_admin_theme", "admin_theme_id IN ('workshop', 'safety', 'blueprint', 'verdigris', 'arc')");
            table.HasCheckConstraint("ck_site_settings_logo_display_mode", "logo_display_mode IN ('besideName', 'replacesName')");
            table.HasCheckConstraint("ck_site_settings_public_logo_light", "public_logo_dark_media_id IS NULL OR public_logo_media_id IS NOT NULL");
            table.HasCheckConstraint("ck_site_settings_public_theme", "public_theme_id IN ('workshop', 'safety', 'blueprint', 'verdigris', 'arc')");
            table.HasCheckConstraint("ck_site_settings_shared_logo_light", "shared_logo_dark_media_id IS NULL OR shared_logo_media_id IS NOT NULL");
            table.HasCheckConstraint("ck_site_settings_single_row", "id = '00000000-0000-0000-0000-000000000011'");
            table.HasCheckConstraint("ck_site_settings_version", "version >= 1");
        });

        // The three logo sets are computed views of the seven id columns, not columns.
        settings.Ignore(item => item.SharedLogo);
        settings.Ignore(item => item.PublicLogo);
        settings.Ignore(item => item.AdminLogo);

        settings.Property(item => item.Version).HasDefaultValue(1);
        settings.Property(item => item.SiteName).HasMaxLength(BrandingLimits.SiteNameMaxLength);
        settings.Property(item => item.CopyrightText).HasMaxLength(BrandingLimits.CopyrightTextMaxLength);
        settings.Property(item => item.ClosingTitleVi).HasColumnName("closing_title_vi").HasMaxLength(BrandingLimits.ClosingTitleMaxLength);
        settings.Property(item => item.ClosingTitleEn).HasColumnName("closing_title_en").HasMaxLength(BrandingLimits.ClosingTitleMaxLength);
        settings.Property(item => item.ClosingTextVi).HasColumnName("closing_text_vi").HasMaxLength(BrandingLimits.ClosingTextMaxLength);
        settings.Property(item => item.ClosingTextEn).HasColumnName("closing_text_en").HasMaxLength(BrandingLimits.ClosingTextMaxLength);
        settings.Property(item => item.LogoDisplayMode).HasMaxLength(16).HasDefaultValue(LogoDisplayModes.BesideName);
        settings.Property(item => item.PublicThemeId).HasMaxLength(16).HasDefaultValue(ThemeIds.Workshop);
        settings.Property(item => item.AdminThemeId).HasMaxLength(16).HasDefaultValue(ThemeIds.Workshop);

        MediaKey(settings, item => item.SharedLogoMediaId);
        MediaKey(settings, item => item.SharedLogoDarkMediaId);
        MediaKey(settings, item => item.PublicLogoMediaId);
        MediaKey(settings, item => item.PublicLogoDarkMediaId);
        MediaKey(settings, item => item.AdminLogoMediaId);
        MediaKey(settings, item => item.AdminLogoDarkMediaId);
        MediaKey(settings, item => item.FaviconMediaId);
    }

    /// <summary>An optional key to an image of the library; RESTRICT, so the image cannot be deleted while a setting uses it.</summary>
    private static void MediaKey(EntityTypeBuilder<SiteSettings> settings, Expression<Func<SiteSettings, object?>> property) =>
        settings.HasOne<MediaAsset>()
            .WithMany()
            .HasForeignKey(property)
            .OnDelete(DeleteBehavior.Restrict);
}
