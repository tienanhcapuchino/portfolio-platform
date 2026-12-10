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
        modelBuilder.Entity<TotpCredential>(ConfigureTotpCredential);
        modelBuilder.Entity<RecoveryCode>(ConfigureRecoveryCode);
        modelBuilder.Entity<PendingLogin>(ConfigurePendingLogin);
        modelBuilder.Entity<SecurityEvent>(ConfigureSecurityEvent);
        return modelBuilder;
    }

    private static void ConfigureSecurityEvent(EntityTypeBuilder<SecurityEvent> securityEvent)
    {
        securityEvent.ToTable("security_events");
        // Three values and no free text: the column cannot hold a secret (NFR1.27).
        securityEvent.Property(item => item.Type).HasMaxLength(32);
        securityEvent.HasOne<AdminAccount>().WithMany().HasForeignKey(item => item.AccountId).OnDelete(DeleteBehavior.Cascade);
        securityEvent.HasIndex(item => item.AccountId);
    }

    private static void ConfigureTotpCredential(EntityTypeBuilder<TotpCredential> credential)
    {
        credential.ToTable("totp_credentials");
        // At most one credential for the account: two completions that run together cannot both win (BR14.3).
        credential.HasIndex(item => item.AccountId).IsUnique();
        credential.HasOne<AdminAccount>().WithMany().HasForeignKey(item => item.AccountId).OnDelete(DeleteBehavior.Cascade);
        // "v1." and the base64 of nonce, a 20 byte key and tag: about 70 characters.
        credential.Property(item => item.EncryptedSecret).HasMaxLength(255);
        credential.Property(item => item.LastUsedStep);
    }

    private static void ConfigureRecoveryCode(EntityTypeBuilder<RecoveryCode> code)
    {
        code.ToTable("recovery_codes");
        code.HasOne<AdminAccount>().WithMany().HasForeignKey(item => item.AccountId).OnDelete(DeleteBehavior.Cascade);
        code.Property(item => item.CodeHash).HasMaxLength(64);
        code.HasIndex(item => item.CodeHash).IsUnique();
        code.HasIndex(item => item.AccountId);
    }

    private static void ConfigurePendingLogin(EntityTypeBuilder<PendingLogin> pending)
    {
        pending.ToTable("pending_logins");
        pending.HasOne<AdminAccount>().WithMany().HasForeignKey(item => item.AccountId).OnDelete(DeleteBehavior.Cascade);
        // One ticket per account: a new login replaces the old ticket (BR11.1).
        pending.HasIndex(item => item.AccountId).IsUnique();
        pending.Property(item => item.TokenHash).HasMaxLength(64);
        pending.HasIndex(item => item.TokenHash).IsUnique();
        pending.Property(item => item.Purpose).HasConversion<string>().HasMaxLength(16);
        pending.Property(item => item.PendingTotpSecret).HasMaxLength(255);
        // A JSON array of ten 64 character hashes: about 700 characters.
        pending.Property(item => item.PendingRecoveryCodeHashes).HasMaxLength(1024);
        pending.Property(item => item.ConfirmedStep);
        pending.HasIndex(item => item.ExpiresAt);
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
        // The counter and the end of the lockout (BR20.1, BR20.2); the guard changes them with one statement.
        account.Property(item => item.FailedAttempts).HasDefaultValue(0);
        account.Property(item => item.LockedUntil);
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
        // Added by U2 with a default so the image of the earlier release keeps working (NFR8.7).
        session.Property(item => item.UsedRecoveryCode).HasDefaultValue(false);
        // The clean up looks for rows whose end has passed.
        session.HasIndex(item => item.ExpiresAt);
    }
}
