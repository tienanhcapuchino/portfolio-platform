using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Api.Commands;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Content;

/// <summary>The development seed of the design mock (U15, v7): only in Development, writes the mock, replaces what is there, repeats cleanly.</summary>
[Trait("Unit", "u15-public-site-v2")]
[Collection(PostgresCollection.Name)]
public sealed class SeedDesignMockTests(PostgresFixture postgres)
{
    private static string SeedPath()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            var path = Path.Combine(folder.FullName, "docs", "public-site-redesign", "v2", "mock", "seed-v7.json");
            if (File.Exists(path))
            {
                return path;
            }
        }

        throw new FileNotFoundException("seed-v7.json was not found above the test folder.");
    }

    private static Task<int> RunAsync(ContentDb db, string? environment, params string[] extra) => RunAsync(db, environment, NullLogger.Instance, extra);

    private static Task<int> RunAsync(ContentDb db, string? environment, Microsoft.Extensions.Logging.ILogger logger, params string[] extra) =>
        SeedDesignMockCommand.RunAsync(
            [SeedDesignMockCommand.Name, SeedPath(), .. extra],
            environment,
            db.Database.ConnectionString,
            _ => null,
            db.Clock,
            logger,
            CancellationToken.None);

    private sealed class ListLogger : Microsoft.Extensions.Logging.ILogger
    {
        public List<string> Lines { get; } = [];

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(Microsoft.Extensions.Logging.LogLevel logLevel) => true;

        public void Log<TState>(Microsoft.Extensions.Logging.LogLevel logLevel, Microsoft.Extensions.Logging.EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
            Lines.Add(formatter(state, exception));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Production")]
    [InlineData("Staging")]
    [InlineData("Testing")]
    [InlineData("E2E")]
    [InlineData("development")]
    public async Task Any_environment_but_Development_refuses_and_writes_nothing(string? environment)
    {
        var db = await ContentDb.CreateAsync(postgres);

        var code = await RunAsync(db, environment);

        Assert.Equal(SeedDesignMockCommand.Refused, code);
        await using var context = db.NewContext();
        Assert.Equal(0, await context.Projects.CountAsync());
        Assert.Equal(0, await context.Profiles.CountAsync());
    }

    [Fact]
    public async Task A_missing_seed_file_or_an_unknown_option_refuses()
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(SeedDesignMockCommand.Refused, await RunAsync(db, "Development", "--wipe"));
        Assert.Equal(
            SeedDesignMockCommand.Refused,
            await SeedDesignMockCommand.RunAsync([SeedDesignMockCommand.Name, "missing.json"], "Development", db.Database.ConnectionString, _ => null, db.Clock, NullLogger.Instance, CancellationToken.None));
    }

    [Fact]
    public async Task Development_writes_the_mock_replaces_what_was_there_and_a_second_run_changes_nothing()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(Project.Create(ContentDb.ProjectDraft("sample-full")), Profile.Create(new ProfileDraft(new LocalizedText("Chủ site", "Owner"))));

        var logger = new ListLogger();
        var first = await RunAsync(db, "Development", logger);
        Assert.True(first == SeedDesignMockCommand.Succeeded, string.Join(" | ", logger.Lines));
        Assert.Equal(SeedDesignMockCommand.Succeeded, await RunAsync(db, "Development", logger));

        await using var context = db.NewContext();
        var projects = await context.Projects.AsNoTracking().OrderBy(item => item.Slug).ToListAsync();
        Assert.Equal(7, projects.Count);
        Assert.DoesNotContain(projects, item => item.Slug == "sample-full");
        var nvr = projects.Single(item => item.Slug == "nvr-camera-alert-platform");
        Assert.Equal("nvr", nvr.Showcase!.CaseFigure);
        Assert.Equal("db-down", nvr.FlowScenario!.Hold!.Cls);
        Assert.Equal(10, nvr.FlowScenario.Steps.Count);
        var profile = await context.Profiles.AsNoTracking().SingleAsync();
        Assert.Equal("Nguyễn Hữu Tiến Anh", profile.FullName.Vi);
        Assert.Equal(6, profile.Showcase!.RouteMap.Count);
        Assert.Equal(4, await context.Experiences.CountAsync());
    }
}
