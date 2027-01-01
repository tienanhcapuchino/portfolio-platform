using Microsoft.EntityFrameworkCore;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Content;

namespace Portfolio.Infrastructure.Cv;

/// <summary>The tables of the CV (U12): the layouts, one row per language at most, and the colour sets of the owner.</summary>
internal static class CvLayoutModelConfiguration
{
    public static ModelBuilder ApplyCvLayoutModel(this ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<CvLayoutRecord>(layout =>
        {
            layout.ToTable("cv_layouts", table =>
            {
                table.HasCheckConstraint("ck_cv_layouts_language", "language IN ('en', 'vi')");
                table.HasCheckConstraint("ck_cv_layouts_version", "version >= 1 AND published_version >= 0");
            });
            layout.HasKey(item => item.Language);
            layout.Property(item => item.Language).HasMaxLength(2);
            ContentJson.IsJsonDocument(layout.Property(item => item.Draft)!, CvLayout.Unreadable);
            layout.Property(item => item.Draft).IsRequired();
            layout.Property(item => item.Published).IsJsonDocument(CvLayout.Unreadable);
            layout.Property(item => item.PreviousPublished).IsJsonDocument(CvLayout.Unreadable);
            layout.Property(item => item.Version);
            layout.Property(item => item.PublishedVersion);
            layout.Property(item => item.PublishedAt);
        });

        modelBuilder.Entity<CvPalette>(palette =>
        {
            palette.ToTable("cv_palettes", table => table.HasCheckConstraint("ck_cv_palettes_version", "version >= 1"));
            palette.HasKey(item => item.Id);
            palette.Property(item => item.Id).ValueGeneratedNever();
            palette.Property(item => item.Name).HasMaxLength(CvPalette.MaxNameLength).IsRequired();
            palette.HasIndex(item => item.Name).IsUnique().HasDatabaseName("ix_cv_palettes_name");
            ContentJson.IsJsonDocument(palette.Property(item => item.Colors)!, new CvColors("", "", "", "", ""));
            palette.Property(item => item.Colors).IsRequired();
            palette.Property(item => item.Version);
        });
        return modelBuilder;
    }
}
