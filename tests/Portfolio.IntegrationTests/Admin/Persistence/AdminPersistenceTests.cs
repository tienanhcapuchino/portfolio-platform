using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.Sessions;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Admin;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Persistence;

[Trait("Unit", "u1-password-login")]
[Collection(PostgresCollection.Name)]
public sealed class AdminPersistenceTests(PostgresFixture postgres)
{
    private const string Email = "owner@example.test";
    private const string FakePassword = "fake-password-for-tests";

    private static readonly PasswordHasher Hasher = new(AdminAuthSettings.MinHashIterations);

    private static SeedAdminService Seeder(ContentDb db) => new(db.NewContext(), Hasher, db.Clock);

    private static AdminSessionStore Sessions(ContentDb db) =>
        new(db.NewContext(), db.Clock, NullLogger<AdminSessionStore>.Instance);

    private static async Task<AdminAccount> AccountAsync(ContentDb db)
    {
        await using var context = db.NewContext();
        return await context.AdminAccounts.AsNoTracking().SingleAsync();
    }

    [Fact]
    public async Task The_migration_adds_the_two_tables_and_can_be_taken_back()
    {
        var created = await ContentDb.CreateAsync(postgres);
        await using var context = created.NewContext();
        var migrations = context.Database.GetMigrations().ToList();
        var index = migrations.FindIndex(name => name.EndsWith("_AddAdminAuthTables", StringComparison.Ordinal));
        Assert.True(index > 0);

        Assert.Equal(2, await TableCountAsync(created));

        await context.GetService<IMigrator>().MigrateAsync(migrations[index - 1]);
        Assert.Equal(0, await TableCountAsync(created));

        await context.Database.MigrateAsync();
        Assert.Equal(2, await TableCountAsync(created));
    }

    private async Task<long> TableCountAsync(ContentDb db) =>
        await postgres.ScalarAsync<long>(
            db.Database.Name,
            "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' "
            + "AND table_name IN ('admin_account', 'admin_session')");

    [Fact]
    public async Task The_constant_key_lets_only_one_account_exist()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(AdminAccount.Create(Email, "v1.hash"));

        var refused = await db.RefusedAsync(AdminAccount.Create("other@example.test", "v1.hash"));
        Assert.Equal("23505", refused.SqlState);
        Assert.Contains("singleton_key", refused.ConstraintName, StringComparison.Ordinal);

