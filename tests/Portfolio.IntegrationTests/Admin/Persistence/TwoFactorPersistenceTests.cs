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

[Trait("Unit", "u2-two-factor")]
[Collection(PostgresCollection.Name)]
public sealed class TwoFactorPersistenceTests(PostgresFixture postgres)
{
    private const string Tables = "'totp_credentials', 'recovery_codes', 'pending_logins'";

    [Fact]
    public async Task The_migration_adds_three_tables_and_a_column_and_can_be_taken_back()
    {
        var created = await ContentDb.CreateAsync(postgres);
        await using var context = created.NewContext();
        var migrations = context.Database.GetMigrations().ToList();
        var index = migrations.FindIndex(name => name.EndsWith("_AddTwoFactor", StringComparison.Ordinal));
        Assert.True(index > 0);

        Assert.Equal(3, await TableCountAsync(created));
        Assert.Equal(1, await ColumnCountAsync(created));

        await context.GetService<IMigrator>().MigrateAsync(migrations[index - 1]);
        Assert.Equal(0, await TableCountAsync(created));
        Assert.Equal(0, await ColumnCountAsync(created));

        await context.Database.MigrateAsync();
        Assert.Equal(3, await TableCountAsync(created));
    }

    private async Task<long> TableCountAsync(ContentDb db) =>
        await postgres.ScalarAsync<long>(
            db.Database.Name,
            $"SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ({Tables})");

    private async Task<long> ColumnCountAsync(ContentDb db) =>
        await postgres.ScalarAsync<long>(
            db.Database.Name,
            "SELECT count(*) FROM information_schema.columns WHERE table_name = 'admin_session' AND column_name = 'used_recovery_code'");

