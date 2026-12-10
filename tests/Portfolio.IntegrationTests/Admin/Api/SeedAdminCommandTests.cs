using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Portfolio.Api.Commands;
using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;
using Portfolio.Application.Configuration;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Api;

[Trait("Unit", "u1-password-login")]
[Collection(PostgresCollection.Name)]
public sealed class SeedAdminCommandTests(PostgresFixture postgres)
{
    private const string FakePassword = "fake-seed-password-7731";

    private static readonly string[] Args = [SeedAdminCommand.Name];

    private static Func<string, string?> Env(ContentDb? db, string? email, string? password, string? rounds = null)
    {
        var values = new Dictionary<string, string?>
        {
            [SeedAdminCommand.EmailVariable] = email,
            [SeedAdminCommand.PasswordVariable] = password,
            [ApiSettings.ConnectionStringKey] = db?.Database.ConnectionString ?? ApiFactory.UnreachableDatabase,
            [AdminAuthSettings.HashIterationsKey] = rounds,
        };
        return key => values.GetValueOrDefault(key);
    }

    private static async Task<(int Code, string Output)> RunAsync(
        Func<string, string?> read,
        string[]? args = null,
        TimeProvider? clock = null)
    {
        var logger = new RecordingLogger();
        var code = await SeedAdminCommand.RunAsync(args ?? Args, read, clock ?? TimeProvider.System, logger, CancellationToken.None);
        return (code, logger.Text);
    }

    [Fact]
    public async Task Running_it_again_opens_a_locked_account_and_writes_an_admin_seeded_event()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await RunAsync(Env(db, "owner@example.test", FakePassword), clock: db.Clock);
        await postgres.ExecuteAsAdminAsync(
            $"UPDATE admin_account SET failed_attempts = 5, locked_until = '{db.Clock.GetUtcNow().AddHours(1):O}'",
            db.Database.Name);

        var again = await RunAsync(Env(db, "owner@example.test", FakePassword + "-3"), clock: db.Clock);

        Assert.Equal(SeedAdminCommand.Succeeded, again.Code);
        Assert.DoesNotContain("admin_seeded", again.Output, StringComparison.Ordinal);
        Assert.Equal(0, await postgres.ScalarAsync<int>(db.Database.Name, "SELECT failed_attempts FROM admin_account"));
        Assert.Equal(1, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM admin_account WHERE locked_until IS NULL"));
        Assert.Equal(2, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM security_events WHERE type = 'admin_seeded'"));
    }

    [Fact]
    public async Task It_creates_the_account_then_changes_the_password_and_never_prints_either_secret()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var created = await RunAsync(Env(db, "Owner@Example.test", FakePassword), clock: db.Clock);
        var changed = await RunAsync(Env(db, " owner@example.test ", FakePassword + "-2"), clock: db.Clock);

        Assert.Equal(SeedAdminCommand.Succeeded, created.Code);
        Assert.Contains("Admin account created", created.Output, StringComparison.Ordinal);
        Assert.Equal(SeedAdminCommand.Succeeded, changed.Code);
        Assert.Contains("Admin password changed", changed.Output, StringComparison.Ordinal);
        foreach (var output in new[] { created.Output, changed.Output })
        {
            Assert.DoesNotContain("7731", output, StringComparison.Ordinal);
            Assert.DoesNotContain("example.test", output, StringComparison.Ordinal);
        }

        await using var context = db.NewContext();
        var account = await context.AdminAccounts.AsNoTracking().SingleAsync();
        Assert.Equal("owner@example.test", account.Email);
        Assert.DoesNotContain(FakePassword, account.PasswordHash, StringComparison.Ordinal);
        Assert.Equal(
            PasswordCheck.Match,
            new PasswordHasher(AdminAuthSettings.MinHashIterations).Verify(FakePassword + "-2", account.PasswordHash));
    }

    [Fact]
    public async Task Another_email_when_an_account_exists_exits_3_and_writes_nothing()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await RunAsync(Env(db, "owner@example.test", FakePassword), clock: db.Clock);

