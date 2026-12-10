using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Portfolio.Api.Commands;
using Portfolio.Application.Configuration;
using Portfolio.IntegrationTests.Admin.Persistence;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Admin.Api;

[Trait("Unit", "u2-two-factor")]
[Collection(PostgresCollection.Name)]
public sealed class ResetAdmin2faCommandTests(PostgresFixture postgres)
{
    private static readonly string[] Args = [ResetAdmin2faCommand.Name];

    private static Func<string, string?> Env(string? connection) =>
        key => key == ApiSettings.ConnectionStringKey ? connection : null;

    private static async Task<(int Code, string Output)> RunAsync(
        Func<string, string?> read,
        TimeProvider clock,
        string[]? args = null)
    {
        var logger = new RecordingLogger();
        var code = await ResetAdmin2faCommand.RunAsync(args ?? Args, read, clock, logger, CancellationToken.None);
        return (code, logger.Text);
    }

    [Fact]
    public async Task It_removes_two_factor_ends_the_sessions_and_prints_one_line_without_the_email()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        var enrolled = await harness.EnrollAsync();

        var result = await RunAsync(Env(harness.Db.Database.ConnectionString), harness.Db.Clock);

        Assert.Equal(ResetAdmin2faCommand.Succeeded, result.Code);
        Assert.Equal("2FA reset", result.Output);
        Assert.DoesNotContain("example.test", result.Output, StringComparison.Ordinal);
        Assert.Equal(0, await harness.CountAsync("totp_credentials"));
        Assert.Equal(0, await harness.CountAsync("recovery_codes"));
        Assert.Null(await harness.Sessions().ValidateAsync(enrolled.Session.Token, CancellationToken.None));
        await using var context = harness.Db.NewContext();
        Assert.Equal(1, await context.AdminAccounts.CountAsync());
    }

    [Fact]
    public async Task Running_it_again_is_idempotent_and_exits_0()
    {
        var harness = await TwoFactorHarness.CreateAsync(postgres);
        await harness.EnrollAsync();

        await RunAsync(Env(harness.Db.Database.ConnectionString), harness.Db.Clock);
        var second = await RunAsync(Env(harness.Db.Database.ConnectionString), harness.Db.Clock);

        Assert.Equal(ResetAdmin2faCommand.Succeeded, second.Code);
        Assert.Equal("2FA was not enabled", second.Output);
    }

    [Fact]
    public async Task Without_an_account_it_exits_3()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var result = await RunAsync(Env(db.Database.ConnectionString), db.Clock);

        Assert.Equal(ResetAdmin2faCommand.NoAccount, result.Code);
        Assert.Contains("no admin account", result.Output, StringComparison.Ordinal);
    }

    [Fact]
    public async Task An_option_or_a_missing_connection_exits_2_and_a_database_that_is_down_exits_1()
    {
        var withOption = await RunAsync(Env(ApiFactory.UnreachableDatabase), TimeProvider.System, [ResetAdmin2faCommand.Name, "--force"]);
        var noConnection = await RunAsync(Env(null), TimeProvider.System);
        var down = await RunAsync(Env(ApiFactory.UnreachableDatabase), TimeProvider.System);

        Assert.Equal(ResetAdmin2faCommand.InvalidInput, withOption.Code);
        Assert.Equal(ResetAdmin2faCommand.InvalidInput, noConnection.Code);
        Assert.Equal(ResetAdmin2faCommand.Failed, down.Code);
        Assert.DoesNotContain("127.0.0.1", down.Output, StringComparison.Ordinal);
        Assert.DoesNotContain("unused-test-value", down.Output, StringComparison.Ordinal);
    }

    [Fact]
    public void Only_its_own_name_selects_the_command()
    {
        Assert.True(ResetAdmin2faCommand.IsRequested(Args));
        Assert.False(ResetAdmin2faCommand.IsRequested(["seed-admin"]));
        Assert.False(ResetAdmin2faCommand.IsRequested([]));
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