        // A second key value is refused by the check as well.
        var error = await Record.ExceptionAsync(() => postgres.ExecuteAsAdminAsync(
            "INSERT INTO admin_account (id, email, password_hash, created_at, updated_at, singleton_key) "
            + "VALUES (gen_random_uuid(), 'x@example.test', 'h', now(), now(), 2)",
            db.Database.Name));
        Assert.Equal("23514", Assert.IsType<PostgresException>(error).SqlState);
    }

    [Fact]
    public async Task Two_seeds_at_once_with_different_emails_leave_exactly_one_account()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var results = await Task.WhenAll(
            Seeder(db).SeedAsync("first@example.test", FakePassword, CancellationToken.None),
            Seeder(db).SeedAsync("second@example.test", FakePassword, CancellationToken.None));

        Assert.Equal(
            [SeedAdminOutcome.Created, SeedAdminOutcome.OtherAccountExists],
            results.Order().ToArray());
        await using var context = db.NewContext();
        Assert.Equal(1, await context.AdminAccounts.CountAsync());
    }

    [Fact]
    public async Task Two_seeds_at_once_with_the_same_email_create_once_and_change_the_password_once()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var results = await Task.WhenAll(
            Seeder(db).SeedAsync(Email, FakePassword, CancellationToken.None),
            Seeder(db).SeedAsync(Email.ToUpperInvariant(), FakePassword + "2", CancellationToken.None));

        Assert.Equal(
            [SeedAdminOutcome.Created, SeedAdminOutcome.PasswordChanged],
            results.Order().ToArray());
        await using var context = db.NewContext();
        Assert.Equal(1, await context.AdminAccounts.CountAsync());
    }

    [Fact]
    public async Task Changing_the_password_with_the_seed_revokes_every_session_and_keeps_the_account()
    {
        var db = await ContentDb.CreateAsync(postgres);
        Assert.Equal(SeedAdminOutcome.Created, await Seeder(db).SeedAsync(Email, FakePassword, CancellationToken.None));
        var account = await AccountAsync(db);
        var first = await Sessions(db).CreateAsync(account.Id, false, CancellationToken.None);
        var second = await Sessions(db).CreateAsync(account.Id, false, CancellationToken.None);
        db.Clock.Advance(TimeSpan.FromMinutes(5));

        var outcome = await Seeder(db).SeedAsync($" {Email.ToUpperInvariant()} ", FakePassword + "-new", CancellationToken.None);

        Assert.Equal(SeedAdminOutcome.PasswordChanged, outcome);
        var changed = await AccountAsync(db);
        Assert.Equal(account.Id, changed.Id);
        Assert.Equal(account.CreatedAt, changed.CreatedAt);
        Assert.True(changed.UpdatedAt > account.UpdatedAt);
        Assert.Equal(PasswordCheck.Match, Hasher.Verify(FakePassword + "-new", changed.PasswordHash));
        Assert.Equal(PasswordCheck.Mismatch, Hasher.Verify(FakePassword, changed.PasswordHash));
        Assert.Null(await Sessions(db).ValidateAsync(first.Token, CancellationToken.None));
        Assert.Null(await Sessions(db).ValidateAsync(second.Token, CancellationToken.None));
    }

    [Fact]
    public async Task A_session_is_found_by_the_hash_of_its_token_and_the_token_itself_is_never_stored()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await Seeder(db).SeedAsync(Email, FakePassword, CancellationToken.None);
        var account = await AccountAsync(db);

        var issued = await Sessions(db).CreateAsync(account.Id, false, CancellationToken.None);

        var found = await Sessions(db).ValidateAsync(issued.Token, CancellationToken.None);
        Assert.NotNull(found);
        Assert.Equal((account.Id, Email, issued.ExpiresAt), (found.AccountId, found.Email, found.ExpiresAt));
        Assert.Null(await Sessions(db).ValidateAsync(SessionToken.Generate(), CancellationToken.None));
        Assert.Null(await Sessions(db).ValidateAsync("not a token", CancellationToken.None));
        Assert.Equal(
            1,
            await postgres.ScalarAsync<long>(db.Database.Name, $"SELECT count(*) FROM admin_session WHERE token_hash = '{SessionToken.Hash(issued.Token)}'"));
        Assert.Equal(
            0,
            await postgres.ScalarAsync<long>(db.Database.Name, $"SELECT count(*) FROM admin_session WHERE token_hash = '{issued.Token}'"));
    }

    [Fact]
    public async Task The_last_seen_time_moves_only_when_more_than_a_minute_has_passed()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await Seeder(db).SeedAsync(Email, FakePassword, CancellationToken.None);
        var issued = await Sessions(db).CreateAsync((await AccountAsync(db)).Id, false, CancellationToken.None);
        var created = db.Clock.GetUtcNow();

        db.Clock.Advance(TimeSpan.FromSeconds(30));
        Assert.NotNull(await Sessions(db).ValidateAsync(issued.Token, CancellationToken.None));
        Assert.Equal(created, await LastSeenAsync(db));

        db.Clock.Advance(TimeSpan.FromSeconds(31));
        Assert.NotNull(await Sessions(db).ValidateAsync(issued.Token, CancellationToken.None));
        Assert.Equal(db.Clock.GetUtcNow(), await LastSeenAsync(db));
    }

    private static async Task<DateTimeOffset> LastSeenAsync(ContentDb db)
    {
        await using var context = db.NewContext();
        return await context.AdminSessions.AsNoTracking().Select(session => session.LastSeenAt).SingleAsync();
    }

    [Fact]
    public async Task Idle_over_revoked_and_one_by_one_sessions_are_not_valid()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await Seeder(db).SeedAsync(Email, FakePassword, CancellationToken.None);
        var accountId = (await AccountAsync(db)).Id;
        var revoked = await Sessions(db).CreateAsync(accountId, false, CancellationToken.None);
        var loggedOut = await Sessions(db).CreateAsync(accountId, false, CancellationToken.None);
        var survivor = await Sessions(db).CreateAsync(accountId, false, CancellationToken.None);

        await Sessions(db).RevokeAsync(loggedOut.Token, CancellationToken.None);
        await Sessions(db).RevokeAsync("not a token", CancellationToken.None);
        Assert.Null(await Sessions(db).ValidateAsync(loggedOut.Token, CancellationToken.None));
        Assert.NotNull(await Sessions(db).ValidateAsync(revoked.Token, CancellationToken.None));
        Assert.NotNull(await Sessions(db).ValidateAsync(survivor.Token, CancellationToken.None));

        // Two sessions were still active; the logged out one is not counted again.
        Assert.Equal(2, await Sessions(db).RevokeAllAsync(accountId, CancellationToken.None));
        Assert.Null(await Sessions(db).ValidateAsync(revoked.Token, CancellationToken.None));
        Assert.Null(await Sessions(db).ValidateAsync(survivor.Token, CancellationToken.None));

        var idle = await Sessions(db).CreateAsync(accountId, false, CancellationToken.None);
        db.Clock.Advance(TimeSpan.FromHours(8).Subtract(TimeSpan.FromSeconds(1)));
        Assert.NotNull(await Sessions(db).ValidateAsync(idle.Token, CancellationToken.None));
        db.Clock.Advance(TimeSpan.FromHours(8));
        Assert.Null(await Sessions(db).ValidateAsync(idle.Token, CancellationToken.None));
    }

    [Fact]
    public async Task Purging_removes_at_most_100_finished_sessions_and_creating_one_removes_none()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await Seeder(db).SeedAsync(Email, FakePassword, CancellationToken.None);
        var accountId = (await AccountAsync(db)).Id;
        var old = db.Clock.GetUtcNow().AddDays(-30);
        await using (var context = db.NewContext())
        {
            for (var i = 0; i < 120; i++)
            {
                context.AdminSessions.Add(AdminSession.Start(accountId, SessionToken.Hash($"old-{i}"), old));
            }

            await context.SaveChangesAsync();
        }

        var first = await Sessions(db).CreateAsync(accountId, false, CancellationToken.None);

        // Creating only inserts (NFR8.8): the purge is a separate call after the commit.
        Assert.Equal(121, await CountAsync(db));
        await Sessions(db).PurgeExpiredAsync(CancellationToken.None);
        Assert.Equal(21, await CountAsync(db));
        var second = await Sessions(db).CreateAsync(accountId, false, CancellationToken.None);
        await Sessions(db).PurgeExpiredAsync(CancellationToken.None);
        Assert.Equal(2, await CountAsync(db));
        Assert.NotNull(await Sessions(db).ValidateAsync(first.Token, CancellationToken.None));
        Assert.NotNull(await Sessions(db).ValidateAsync(second.Token, CancellationToken.None));
    }

    private static async Task<int> CountAsync(ContentDb db)
    {
        await using var context = db.NewContext();
        return await context.AdminSessions.CountAsync();
    }
}
