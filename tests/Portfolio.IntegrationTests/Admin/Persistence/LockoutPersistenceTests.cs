using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Admin.TwoFactor;
using Portfolio.Domain.Admin;
using Portfolio.Infrastructure.Admin;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Persistence;

/// <summary>The counter, the lockout and the security trail on a real PostgreSQL (BR20 to BR25, NFR8.14 to NFR8.20).</summary>
[Trait("Unit", "u3-lockout-limits")]
[Collection(PostgresCollection.Name)]
public sealed class LockoutPersistenceTests(PostgresFixture postgres)
{
    private static readonly TimeSpan LockDuration = TimeSpan.FromMinutes(60);

    [Fact]
    public async Task The_migration_adds_two_columns_and_a_table_and_can_be_taken_back()
    {
        var created = await ContentDb.CreateAsync(postgres);
        await using var context = created.NewContext();
        var migrations = context.Database.GetMigrations().ToList();
        var index = migrations.FindIndex(name => name.EndsWith("_AddLockoutAndSecurityEvents", StringComparison.Ordinal));
        Assert.True(index > 0);

        Assert.Equal(2, await ColumnCountAsync(created));
        Assert.Equal(1, await TableCountAsync(created));

        await context.GetService<IMigrator>().MigrateAsync(migrations[index - 1]);
        Assert.Equal(0, await ColumnCountAsync(created));
        Assert.Equal(0, await TableCountAsync(created));

        await context.Database.MigrateAsync();
        Assert.Equal(1, await TableCountAsync(created));
    }

