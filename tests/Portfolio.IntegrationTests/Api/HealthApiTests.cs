using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Api;

[Trait("Unit", "u1-skeleton")]
[Collection(PostgresCollection.Name)]
public sealed class HealthApiTests(PostgresFixture postgres)
{
    [Fact]
    public async Task Liveness_is_healthy_while_the_database_is_unreachable()
    {
        await using var factory = new ApiFactory();

        var response = await factory.CreateClient().GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("""{"status":"healthy"}""", await response.Content.ReadAsStringAsync());
        Assert.True(response.Headers.CacheControl!.NoStore);
    }

    [Fact]
    public async Task Readiness_is_200_on_a_migrated_database()
    {
        var database = await postgres.CreateDatabaseAsync();
        await MigrateAsync(database);
        await using var factory = new ApiFactory { Settings = { ["ConnectionStrings:Portfolio"] = database.ConnectionString } };

        var response = await factory.CreateClient().GetAsync("/health/ready");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await ReadJsonAsync(response);
        Assert.Equal("healthy", body.GetProperty("status").GetString());
        Assert.Equal(
            ["database", "role", "migrations"],
            body.GetProperty("checks").EnumerateArray().Select(check => check.GetProperty("name").GetString()!));
        Assert.Contains(factory.Log.Events, e => e.Properties.ContainsKey("ReadinessElapsedMs"));
    }

    [Fact]
    public async Task The_api_never_migrates_and_reports_503_for_missing_migrations()
    {
        var database = await postgres.CreateDatabaseAsync();
        await using var factory = new ApiFactory { Settings = { ["ConnectionStrings:Portfolio"] = database.ConnectionString } };

        var response = await factory.CreateClient().GetAsync("/health/ready");

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        var tables = await postgres.ScalarAsync<long>(
            database.Name, "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'");
        Assert.Equal(0, tables);
    }

    [Fact]
    public async Task A_503_names_the_checks_and_nothing_else()
    {
        await using var factory = new ApiFactory();

        var response = await factory.CreateClient().GetAsync("/health/ready");

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType!.MediaType);
        var text = await response.Content.ReadAsStringAsync();
        Assert.Equal(
            """{"status":"unhealthy","checks":[{"name":"database","status":"unhealthy"},{"name":"role","status":"unhealthy"},{"name":"migrations","status":"unhealthy"}]}""",
            text);
        Assert.DoesNotContain("unused-test-value", factory.Log.AllText);
    }

    [Fact]
    public async Task A_database_that_never_answers_gives_503_within_the_check_budget()
    {
        using var silent = new TcpListener(IPAddress.Loopback, 0);
        silent.Start();
        var port = ((IPEndPoint)silent.LocalEndpoint).Port;
        await using var factory = new ApiFactory
        {
            Settings = { ["ConnectionStrings:Portfolio"] = $"Host=127.0.0.1;Port={port};Database=portfolio;Username=portfolio" },
        };
        var client = factory.CreateClient();
        await client.GetAsync("/health");
        var watch = Stopwatch.StartNew();

        var response = await client.GetAsync("/health/ready");

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.InRange(watch.Elapsed, TimeSpan.FromSeconds(1.3), TimeSpan.FromSeconds(2.9));
    }

    [Theory]
    [InlineData("http://127.0.0.1:1")]
    [InlineData("silent")]
    public async Task A_dead_log_server_does_not_disturb_requests(string seq)
    {
        using var silent = new TcpListener(IPAddress.Loopback, 0);
        silent.Start();
        var url = seq == "silent" ? $"http://127.0.0.1:{((IPEndPoint)silent.LocalEndpoint).Port}" : seq;
        var database = await postgres.CreateDatabaseAsync();
        await MigrateAsync(database);
        await using var factory = new ApiFactory
        {
            Settings = { ["ConnectionStrings:Portfolio"] = database.ConnectionString, ["Seq:Url"] = url },
        };
        var client = factory.CreateClient();
        var watch = Stopwatch.StartNew();

        for (var i = 0; i < 50; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health")).StatusCode);
        }

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/health/ready")).StatusCode);
        Assert.True(watch.Elapsed < TimeSpan.FromSeconds(4), watch.Elapsed.ToString());
    }

    private static async Task<JsonElement> ReadJsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;

    private static async Task MigrateAsync(TestDatabase database)
    {
        var options = new DbContextOptionsBuilder<PortfolioDbContext>();
        options.UsePortfolioDatabase(database.ConnectionString, TimeProvider.System);
        await using var context = new PortfolioDbContext(options.Options);
        await context.Database.MigrateAsync();
    }
}