    [Fact]
    public async Task A_login_without_two_factor_gets_a_setup_ticket_and_the_whole_setup_opens_a_session()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);

        var enrolled = await harness.EnrollAsync();

        Assert.Equal(10, enrolled.RecoveryCodes.Count);
        Assert.Equal(1, await harness.CountAsync("totp_credentials"));
        Assert.Equal(10, await harness.CountAsync("recovery_codes", "used_at IS NULL"));
        Assert.Equal(0, await harness.CountAsync("pending_logins"));
        var info = await harness.Sessions().ValidateAsync(enrolled.Session.Token, CancellationToken.None);
        Assert.NotNull(info);
        Assert.False(info.UsedRecoveryCode);
        Assert.Equal(new SecurityStatus(true, 10), await harness.Identity().GetSecurityStatusAsync(harness.AccountId, CancellationToken.None));
        // The stored values are encrypted and hashed: neither the key nor a code appears in the database.
        Assert.StartsWith("v1.", await harness.Postgres.ScalarAsync<string>(harness.Db.Database.Name, "SELECT encrypted_secret FROM totp_credentials"), StringComparison.Ordinal);
        Assert.Equal(0, await harness.CountAsync("recovery_codes", $"code_hash = '{enrolled.RecoveryCodes[0].Replace("-", string.Empty, StringComparison.Ordinal)}'"));
    }

    [Fact]
    public async Task The_ticket_is_replaced_by_the_next_login_and_the_old_token_stops_working()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var first = await harness.BeginAsync();
        var second = await harness.BeginAsync();

        Assert.Equal(1, await harness.CountAsync("pending_logins"));
        Assert.Null((await harness.Identity().StartSetupAsync(first.Token, CancellationToken.None)).Key);
        Assert.NotNull((await harness.Identity().StartSetupAsync(second.Token, CancellationToken.None)).Key);
    }

    [Fact]
    public async Task Two_logins_at_once_end_with_one_ticket_and_no_error()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);

        var tickets = await Task.WhenAll(
            Enumerable.Range(0, 4).Select(_ => harness.Identity().BeginPendingAsync(harness.AccountId, CancellationToken.None)));

        Assert.Equal(4, tickets.Select(ticket => ticket.Token).Distinct().Count());
        Assert.Equal(1, await harness.CountAsync("pending_logins"));
    }

    [Fact]
    public async Task A_correct_app_code_opens_a_session_once_and_the_same_code_is_refused_afterwards()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        harness.NextCodeWindow();
        var code = harness.CodeFor(enrolled.Secret);

        var ticket = await harness.BeginAsync();
        Assert.Equal(LoginNext.Verify, ticket.Next);
        var opened = await harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, code, CancellationToken.None);

        Assert.NotNull(opened.Session);
        Assert.Equal(0, await harness.CountAsync("pending_logins"));

        var again = await harness.BeginAsync();
        var replay = await harness.Identity().VerifySecondFactorAsync(again.Token, SecondFactorKind.Totp, code, CancellationToken.None);
        Assert.Equal(TwoFactorFailure.InvalidCode, replay.Failure);
        Assert.Equal(1, await harness.CountAsync("pending_logins"));
    }

    [Fact]
    public async Task The_code_that_confirmed_the_setup_cannot_be_used_to_log_in_right_after()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var ticket = await harness.BeginAsync();

        var outcome = await harness.Identity().VerifySecondFactorAsync(
            ticket.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None);

        Assert.Equal(TwoFactorFailure.InvalidCode, outcome.Failure);
    }

    [Fact]
    public async Task Two_verifications_at_once_with_the_same_ticket_and_code_open_exactly_one_session()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        harness.NextCodeWindow();
        var ticket = await harness.BeginAsync();
        var code = harness.CodeFor(enrolled.Secret);
        var sessionsBefore = await harness.CountAsync("admin_session");

        var outcomes = await Task.WhenAll(
            Enumerable.Range(0, 4).Select(_ => harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, code, CancellationToken.None)));

        Assert.Single(outcomes, outcome => outcome.Session is not null);
        Assert.All(
            outcomes.Where(outcome => outcome.Session is null),
            outcome => Assert.Equal(TwoFactorFailure.SessionExpired, outcome.Failure));
        Assert.Equal(sessionsBefore + 1, await harness.CountAsync("admin_session"));
    }

    [Fact]
    public async Task A_recovery_code_works_once_marks_the_session_and_leaves_nine()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var recovery = enrolled.RecoveryCodes[3];

        var ticket = await harness.BeginAsync();
        var opened = await harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Recovery, recovery.ToLowerInvariant(), CancellationToken.None);

        Assert.NotNull(opened.Session);
        var info = await harness.Sessions().ValidateAsync(opened.Session.Token, CancellationToken.None);
        Assert.True(info!.UsedRecoveryCode);
        Assert.Equal(9, (await harness.Identity().GetSecurityStatusAsync(harness.AccountId, CancellationToken.None)).RecoveryCodesRemaining);

        var next = await harness.BeginAsync();
        var reused = await harness.Identity().VerifySecondFactorAsync(next.Token, SecondFactorKind.Recovery, recovery, CancellationToken.None);
        Assert.Equal(TwoFactorFailure.InvalidCode, reused.Failure);
        var unknown = await harness.Identity().VerifySecondFactorAsync(next.Token, SecondFactorKind.Recovery, "ABCDE-FGHJK", CancellationToken.None);
        Assert.Equal(TwoFactorFailure.InvalidCode, unknown.Failure);
        // A refused code keeps the ticket (BR11.3).
        Assert.Equal(1, await harness.CountAsync("pending_logins"));
    }

    [Fact]
    public async Task Two_verifications_at_once_with_the_same_recovery_code_open_exactly_one_session()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var ticket = await harness.BeginAsync();

        var outcomes = await Task.WhenAll(
            Enumerable.Range(0, 4).Select(_ => harness.Identity().VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Recovery, enrolled.RecoveryCodes[0], CancellationToken.None)));

        Assert.Single(outcomes, outcome => outcome.Session is not null);
        Assert.Equal(1, await harness.CountAsync("recovery_codes", "used_at IS NOT NULL"));
    }

    [Fact]
    public async Task Two_completions_at_once_create_one_credential_ten_codes_and_one_session()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var ticket = await harness.BeginAsync();
        var started = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var secret = Base32.Decode(started.Key!.Secret)!;
        await harness.Identity().ConfirmSetupAsync(ticket.Token, harness.CodeFor(secret), CancellationToken.None);

        var outcomes = await Task.WhenAll(
            Enumerable.Range(0, 4).Select(_ => harness.Identity().CompleteSetupAsync(ticket.Token, CancellationToken.None)));

        Assert.Single(outcomes, outcome => outcome.Session is not null);
        Assert.All(
            outcomes.Where(outcome => outcome.Session is null),
            outcome => Assert.Equal(TwoFactorFailure.SessionExpired, outcome.Failure));
        Assert.Equal(1, await harness.CountAsync("totp_credentials"));
        Assert.Equal(10, await harness.CountAsync("recovery_codes"));
        Assert.Equal(1, await harness.CountAsync("admin_session"));
    }

    [Fact]
    public async Task Two_confirmations_at_once_give_the_codes_to_one_and_refuse_the_other()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var ticket = await harness.BeginAsync();
        var started = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        var code = harness.CodeFor(Base32.Decode(started.Key!.Secret)!);

        var outcomes = await Task.WhenAll(
            Enumerable.Range(0, 4).Select(_ => harness.Identity().ConfirmSetupAsync(ticket.Token, code, CancellationToken.None)));

        Assert.Single(outcomes, outcome => outcome.RecoveryCodes is not null);
        Assert.All(
            outcomes.Where(outcome => outcome.RecoveryCodes is null),
            outcome => Assert.Equal(TwoFactorFailure.NotAllowed, outcome.Failure));
    }

    [Fact]
    public async Task Starting_again_replaces_the_key_and_forgets_an_earlier_confirmation()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var ticket = await harness.BeginAsync();
        var first = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);
        await harness.Identity().ConfirmSetupAsync(ticket.Token, harness.CodeFor(Base32.Decode(first.Key!.Secret)!), CancellationToken.None);

        var second = await harness.Identity().StartSetupAsync(ticket.Token, CancellationToken.None);

        Assert.NotEqual(first.Key.Secret, second.Key!.Secret);
        Assert.Equal(0, await harness.CountAsync("pending_logins", "pending_recovery_code_hashes IS NOT NULL OR confirmed_step IS NOT NULL"));
        var notConfirmed = await harness.Identity().CompleteSetupAsync(ticket.Token, CancellationToken.None);
        Assert.Equal(TwoFactorFailure.NotAllowed, notConfirmed.Failure);
    }

    [Fact]
    public async Task A_failing_session_insert_undoes_the_spent_code_and_the_deleted_ticket()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        harness.NextCodeWindow();
        var ticket = await harness.BeginAsync();
        var stepBefore = await harness.Postgres.ScalarAsync<long>(harness.Db.Database.Name, "SELECT last_used_step FROM totp_credentials");

        await Assert.ThrowsAsync<InvalidOperationException>(() => harness.Identity(null, new TwoFactorHarness.FailOnSessionInsert())
            .VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None));

        Assert.Equal(1, await harness.CountAsync("pending_logins"));
        Assert.Equal(stepBefore, await harness.Postgres.ScalarAsync<long>(harness.Db.Database.Name, "SELECT last_used_step FROM totp_credentials"));
        Assert.Equal(1, await harness.CountAsync("admin_session"));

        var recoveryTicket = await harness.BeginAsync();
        await Assert.ThrowsAsync<InvalidOperationException>(() => harness.Identity(null, new TwoFactorHarness.FailOnSessionInsert())
            .VerifySecondFactorAsync(recoveryTicket.Token, SecondFactorKind.Recovery, enrolled.RecoveryCodes[0], CancellationToken.None));
        Assert.Equal(10, await harness.CountAsync("recovery_codes", "used_at IS NULL"));
    }

    [Fact]
    public async Task A_key_that_cannot_be_decrypted_is_an_error_and_changes_nothing()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        harness.NextCodeWindow();
        var ticket = await harness.BeginAsync();
        var wrongKey = new byte[AdminAuthSettings.EncryptionKeyBytes];

        await Assert.ThrowsAsync<SecretProtectionException>(() => harness.Identity(wrongKey)
            .VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None));

        Assert.Equal(1, await harness.CountAsync("pending_logins"));
    }

    [Fact]
    public async Task An_expired_ticket_and_a_ticket_for_the_other_purpose_are_refused()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        var verify = await harness.BeginAsync();

        var other = await harness.Identity().StartSetupAsync(verify.Token, CancellationToken.None);
        Assert.Null(other.Key);

        harness.Db.Clock.Advance(TimeSpan.FromMinutes(5));
        var expired = await harness.Identity().VerifySecondFactorAsync(
            verify.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None);
        Assert.Equal(TwoFactorFailure.SessionExpired, expired.Failure);
        Assert.Equal(TwoFactorFailure.SessionExpired, (await harness.Identity().VerifySecondFactorAsync(
            "not-a-ticket", SecondFactorKind.Totp, "123456", CancellationToken.None)).Failure);
    }

    [Fact]
    public async Task The_database_keeps_one_credential_per_account_and_one_row_per_code_hash()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        await harness.EnrollAsync();

        var duplicateCredential = await harness.Db.RefusedAsync(TotpCredential.Create(harness.AccountId, "v1.x", harness.Db.Clock.GetUtcNow(), 1));
        Assert.Equal("23505", duplicateCredential.SqlState);
        Assert.Equal(AdminIdentityService.CredentialAccountConstraint, duplicateCredential.ConstraintName);

        var hash = await harness.Postgres.ScalarAsync<string>(harness.Db.Database.Name, "SELECT code_hash FROM recovery_codes LIMIT 1");
        var duplicateCode = await harness.Db.RefusedAsync(RecoveryCode.Create(harness.AccountId, hash!));
        Assert.Equal("23505", duplicateCode.SqlState);
    }

    [Fact]
    public async Task Deleting_the_account_removes_its_two_factor_rows()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        await harness.EnrollAsync();
        await harness.BeginAsync();

        await harness.Postgres.ExecuteAsAdminAsync("DELETE FROM admin_account", harness.Db.Database.Name);

        Assert.Equal(0, await harness.CountAsync("totp_credentials"));
        Assert.Equal(0, await harness.CountAsync("recovery_codes"));
        Assert.Equal(0, await harness.CountAsync("pending_logins"));
    }

    [Fact]
    public async Task Resetting_removes_two_factor_ends_every_session_and_a_second_reset_changes_nothing()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        await harness.BeginAsync();

        Assert.Equal(ResetTwoFactorOutcome.Reset, await harness.Reset().ResetAsync(CancellationToken.None));

        Assert.Equal(0, await harness.CountAsync("totp_credentials"));
        Assert.Equal(0, await harness.CountAsync("recovery_codes"));
        Assert.Equal(0, await harness.CountAsync("pending_logins"));
        Assert.Null(await harness.Sessions().ValidateAsync(enrolled.Session.Token, CancellationToken.None));

        var revokedAt = await RevokedAtAsync(harness);
        Assert.NotNull(revokedAt);
        harness.Db.Clock.Advance(TimeSpan.FromMinutes(1));
        Assert.Equal(ResetTwoFactorOutcome.NotEnabled, await harness.Reset().ResetAsync(CancellationToken.None));
        Assert.Equal(revokedAt, await RevokedAtAsync(harness));

        // The next login is a setup again (BR14.4).
        Assert.Equal(LoginNext.Setup, (await harness.BeginAsync()).Next);
    }

    private static async Task<DateTimeOffset?> RevokedAtAsync(TwoFactorHarness harness)
    {
        await using var context = harness.Db.NewContext();
        return await context.AdminSessions.AsNoTracking().Select(session => session.RevokedAt).SingleAsync();
    }

    [Fact]
    public async Task Resetting_without_an_account_says_so()
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(
            ResetTwoFactorOutcome.NoAccount,
            await new ResetAdminTwoFactorService(db.NewContext(), db.Clock, new SecurityAudit(db.NewContext(), db.Clock, NullLogger.Instance)).ResetAsync(CancellationToken.None));
    }

    [Fact]
    public async Task A_successful_totp_step_needs_at_most_six_commands()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();
        harness.NextCodeWindow();
        var ticket = await harness.BeginAsync();
        var counter = new TwoFactorHarness.CommandCounter();

        var opened = await harness.Identity(null, counter)
            .VerifySecondFactorAsync(ticket.Token, SecondFactorKind.Totp, harness.CodeFor(enrolled.Secret), CancellationToken.None);

        Assert.NotNull(opened.Session);
        Assert.InRange(counter.Count, 1, 6);
    }

    [Fact]
    public async Task A_ticket_row_needs_an_existing_account()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);

        var error = await Record.ExceptionAsync(() => harness.Postgres.ExecuteAsAdminAsync(
            "INSERT INTO pending_logins (id, account_id, token_hash, purpose, expires_at, created_at, updated_at) "
            + "VALUES (gen_random_uuid(), gen_random_uuid(), 'x', 'Setup', now(), now(), now())",
            harness.Db.Database.Name));

        Assert.Equal("23503", Assert.IsType<PostgresException>(error).SqlState);
    }
}
