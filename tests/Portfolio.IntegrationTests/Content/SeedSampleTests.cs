using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Portfolio.Api.Commands;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Content.Seeding;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Content;

[Trait("Unit", "u2-content-api")]
[Collection(PostgresCollection.Name)]
public sealed class SeedSampleTests(PostgresFixture postgres)
{
    private static readonly string[] Standard = [SeedSampleCommand.Name];
    private static readonly string[] Scale = [SeedSampleCommand.Name, SeedSampleCommand.ScaleOption];

    private static Task<int> RunAsync(
        ContentDb db,
        string[] args,
        string? environment,
        ListLogger? logger = null,
        string? connection = null) =>
        SeedSampleCommand.RunAsync(
            args,
            environment,
            connection ?? db.Database.ConnectionString,
            db.Clock,
            logger ?? new ListLogger(),
            CancellationToken.None);

    private static Task<long> CountAsync(ContentDb db, string table) =>
        ScalarAsync(db, $"SELECT count(*) FROM {table}");

    private static async Task<long> ScalarAsync(ContentDb db, string sql)
    {
        await using var context = db.NewContext();
        var connection = context.Database.GetDbConnection();
        await connection.OpenAsync();
        await using var command = connection.CreateCommand();
        command.CommandText = sql;
        return Convert.ToInt64(await command.ExecuteScalarAsync(), System.Globalization.CultureInfo.InvariantCulture);
    }

    private static async Task<long> TotalRowsAsync(ContentDb db)
    {
        var total = 0L;
        foreach (var table in new[] { "profile", "experiences", "skills", "projects", "posts", "site_pages" })
        {
            total += await CountAsync(db, table);
        }

        return total;
    }

    [Theory]
    [InlineData("Development")]
    [InlineData("Testing")]
    [InlineData("E2E")]
    public async Task The_three_named_environments_may_seed(string environment)
    {
        var db = await ContentDb.CreateAsync(postgres);

        var code = await RunAsync(db, Standard, environment);

        Assert.Equal(SeedSampleCommand.Succeeded, code);
        Assert.True(await TotalRowsAsync(db) > 0);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("Production")]
    [InlineData("Staging")]
    [InlineData("development")]
    [InlineData("Development ")]
    [InlineData("e2e")]
    public async Task Any_other_environment_and_an_unset_one_refuse_and_write_nothing(string? environment)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logger = new ListLogger();

        var code = await RunAsync(db, Standard, environment, logger);

        Assert.Equal(SeedSampleCommand.Refused, code);
        Assert.Equal(0, await TotalRowsAsync(db));
        Assert.Contains("nothing was written", logger.Text, StringComparison.Ordinal);
        Assert.Contains("ASPNETCORE_ENVIRONMENT", logger.Text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task An_unknown_option_refuses_and_a_missing_connection_fails()
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(SeedSampleCommand.Refused, await RunAsync(db, [SeedSampleCommand.Name, "--big"], "Testing"));
        Assert.Equal(SeedSampleCommand.Failed, await RunAsync(db, Standard, "Testing", connection: " "));
        Assert.Equal(0, await TotalRowsAsync(db));
    }

    [Fact]
    public async Task A_second_run_creates_nothing_and_reports_everything_as_skipped()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var first = new ListLogger();
        var second = new ListLogger();

        Assert.Equal(0, await RunAsync(db, Standard, "Testing", first));
        var rows = await TotalRowsAsync(db);
        Assert.Equal(0, await RunAsync(db, Standard, "Testing", second));

        Assert.Equal(rows, await TotalRowsAsync(db));
        Assert.Contains($"{rows} created, 0 skipped", first.Text, StringComparison.Ordinal);
        Assert.Contains($"0 created, {rows} skipped", second.Text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Existing_records_are_never_overwritten_not_even_one_in_the_trash_or_a_profile_of_the_user()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Project.Create(ContentDb.ProjectDraft("sample-full") with { Title = new LocalizedText("Của người dùng", "Mine") }),
            Project.Create(ContentDb.ProjectDraft("sample-trashed", PublicationState.Draft)),
            Profile.Create(new ProfileDraft(new LocalizedText("Chủ site", "Owner"))));
        await db.TrashAsync<Project>("sample-trashed");

        Assert.Equal(0, await RunAsync(db, Standard, "Testing"));