        var result = await RunAsync(Env(db, "other@example.test", "another-fake"), clock: db.Clock);

        Assert.Equal(SeedAdminCommand.OtherAccountExists, result.Code);
        Assert.Contains("only one admin account", result.Output, StringComparison.Ordinal);
        Assert.DoesNotContain("example.test", result.Output, StringComparison.Ordinal);
        await using var context = db.NewContext();
        Assert.Equal("owner@example.test", (await context.AdminAccounts.AsNoTracking().SingleAsync()).Email);
    }

    [Theory]
    [InlineData(null, "pw")]
    [InlineData("", "pw")]
    [InlineData("   ", "pw")]
    [InlineData("not-an-email", "pw")]
    [InlineData("owner@example.test", null)]
    [InlineData("owner@example.test", "")]
    public async Task A_missing_empty_or_wrong_input_exits_2_and_does_not_touch_the_database(string? email, string? password)
    {
        // The database is unreachable: exit 2 and not 1 shows it was never opened.
        var result = await RunAsync(Env(null, email, password));

        Assert.Equal(SeedAdminCommand.InvalidInput, result.Code);
    }

    [Fact]
    public async Task An_email_over_254_characters_an_extra_option_and_rounds_under_the_floor_exit_2()
    {
        var tooLong = new string('a', 250) + "@x.io";

        Assert.Equal(SeedAdminCommand.InvalidInput, (await RunAsync(Env(null, tooLong, "pw"))).Code);
        Assert.Equal(SeedAdminCommand.InvalidInput, (await RunAsync(Env(null, "owner@example.test", "pw"), [SeedAdminCommand.Name, "--force"])).Code);
        Assert.Equal(SeedAdminCommand.InvalidInput, (await RunAsync(Env(null, "owner@example.test", "pw", rounds: "1000"))).Code);
    }

    [Fact]
    public async Task A_password_of_only_blanks_is_accepted_as_it_is()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var result = await RunAsync(Env(db, "owner@example.test", "   "), clock: db.Clock);

        Assert.Equal(SeedAdminCommand.Succeeded, result.Code);
        await using var context = db.NewContext();
        var hash = (await context.AdminAccounts.AsNoTracking().SingleAsync()).PasswordHash;
        var hasher = new PasswordHasher(AdminAuthSettings.MinHashIterations);
        Assert.Equal(PasswordCheck.Match, hasher.Verify("   ", hash));
        Assert.Equal(PasswordCheck.Mismatch, hasher.Verify(string.Empty, hash));
    }

    [Fact]
    public async Task A_database_that_cannot_be_reached_exits_1_without_naming_the_host()
    {
        var result = await RunAsync(Env(null, "owner@example.test", FakePassword));

        Assert.Equal(SeedAdminCommand.Failed, result.Code);
        Assert.DoesNotContain("127.0.0.1", result.Output, StringComparison.Ordinal);
        Assert.DoesNotContain("7731", result.Output, StringComparison.Ordinal);
    }

    [Fact]
    public void The_email_rule_accepts_a_plain_address_and_refuses_names_blanks_and_a_second_at()
    {
        Assert.True(EmailAddressRule.IsValid("owner@example.test"));
        Assert.True(EmailAddressRule.IsValid("  Owner.Name+tag@sub.example.test "));
        Assert.False(EmailAddressRule.IsValid("Owner <owner@example.test>"));
        Assert.False(EmailAddressRule.IsValid("owner@@example.test"));
        Assert.False(EmailAddressRule.IsValid("owner example@example.test"));
        Assert.False(EmailAddressRule.IsValid("owner@localhost"));
        Assert.False(EmailAddressRule.IsValid(null));
    }

    private sealed class RecordingLogger : ILogger
    {
        private readonly List<string> _lines = [];

        public string Text => string.Join('\n', _lines);

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
            _lines.Add(formatter(state, exception) + (exception is null ? string.Empty : " " + exception));
    }
}