    [Fact]
    public async Task The_new_columns_default_to_a_clean_account()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);

        Assert.Equal(0, await Counter(harness));
        Assert.Equal(1, await harness.CountAsync("admin_account", "locked_until IS NULL AND failed_attempts = 0"));
        Assert.Equal(1, await harness.CountAsync("security_events", "type = 'admin_seeded'"));
    }

    [Fact]
    public async Task The_fifth_wrong_code_locks_deletes_the_ticket_and_writes_one_event()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var ticket = await harness.BeginAsync();

        for (var wrong = 1; wrong <= 4; wrong++)
        {
            var outcome = await VerifyWrongAsync(harness, ticket.Token, enrolled.Secret);
            Assert.Equal(TwoFactorFailure.InvalidCode, outcome.Failure);
            Assert.Equal(wrong, await Counter(harness));
            Assert.Equal(1, await harness.CountAsync("pending_logins"));
        }

        var fifth = await VerifyWrongAsync(harness, ticket.Token, enrolled.Secret);

        Assert.Equal(TwoFactorFailure.AccountLocked, fifth.Failure);
        Assert.Equal(harness.Db.Clock.GetUtcNow() + LockDuration, fifth.LockedUntil);
        Assert.Equal(5, await Counter(harness));
        Assert.Equal(0, await harness.CountAsync("pending_logins"));
        Assert.Equal(1, await harness.CountAsync("security_events", "type = 'account_locked'"));
        Assert.Equal(harness.Db.Clock.GetUtcNow() + LockDuration, await harness.Identity().GetLockedUntilAsync(CancellationToken.None));
    }

    [Fact]
    public async Task A_right_code_while_locked_is_refused_and_opens_no_session()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        harness.NextCodeWindow();
        var ticket = await harness.BeginAsync();
        // The lockout is set by SQL, so the ticket is still there: this is the transaction of the step itself refusing.
        await harness.Postgres.ExecuteAsAdminAsync(
            $"UPDATE admin_account SET failed_attempts = 5, locked_until = '{harness.Db.Clock.GetUtcNow().AddHours(1):O}'",
            harness.Db.Database.Name);

        var totp = await harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None);
        var recovery = await harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Recovery, enrolled.RecoveryCodes[0], CancellationToken.None);

        Assert.Equal(TwoFactorFailure.AccountLocked, totp.Failure);
        Assert.Equal(TwoFactorFailure.AccountLocked, recovery.Failure);
        Assert.Null(totp.Session);
        Assert.Null(recovery.Session);
        Assert.Equal(1, await harness.CountAsync("admin_session"));
        Assert.Equal(10, await harness.CountAsync("recovery_codes", "used_at IS NULL"));
        Assert.Equal(1, await harness.CountAsync("pending_logins"));
        Assert.Equal(5, await Counter(harness));
    }

    [Fact]
    public async Task A_request_with_a_ticket_that_the_lockout_deleted_gets_the_lockout_and_not_session_expired()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var ticket = await harness.BeginAsync();
        await LockWithAsync(harness, enrolled, ticket.Token);

        var verify = await harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None);
        var start = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var confirm = await harness.Identity().ConfirmSetupAsync(ticket.Token, "123456", CancellationToken.None);
        var complete = await harness.Identity().CompleteSetupAsync(ticket.Token, CancellationToken.None);

        Assert.Equal(TwoFactorFailure.AccountLocked, verify.Failure);
        Assert.NotNull(start.LockedUntil);
        Assert.Equal(TwoFactorFailure.AccountLocked, confirm.Failure);
        Assert.Equal(TwoFactorFailure.AccountLocked, complete.Failure);
    }

    [Fact]
    public async Task A_right_code_sets_the_counter_back_to_zero()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        harness.NextCodeWindow();
        var ticket = await harness.BeginAsync();
        await VerifyWrongAsync(harness, ticket.Token, enrolled.Secret);
        await VerifyWrongAsync(harness, ticket.Token, enrolled.Secret);
        Assert.Equal(2, await Counter(harness));

        var opened = await harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None);

        Assert.NotNull(opened.Session);
        Assert.Equal(0, await Counter(harness));
    }

    [Fact]
    public async Task The_counter_does_not_go_down_with_time_and_a_lockout_that_ended_starts_again_from_one()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var ticket = await harness.BeginAsync();
        await VerifyWrongAsync(harness, ticket.Token, enrolled.Secret);
        await VerifyWrongAsync(harness, ticket.Token, enrolled.Secret);

        harness.Db.Clock.Advance(TimeSpan.FromHours(10));
        Assert.Equal(2, await Counter(harness));
        Assert.Null(await harness.Identity().GetLockedUntilAsync(CancellationToken.None));

        var locked = await LockAsync(harness, enrolled);
        Assert.NotNull(locked);
        harness.Db.Clock.Advance(LockDuration + TimeSpan.FromSeconds(1));
        Assert.Null(await harness.Identity().GetLockedUntilAsync(CancellationToken.None));

        var fresh = await InsertTicketAsync(harness);
        var outcome = await VerifyWrongAsync(harness, fresh, enrolled.Secret);

        Assert.Equal(TwoFactorFailure.InvalidCode, outcome.Failure);
        Assert.Equal(1, await Counter(harness));
        Assert.Equal(1, await harness.CountAsync("admin_account", "locked_until IS NULL"));
    }

    [Fact]
    public async Task Wrong_passwords_count_the_fifth_locks_and_an_unknown_email_counts_too()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);

        for (var wrong = 1; wrong <= 2; wrong++)
        {
            Assert.Null(await harness.Identity().LoginAsync(TwoFactorHarness.Email, "wrong-password-1", CancellationToken.None));
        }

        Assert.Null(await harness.Identity().LoginAsync("someone.else@example.test", "wrong-password-2", CancellationToken.None));
        Assert.Null(await harness.Identity().LoginAsync(TwoFactorHarness.Email, "wrong-password-3", CancellationToken.None));
        Assert.Equal(4, await Counter(harness));

        var locking = await Assert.ThrowsAsync<AccountLockedException>(
            () => harness.Identity().LoginAsync(TwoFactorHarness.Email, "wrong-password-4", CancellationToken.None));

        Assert.Equal(harness.Db.Clock.GetUtcNow() + LockDuration, locking.LockedUntil);
        // Locked: even the right password is a 423, before it is hashed, and nothing changes.
        await Assert.ThrowsAsync<AccountLockedException>(
            () => harness.Identity().LoginAsync(TwoFactorHarness.Email, TwoFactorHarness.FakePassword, CancellationToken.None));
        Assert.Equal(5, await Counter(harness));
        Assert.Equal(1, await harness.CountAsync("security_events", "type = 'account_locked'"));
    }

    [Fact]
    public async Task With_no_account_nothing_is_counted_and_nothing_is_locked()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var identity = NoAccountIdentity(db);

        Assert.Null(await identity.LoginAsync("owner@example.test", "wrong-password", CancellationToken.None));
        Assert.Null(await identity.GetLockedUntilAsync(CancellationToken.None));
    }

    [Fact]
    public async Task A_right_password_does_not_change_the_counter_and_a_ticket_is_refused_after_a_lockout()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        await harness.Identity().LoginAsync(TwoFactorHarness.Email, "wrong-password", CancellationToken.None);

        var login = await harness.Identity().LoginAsync(TwoFactorHarness.Email, TwoFactorHarness.FakePassword, CancellationToken.None);
        Assert.NotNull(login);
        await harness.Identity().BeginPendingAsync(login.AccountId, CancellationToken.None);
        Assert.Equal(1, await Counter(harness));

        await harness.Postgres.ExecuteAsAdminAsync(
            "UPDATE admin_account SET failed_attempts = 5, locked_until = now() + interval '1 hour'",
            harness.Db.Database.Name);
        var locked = await Assert.ThrowsAsync<AccountLockedException>(
            () => harness.Identity().BeginPendingAsync(login.AccountId, CancellationToken.None));

        Assert.True(locked.LockedUntil > harness.Db.Clock.GetUtcNow());
    }

    [Fact]
    public async Task A_wrong_code_at_the_setup_confirmation_counts_and_can_lock()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var ticket = await harness.BeginAsync();
        var started = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var secret = Base32.Decode(started.Key!.Secret)!;

        for (var wrong = 1; wrong <= 4; wrong++)
        {
            var result = await harness.Identity().ConfirmSetupAsync(ticket.Token, WrongCode(harness, secret), CancellationToken.None);
            Assert.Equal(TwoFactorFailure.InvalidCode, result.Failure);
        }

        var fifth = await harness.Identity().ConfirmSetupAsync(ticket.Token, WrongCode(harness, secret), CancellationToken.None);

        Assert.Equal(TwoFactorFailure.AccountLocked, fifth.Failure);
        Assert.NotNull(fifth.LockedUntil);
        Assert.Equal(5, await Counter(harness));
        Assert.Equal(0, await harness.CountAsync("pending_logins"));
        Assert.Equal(1, await harness.CountAsync("security_events", "type = 'account_locked'"));
    }

    [Fact]
    public async Task Setup_start_and_confirm_do_not_reset_the_counter_or_spend_the_ticket()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var ticket = await harness.BeginAsync();
        var started = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var secret = Base32.Decode(started.Key!.Secret)!;
        await harness.Identity().ConfirmSetupAsync(ticket.Token, WrongCode(harness, secret), CancellationToken.None);
        Assert.Equal(1, await Counter(harness));

        var confirmed = await harness.Identity().ConfirmSetupAsync(ticket.Token, harness.CodeFor(secret), CancellationToken.None);

        Assert.Equal(TwoFactorFailure.None, confirmed.Failure);
        Assert.Equal(1, await Counter(harness));
        Assert.Equal(1, await harness.CountAsync("pending_logins"));
    }

    [Fact]
    public async Task Two_wrong_codes_at_four_lock_once_and_write_one_event()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var ticket = await harness.BeginAsync();
        for (var wrong = 1; wrong <= 4; wrong++)
        {
            await VerifyWrongAsync(harness, ticket.Token, enrolled.Secret);
        }

        var outcomes = await Task.WhenAll(
            VerifyWrongAsync(harness, ticket.Token, enrolled.Secret),
            VerifyWrongAsync(harness, ticket.Token, enrolled.Secret));

        Assert.All(outcomes, outcome => Assert.Equal(TwoFactorFailure.AccountLocked, outcome.Failure));
        Assert.Equal(5, await Counter(harness));
        Assert.Equal(1, await harness.CountAsync("security_events", "type = 'account_locked'"));
    }

    [Fact]
    public async Task Wrong_codes_and_a_right_code_at_once_never_deadlock_and_one_of_two_things_happens()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();

        for (var round = 0; round < 8; round++)
        {
            await harness.Postgres.ExecuteAsAdminAsync(
                "UPDATE admin_account SET failed_attempts = 4, locked_until = NULL; DELETE FROM security_events WHERE type = 'account_locked'",
                harness.Db.Database.Name);
            harness.NextCodeWindow();
            var ticket = await harness.BeginAsync();
            var right = harness.CodeFor(enrolled.Secret);
            var sessionsBefore = await harness.CountAsync("admin_session");

            var results = await Task.WhenAll(
                VerifyWrongAsync(harness, ticket.Token, enrolled.Secret),
                VerifyWrongAsync(harness, ticket.Token, enrolled.Secret),
                harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, right, CancellationToken.None));

            var rightOutcome = results[2];
            var sessions = await harness.CountAsync("admin_session") - sessionsBefore;
            if (rightOutcome.Session is not null)
            {
                // The right code won the row of the account: the counter went to 0 and the later wrong codes count from 1.
                Assert.Equal(1, sessions);
                Assert.InRange(await Counter(harness), 0, 2);
            }
            else
            {
                // A lockout committed first: no session, never session_expired (BR21.6).
                Assert.Equal(TwoFactorFailure.AccountLocked, rightOutcome.Failure);
                Assert.Equal(0, sessions);
                Assert.Equal(5, await Counter(harness));
            }

            Assert.InRange(await harness.CountAsync("security_events", "type = 'account_locked'"), 0, 1);
        }
    }

    [Fact]
    public async Task A_right_password_at_once_with_the_locking_attempt_is_a_423_and_leaves_no_ticket()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        for (var round = 0; round < 6; round++)
        {
            await harness.Postgres.ExecuteAsAdminAsync(
                "UPDATE admin_account SET failed_attempts = 4, locked_until = NULL; DELETE FROM pending_logins",
                harness.Db.Database.Name);

            var wrong = Task.Run(async () =>
            {
                try
                {
                    await harness.Identity().LoginAsync(TwoFactorHarness.Email, "wrong-password", CancellationToken.None);
                    return false;
                }
                catch (AccountLockedException)
                {
                    return true;
                }
            });
            var right = Task.Run(async () =>
            {
                try
                {
                    var login = await harness.Identity().LoginAsync(TwoFactorHarness.Email, TwoFactorHarness.FakePassword, CancellationToken.None);
                    await harness.Identity().BeginPendingAsync(login!.AccountId, CancellationToken.None);
                    return false;
                }
                catch (AccountLockedException)
                {
                    return true;
                }
            });
            await Task.WhenAll(wrong, right);

            // The wrong attempt always locks (counter 4 and nothing resets it); the right login either got its
            // ticket before the lockout (and the lockout deleted it) or got 423: no ticket survives either way.
            Assert.True(await wrong.WaitAsync(TimeSpan.FromSeconds(30)));
            Assert.Equal(0, await harness.CountAsync("pending_logins"));
            Assert.Equal(5, await Counter(harness));
        }
    }

    [Fact]
    public async Task Setup_complete_while_locked_is_refused_and_creates_no_session()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var ticket = await harness.BeginAsync();
        var started = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var secret = Base32.Decode(started.Key!.Secret)!;
        await harness.Identity().ConfirmSetupAsync(ticket.Token, harness.CodeFor(secret), CancellationToken.None);
        await harness.Postgres.ExecuteAsAdminAsync(
            $"UPDATE admin_account SET failed_attempts = 5, locked_until = '{harness.Db.Clock.GetUtcNow().AddHours(1):O}'",
            harness.Db.Database.Name);

        var completed = await harness.Identity().CompleteSetupAsync(ticket.Token, CancellationToken.None);

        Assert.Equal(TwoFactorFailure.AccountLocked, completed.Failure);
        Assert.Null(completed.Session);
        Assert.Equal(0, await harness.CountAsync("admin_session"));
        Assert.Equal(0, await harness.CountAsync("totp_credentials"));
        Assert.Equal(1, await harness.CountAsync("pending_logins"));
    }

    [Fact]
    public async Task A_right_confirm_code_after_a_lockout_deleted_the_ticket_is_the_lockout()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var ticket = await harness.BeginAsync();
        var started = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var secret = Base32.Decode(started.Key!.Secret)!;
        await harness.Postgres.ExecuteAsAdminAsync(
            $"DELETE FROM pending_logins; UPDATE admin_account SET failed_attempts = 5, locked_until = '{harness.Db.Clock.GetUtcNow().AddHours(1):O}'",
            harness.Db.Database.Name);

        var confirmed = await harness.Identity().ConfirmSetupAsync(ticket.Token, harness.CodeFor(secret), CancellationToken.None);

        Assert.Equal(TwoFactorFailure.AccountLocked, confirmed.Failure);
    }

    [Fact]
    public async Task Seed_admin_opens_a_locked_account_and_writes_an_event()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        await LockAsync(harness, enrolled);

        var outcome = await TwoFactorHarness.Seeder(harness.Db).SeedAsync(TwoFactorHarness.Email, "another-fake-password", CancellationToken.None);

        Assert.Equal(SeedAdminOutcome.PasswordChanged, outcome);
        Assert.Equal(0, await Counter(harness));
        Assert.Equal(1, await harness.CountAsync("admin_account", "locked_until IS NULL"));
        Assert.Equal(2, await harness.CountAsync("security_events", "type = 'admin_seeded'"));
        Assert.Null(await harness.Identity().GetLockedUntilAsync(CancellationToken.None));
    }

    [Fact]
    public async Task Resetting_two_factor_writes_an_event_and_leaves_the_lockout_alone()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        await LockAsync(harness, enrolled);

        var outcome = await harness.Reset().ResetAsync(CancellationToken.None);

        Assert.Equal(ResetTwoFactorOutcome.Reset, outcome);
        Assert.Equal(1, await harness.CountAsync("security_events", "type = 'two_factor_reset'"));
        Assert.Equal(5, await Counter(harness));
        Assert.Equal(0, await harness.CountAsync("totp_credentials"));
    }

    [Fact]
    public async Task A_reset_with_two_factor_off_still_writes_the_event_and_ends_nothing()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);

        Assert.Equal(ResetTwoFactorOutcome.NotEnabled, await harness.Reset().ResetAsync(CancellationToken.None));
        Assert.Equal(1, await harness.CountAsync("security_events", "type = 'two_factor_reset'"));
    }

    [Fact]
    public async Task Security_events_hold_only_a_type_a_time_and_an_account_and_go_with_the_account()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var columns = await harness.Postgres.ScalarAsync<string>(
            harness.Db.Database.Name,
            "SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns WHERE table_name = 'security_events'");

        Assert.Equal("account_id,created_at,id,occurred_at,type,updated_at", columns);
        var error = await Record.ExceptionAsync(() => harness.Postgres.ExecuteAsAdminAsync(
            "INSERT INTO security_events (id, type, occurred_at, account_id, created_at, updated_at) "
            + "VALUES (gen_random_uuid(), 'account_locked', now(), gen_random_uuid(), now(), now())",
            harness.Db.Database.Name));
        Assert.Equal("23503", Assert.IsType<PostgresException>(error).SqlState);
    }

    [Fact]
    public async Task The_lock_gate_is_one_command_and_a_wrong_code_needs_a_handful()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var ticket = await harness.BeginAsync();
        var gate = new TwoFactorHarness.CommandCounter();
        var wrong = new TwoFactorHarness.CommandCounter();

        await harness.Identity(null, gate).GetLockedUntilAsync(CancellationToken.None);
        await harness.Identity(null, wrong).VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, WrongCode(harness, enrolled.Secret), CancellationToken.None);

        // Ticket, account, ticket, credential, then the count in its own transaction (a raw command, not counted here).
        Assert.Equal(1, gate.Count);
        Assert.InRange(wrong.Count, 1, 5);
    }

    [Fact]
    public void A_deadlock_is_found_directly_and_inside_the_wrapped_exceptions()
    {
        var deadlock = new PostgresException("deadlock detected", "ERROR", "ERROR", "40P01");
        var other = new PostgresException("duplicate", "ERROR", "ERROR", "23505");

        Assert.True(LoginAttemptGuard.IsDeadlock(deadlock));
        Assert.True(LoginAttemptGuard.IsDeadlock(new DbUpdateException("wrapped", deadlock)));
        Assert.True(LoginAttemptGuard.IsDeadlock(new InvalidOperationException("outer", new DbUpdateException("inner", deadlock))));
        Assert.False(LoginAttemptGuard.IsDeadlock(other));
        Assert.False(LoginAttemptGuard.IsDeadlock(new InvalidOperationException("no cause")));
    }

    private static AdminIdentityService NoAccountIdentity(ContentDb db)
    {
        var context = db.NewContext();
        var key = new byte[AdminAuthSettings.EncryptionKeyBytes];
        var settings = new AdminAuthSettings(true, null, AdminAuthSettings.MinHashIterations, true);
        var audit = new SecurityAudit(context, db.Clock, NullLogger.Instance);
        return new AdminIdentityService(
            context,
            new PasswordHasher(AdminAuthSettings.MinHashIterations),
            new SecretProtector(key),
            new RecoveryCodeHasher(key),
            new TotpGenerator(db.Clock),
            new AdminSessionStore(context, db.Clock, NullLogger<AdminSessionStore>.Instance),
            new LoginAttemptGuard(context, settings, db.Clock, audit),
            db.Clock,
            NullLogger<AdminIdentityService>.Instance);
    }

    private async Task<long> ColumnCountAsync(ContentDb db) =>
        await postgres.ScalarAsync<long>(
            db.Database.Name,
            "SELECT count(*) FROM information_schema.columns WHERE table_name = 'admin_account' AND column_name IN ('failed_attempts', 'locked_until')");

    private async Task<long> TableCountAsync(ContentDb db) =>
        await postgres.ScalarAsync<long>(
            db.Database.Name,
            "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'security_events'");

    private static async Task<int> Counter(TwoFactorHarness harness) =>
        await harness.Postgres.ScalarAsync<int>(harness.Db.Database.Name, "SELECT failed_attempts FROM admin_account");

    /// <summary>A code that is none of the codes the check accepts at this moment.</summary>
    private static string WrongCode(TwoFactorHarness harness, byte[] secret)
    {
        var step = TotpGenerator.StepOf(harness.Db.Clock.GetUtcNow());
        var accepted = Enumerable.Range(-3, 7).Select(offset => TotpGenerator.Compute(secret, step + offset)).ToHashSet(StringComparer.Ordinal);
        return Enumerable.Range(0, 1_000_000).Select(value => value.ToString("D6", System.Globalization.CultureInfo.InvariantCulture)).First(code => !accepted.Contains(code));
    }

    private static Task<SessionOutcome> VerifyWrongAsync(TwoFactorHarness harness, string ticketToken, byte[] secret) =>
        harness.Identity().VerifySecondFactorAsync(ticketToken, SecondFactorKind.Totp, WrongCode(harness, secret), CancellationToken.None);

    /// <summary>Five wrong codes in a row on a fresh ticket; returns the end of the lockout.</summary>
    private static async Task<DateTimeOffset?> LockAsync(TwoFactorHarness harness, TwoFactorHarness.Enrolled enrolled)
    {
        var ticket = await InsertTicketAsync(harness);
        SessionOutcome last = SessionOutcome.Failed(TwoFactorFailure.None);
        for (var wrong = 0; wrong < 5; wrong++)
        {
            last = await VerifyWrongAsync(harness, ticket, enrolled.Secret);
        }

        Assert.Equal(TwoFactorFailure.AccountLocked, last.Failure);
        return last.LockedUntil;
    }

    private static async Task<string> InsertTicketAsync(TwoFactorHarness harness) =>
        (await harness.BeginAsync()).Token;

    /// <summary>Wrong codes on the given ticket until the account is locked; the ticket is deleted by the lockout.</summary>
    private static async Task LockWithAsync(TwoFactorHarness harness, TwoFactorHarness.Enrolled enrolled, string ticket)
    {
        SessionOutcome last = SessionOutcome.Failed(TwoFactorFailure.None);
        for (var wrong = 0; wrong < 5; wrong++)
        {
            last = await VerifyWrongAsync(harness, ticket, enrolled.Secret);
        }

        Assert.Equal(TwoFactorFailure.AccountLocked, last.Failure);
    }
}
