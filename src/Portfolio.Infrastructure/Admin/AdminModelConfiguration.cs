using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Domain.Admin;

namespace Portfolio.Infrastructure.Admin;

/// <summary>
/// Tables of the admin login: the one account and its sessions. The account table holds at most one
/// row: <c>singleton_key</c> is a technical column that is always 1 and unique (BR1.1), so two seed
/// commands that run at once can never create two accounts.
/// </summary>
internal static class AdminModelConfiguration
{
    public const string SingletonKeyProperty = "SingletonKey";

    public static ModelBuilder ApplyAdminModel(this ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AdminAccount>(ConfigureAccount);
        modelBuilder.Entity<AdminSession>(ConfigureSession);
        return modelBuilder;
    }

    private static void ConfigureAccount(EntityTypeBuilder<AdminAccount> account)
    {
        account.ToTable("admin_account", table => table.HasCheckConstraint("ck_admin_account_singleton_key", "singleton_key = 1"));
        account.Property<int>(SingletonKeyProperty).HasDefaultValue(1);
        account.HasIndex(SingletonKeyProperty).IsUnique();
        account.Property(item => item.Email).HasMaxLength(AdminAccount.EmailMaxLength);
        account.HasIndex(item => item.Email).IsUnique();
        // "v1.<rounds>.<salt>.<hash>" is about 125 characters.
        account.Property(item => item.PasswordHash).HasMaxLength(255);
    }

    private static void ConfigureSession(EntityTypeBuilder<AdminSession> session)
    {
        session.ToTable("admin_session");
        session.Property(item => item.AccountId);
        // Lower case hexadecimal SHA-256: always 64 characters.
        session.Property(item => item.TokenHash).HasMaxLength(64);
        session.HasIndex(item => item.TokenHash).IsUnique();
        session.Property(item => item.CreatedAt);
        session.Property(item => item.LastSeenAt);
        session.Property(item => item.ExpiresAt);
        session.Property(item => item.RevokedAt);
        // The clean up looks for rows whose end has passed.
        session.HasIndex(item => item.ExpiresAt);
    }
}
