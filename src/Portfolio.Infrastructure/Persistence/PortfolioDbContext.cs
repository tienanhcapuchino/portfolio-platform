using Microsoft.EntityFrameworkCore;
using Portfolio.Domain.Admin;
using Portfolio.Domain.Branding;
using Portfolio.Domain.Contact;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Admin;
using Portfolio.Infrastructure.Branding;
using Portfolio.Infrastructure.Contact;
using Portfolio.Infrastructure.Content;
using Portfolio.Infrastructure.Cv;
using Portfolio.Infrastructure.Media;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>
/// The portfolio database. Units add their entities here and get the shared conventions from
/// <see cref="ModelConventions"/>.
/// </summary>
public class PortfolioDbContext : DbContext
{
    public const string MigrationsHistoryTable = "__ef_migrations_history";

    public PortfolioDbContext(DbContextOptions<PortfolioDbContext> options)
        : base(options)
    {
    }

    protected PortfolioDbContext(DbContextOptions options)
        : base(options)
    {
    }

    public DbSet<Profile> Profiles => Set<Profile>();

    public DbSet<Experience> Experiences => Set<Experience>();

    public DbSet<Skill> Skills => Set<Skill>();

    public DbSet<Project> Projects => Set<Project>();

    public DbSet<Post> Posts => Set<Post>();

    public DbSet<SitePage> SitePages => Set<SitePage>();

    public DbSet<AdminAccount> AdminAccounts => Set<AdminAccount>();

    public DbSet<AdminSession> AdminSessions => Set<AdminSession>();

    public DbSet<TotpCredential> TotpCredentials => Set<TotpCredential>();

    public DbSet<RecoveryCode> RecoveryCodes => Set<RecoveryCode>();

    public DbSet<PendingLogin> PendingLogins => Set<PendingLogin>();

    public DbSet<SecurityEvent> SecurityEvents => Set<SecurityEvent>();

    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();

    public DbSet<MediaAsset> MediaAssets => Set<MediaAsset>();

    public DbSet<MediaUsage> MediaUsages => Set<MediaUsage>();

    public DbSet<SiteSettings> SiteSettings => Set<SiteSettings>();

    public DbSet<CvLayoutRecord> CvLayouts => Set<CvLayoutRecord>();

    public DbSet<CvPalette> CvPalettes => Set<CvPalette>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyContentModel();
        modelBuilder.ApplyAdminModel();
        modelBuilder.ApplyContactModel();
        modelBuilder.ApplyMediaModel();
        modelBuilder.ApplyBrandingModel();
        modelBuilder.ApplyCvLayoutModel();
        modelBuilder.ApplyPortfolioConventions();
    }
}
