using System.Data.Common;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Application.Admin.TwoFactor;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Admin;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Persistence;

/// <summary>
/// A migrated database with the one account, and services built like a request would get them: a
/// new context for every call, so that parallel calls really run in separate transactions. The
/// encryption key is made again for every run and is not a secret anywhere.
/// </summary>
public sealed class TwoFactorHarness
{
    public const string Email = "owner@example.test";
    public const string FakePassword = "fake-password-for-tests";

    private TwoFactorHarness(PostgresFixture postgres, ContentDb db, Guid accountId, byte[] key)
    {
        Postgres = postgres;
        Db = db;
        AccountId = accountId;
        Key = key;
    }

    public PostgresFixture Postgres { get; }

    public ContentDb Db { get; }

    public Guid AccountId { get; }

    public byte[] Key { get; }

    public static async Task<TwoFactorHarness> CreateAsync(PostgresFixture postgres)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var outcome = await new SeedAdminService(
            db.NewContext(),
            new PasswordHasher(AdminAuthSettings.MinHashIterations),
            db.Clock).SeedAsync(Email, FakePassword, CancellationToken.None);
        Assert.Equal(SeedAdminOutcome.Created, outcome);

        await using var context = db.NewContext();
        var accountId = await context.AdminAccounts.AsNoTracking().Select(account => account.Id).SingleAsync();
        return new TwoFactorHarness(postgres, db, accountId, RandomNumberGenerator.GetBytes(AdminAuthSettings.EncryptionKeyBytes));
    }

    public AdminIdentityService Identity(byte[]? key = null, params IInterceptor[] interceptors)
    {
        var context = Db.NewContext(interceptors);
        var used = key ?? Key;
        return new AdminIdentityService(
            context,
            new PasswordHasher(AdminAuthSettings.MinHashIterations),
            new SecretProtector(used),
            new RecoveryCodeHasher(used),
            new TotpGenerator(Db.Clock),
            new AdminSessionStore(context, Db.Clock, NullLogger<AdminSessionStore>.Instance),
            Db.Clock,
            NullLogger<AdminIdentityService>.Instance);
    }

    public ResetAdminTwoFactorService Reset() => new(Db.NewContext(), Db.Clock);

    public AdminSessionStore Sessions() =>
        new(Db.NewContext(), Db.Clock, NullLogger<AdminSessionStore>.Instance);

    public string CodeFor(byte[] secret) => TotpGenerator.Compute(secret, TotpGenerator.StepOf(Db.Clock.GetUtcNow()));

    /// <summary>Starts a login and returns the ticket token.</summary>
    public async Task<PendingTicket> BeginAsync() => await Identity().BeginPendingAsync(AccountId, CancellationToken.None);

    /// <summary>The whole setup: a new ticket, start, confirm and complete.</summary>
    public async Task<Enrolled> EnrollAsync()
    {
        var ticket = await BeginAsync();
        Assert.Equal(LoginNext.Setup, ticket.Next);

        var started = await Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var secret = Base32.Decode(started.Key!.Secret)!;
        var confirmed = await Identity().ConfirmSetupAsync(ticket.Token, CodeFor(secret), CancellationToken.None);
        Assert.Equal(TwoFactorFailure.None, confirmed.Failure);

        var completed = await Identity().CompleteSetupAsync(ticket.Token, CancellationToken.None);
        Assert.NotNull(completed.Session);
        return new Enrolled(secret, confirmed.RecoveryCodes!, completed.Session);
    }

    /// <summary>Moves the clock two steps on so that the next app code is a new one.</summary>
    public void NextCodeWindow() => Db.Clock.Advance(TimeSpan.FromSeconds(2 * TotpGenerator.StepSeconds));

    public Task<long> CountAsync(string table, string? where = null) =>
        Postgres.ScalarAsync<long>(Db.Database.Name, $"SELECT count(*) FROM {table}" + (where is null ? string.Empty : $" WHERE {where}"));

    public sealed record Enrolled(byte[] Secret, IReadOnlyList<string> RecoveryCodes, IssuedSession Session);

    /// <summary>Counts the commands a call sends to the database.</summary>
    public sealed class CommandCounter : DbCommandInterceptor
    {
        public int Count { get; private set; }

        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command,
            CommandEventData eventData,
            InterceptionResult<DbDataReader> result,
            CancellationToken cancellationToken = default)
        {
            Count++;
            return base.ReaderExecutingAsync(command, eventData, result, cancellationToken);
        }

        public override ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(
            DbCommand command,
            CommandEventData eventData,
            InterceptionResult<int> result,
            CancellationToken cancellationToken = default)
        {
            Count++;
            return base.NonQueryExecutingAsync(command, eventData, result, cancellationToken);
        }
    }

    /// <summary>Makes the insert of a session fail, to prove that the rest of the transaction is undone.</summary>
    public sealed class FailOnSessionInsert : SaveChangesInterceptor
    {
        public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
            DbContextEventData eventData,
            InterceptionResult<int> result,
            CancellationToken cancellationToken = default)
        {
            if (eventData.Context!.ChangeTracker.Entries<AdminSession>().Any(entry => entry.State == EntityState.Added))
            {
                throw new InvalidOperationException("The session insert failed on purpose.");
            }

            return base.SavingChangesAsync(eventData, result, cancellationToken);
        }
    }
}