        await using var reader = db.NewContext();
        Assert.Equal("Của người dùng", (await reader.Projects.SingleAsync(item => item.Slug == "sample-full")).Title.Vi);
        Assert.Equal(PublicationStatus.Draft, (await reader.Projects.IgnoreQueryFilters().SingleAsync(item => item.Slug == "sample-trashed")).Status);
        Assert.Equal("Chủ site", (await reader.Profiles.SingleAsync()).FullName.Vi);
        Assert.Equal(1, await CountAsync(db, "profile"));
    }

    [Fact]
    public async Task A_failure_after_the_writes_and_before_the_commit_leaves_nothing_behind()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using var context = db.NewContext(new FailAfterSave());

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => ContentSeeder.SeedAsync(context, SampleContent.Standard(db.Clock.GetUtcNow()), CancellationToken.None));

        Assert.Equal(0, await TotalRowsAsync(db));
    }

    [Fact]
    public async Task A_failure_of_the_database_gives_exit_code_2_and_logs_only_the_type()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logger = new ListLogger();

        var code = await RunAsync(
            db,
            Standard,
            "Testing",
            logger,
            "Host=127.0.0.1;Port=1;Database=portfolio;Username=portfolio;Password=unused-test-value");

        Assert.Equal(SeedSampleCommand.Failed, code);
        Assert.DoesNotContain("127.0.0.1", logger.Text, StringComparison.Ordinal);
        Assert.DoesNotContain("unused-test-value", logger.Text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_sample_covers_the_display_cases_and_shows_them_correctly_through_the_api()
    {
        var db = await ContentDb.CreateAsync(postgres);
        Assert.Equal(0, await RunAsync(db, Standard, "Testing"));
        await using var factory = new ApiFactory { Clock = db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        var client = factory.CreateClient();

        using var projects = JsonDocument.Parse(await client.GetStringAsync("/api/public/projects"));
        using var posts = JsonDocument.Parse(await client.GetStringAsync("/api/public/posts"));
        using var profile = JsonDocument.Parse(await client.GetStringAsync("/api/public/profile"));
        using var english = JsonDocument.Parse(await client.GetStringAsync("/api/public/projects/sample-english-only"));
        using var sparse = JsonDocument.Parse(await client.GetStringAsync("/api/public/projects/sample-sparse-system"));
        using var full = JsonDocument.Parse(await client.GetStringAsync("/api/public/projects/sample-full"));

        Assert.Equal(
            ["sample-scheduled-past", "sample-sparse-system", "sample-english-only", "sample-vietnamese-only", "sample-full"],
            projects.RootElement.EnumerateArray().Select(item => item.GetProperty("slug").GetString()));
        Assert.Equal(
            ["sample-post-scheduled-past", "sample-post-full", "sample-post-english-only"],
            posts.RootElement.EnumerateArray().Select(item => item.GetProperty("slug").GetString()));
        foreach (var hidden in new[] { "sample-scheduled-far", "sample-draft", "sample-trashed" })
        {
            Assert.Equal(System.Net.HttpStatusCode.NotFound, (await client.GetAsync($"/api/public/projects/{hidden}")).StatusCode);
        }

        Assert.Equal(System.Net.HttpStatusCode.OK, (await client.GetAsync("/api/public/pages/privacy")).StatusCode);
        Assert.Equal(System.Net.HttpStatusCode.NotFound, (await client.GetAsync("/api/public/pages/sample-draft-page")).StatusCode);

        Assert.True(full.RootElement.GetProperty("featured").GetBoolean());
        Assert.Equal(2, full.RootElement.GetProperty("metrics").GetArrayLength());
        Assert.NotEqual(JsonValueKind.Null, full.RootElement.GetProperty("repositoryUrl").ValueKind);
        Assert.NotEqual(JsonValueKind.Null, full.RootElement.GetProperty("demoUrl").ValueKind);

        Assert.Equal(JsonValueKind.Null, english.RootElement.GetProperty("title").GetProperty("vi").ValueKind);
        Assert.NotEqual(JsonValueKind.Null, english.RootElement.GetProperty("title").GetProperty("en").ValueKind);

        var block = sparse.RootElement.GetProperty("productionSystemBlock");
        Assert.NotEqual(JsonValueKind.Null, block.GetProperty("scale").GetProperty("vi").ValueKind);
        Assert.Equal(JsonValueKind.Null, block.GetProperty("architecture").GetProperty("vi").ValueKind);

        Assert.Equal(3, profile.RootElement.GetProperty("profile").GetProperty("links").GetArrayLength());
        var experiences = profile.RootElement.GetProperty("experiences").EnumerateArray().ToList();
        Assert.Equal(["work", "work", "education"], experiences.Select(item => item.GetProperty("kind").GetString()));
        Assert.Equal(JsonValueKind.Null, experiences[0].GetProperty("endMonth").ValueKind);
        Assert.NotEqual(JsonValueKind.Null, experiences[1].GetProperty("endMonth").ValueKind);
        Assert.True(profile.RootElement.GetProperty("skills").EnumerateArray()
            .Select(item => item.GetProperty("group").GetProperty("en").GetString()).Distinct().Count() >= 2);
    }

    [Fact]
    public void Every_sample_text_says_it_is_a_sample()
    {
        var set = SampleContent.Standard(ContentDb.Start);
        var titles = set.Projects.Select(item => item.Title)
            .Concat(set.Posts.Select(item => item.Title))
            .Concat(set.Pages.Select(item => item.Title))
            .ToList();

        Assert.All(titles, title => Assert.True(
            ContainsMarker(title.Vi) || ContainsMarker(title.En),
            $"{title.Vi}/{title.En} does not say it is a sample"));
        Assert.All(set.Projects.Concat<PublishableContent>(set.Posts).Concat(set.Pages), item =>
        {
            Assert.True(item.Slug.StartsWith("sample-", StringComparison.Ordinal) || item.Slug == "privacy");
        });
    }

    [Fact]
    public async Task The_large_set_has_the_counts_of_the_measurement_and_fits_the_size_budget()
    {
        var db = await ContentDb.CreateAsync(postgres);
        Assert.Equal(0, await RunAsync(db, Scale, "E2E"));
        await using var factory = new ApiFactory { Clock = db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        var client = factory.CreateClient();

        var posts = await client.GetByteArrayAsync("/api/public/posts");
        using var postList = JsonDocument.Parse(posts);
        using var projectList = JsonDocument.Parse(await client.GetByteArrayAsync("/api/public/projects"));
        using var profile = JsonDocument.Parse(await client.GetByteArrayAsync("/api/public/profile"));

        Assert.Equal(SampleContent.ScalePosts, postList.RootElement.GetArrayLength());
        Assert.Equal(SampleContent.ScaleProjects, projectList.RootElement.GetArrayLength());
        Assert.Equal(SampleContent.ScaleExperiences, profile.RootElement.GetProperty("experiences").GetArrayLength());
        Assert.Equal(SampleContent.ScaleSkills, profile.RootElement.GetProperty("skills").GetArrayLength());
        Assert.True(posts.Length < 1_000_000, $"The post list is {posts.Length} bytes.");

        var detail = await client.GetStringAsync("/api/public/posts/sample-scale-post-001");
        using var document = JsonDocument.Parse(detail);
        Assert.InRange(document.RootElement.GetProperty("body").GetProperty("vi").GetString()!.Length, 9_000, 10_000);

        Assert.Equal(0, await RunAsync(db, Scale, "E2E"));
        Assert.Equal(SampleContent.ScalePosts, await CountAsync(db, "posts"));
    }

    private static bool ContainsMarker(string? text) =>
        text is not null && (text.Contains("mẫu", StringComparison.OrdinalIgnoreCase) || text.Contains("sample", StringComparison.OrdinalIgnoreCase));

    private sealed class FailAfterSave : SaveChangesInterceptor
    {
        public override ValueTask<int> SavedChangesAsync(
            SaveChangesCompletedEventData eventData,
            int result,
            CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("simulated failure before the commit");
    }

    private sealed class ListLogger : Microsoft.Extensions.Logging.ILogger
    {
        private readonly List<string> _messages = [];

        public string Text => string.Join('\n', _messages);

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(Microsoft.Extensions.Logging.LogLevel logLevel) => true;

        public void Log<TState>(
            Microsoft.Extensions.Logging.LogLevel logLevel,
            Microsoft.Extensions.Logging.EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter) =>
            _messages.Add(formatter(state, exception));
    }
}
