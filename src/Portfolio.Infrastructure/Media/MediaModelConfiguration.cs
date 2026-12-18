using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// The tables of the media library (BR1, BR3): <c>media</c> and <c>media_usages</c>, and the foreign key of
/// <c>projects.cover_media_id</c>. Every key from usage to image is RESTRICT, so the database itself refuses to
/// delete an image that is still used (BR3.2). The public path is not a column (BR2.1).
/// </summary>
internal static class MediaModelConfiguration
{
    public const string UploadedAtIndexName = "ix_media_uploaded_at";
    public const string OneCoverPerProjectIndexName = "ux_media_usages_project";

    public static ModelBuilder ApplyMediaModel(this ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<MediaAsset>(ConfigureAsset);
        modelBuilder.Entity<MediaUsage>(ConfigureUsage);
        // The column already existed as a plain reference; this adds the key (NFR12.1: additive).
        modelBuilder.Entity<Project>()
            .HasOne<MediaAsset>()
            .WithMany()
            .HasForeignKey(project => project.CoverMediaId)
            .OnDelete(DeleteBehavior.Restrict);
        return modelBuilder;
    }

    private static void ConfigureAsset(EntityTypeBuilder<MediaAsset> asset)
    {
        asset.ToTable("media", table =>
        {
            table.HasCheckConstraint("ck_media_content_type", "content_type = 'image/webp'");
            table.HasCheckConstraint("ck_media_size_bytes", "size_bytes >= 1");
            table.HasCheckConstraint("ck_media_dimensions", "width BETWEEN 1 AND 2000 AND height BETWEEN 1 AND 2000");
        });
        asset.Ignore(item => item.PublicPath);
        asset.Property(item => item.FileName).HasMaxLength(MediaAsset.FileNameMaxLength);
        asset.Property(item => item.StorageKey).HasMaxLength(100);
        asset.HasIndex(item => item.StorageKey).IsUnique();
        asset.Property(item => item.ContentType).HasMaxLength(20);
        asset.Property(item => item.SizeBytes);
        asset.Property(item => item.Width);
        asset.Property(item => item.Height);
        asset.Property(item => item.AltVi).HasMaxLength(MediaAsset.AltMaxLength);
        asset.Property(item => item.AltEn).HasMaxLength(MediaAsset.AltMaxLength);
        asset.Property(item => item.UploadedAt);
        asset.HasIndex(item => new { item.UploadedAt, item.Id })
            .HasDatabaseName(UploadedAtIndexName)
            .IsDescending(true, false);
    }

    private static void ConfigureUsage(EntityTypeBuilder<MediaUsage> usage)
    {
        usage.ToTable("media_usages", table =>
            {
                table.HasCheckConstraint("ck_media_usages_kind", "used_by_kind IN ('project', 'sitepage', 'profile', 'sitesettings')");
                table.HasCheckConstraint("ck_media_usages_role", "role IN ('cover', 'body', 'avatar', 'logo', 'favicon')");
            });
        usage.HasKey(item => new { item.MediaId, item.UsedByKind, item.UsedById, item.Role });
        // The default keeps a release that does not know the column writing cover rows (backward compatible, BR14.6).
        usage.Property(item => item.Role).HasMaxLength(10).HasDefaultValue(MediaUsageRoles.Cover);
        usage.Property(item => item.UsedByKind).HasMaxLength(20);
        usage.HasOne<MediaAsset>()
            .WithMany()
            .HasForeignKey(item => item.MediaId)
            .OnDelete(DeleteBehavior.Restrict);
        // A project has one cover (a row with role cover); its images inside the text are rows with role body, as many as needed.
        usage.HasIndex(item => new { item.UsedByKind, item.UsedById })
            .HasDatabaseName(OneCoverPerProjectIndexName)
            .IsUnique()
            .HasFilter("role = 'cover'");
    }
}
