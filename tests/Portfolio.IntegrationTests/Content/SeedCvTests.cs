using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Commands;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Content;

[Trait("Unit", "u2-content-api")]
[Collection(PostgresCollection.Name)]
public sealed class SeedCvTests(PostgresFixture postgres)
{
    private static Task<int> RunAsync(ContentDb db, string[] args, string? connection = null) =>
        SeedCvCommand.RunAsync(
            args,
            connection ?? db.Database.ConnectionString,
            db.Clock,
            Microsoft.Extensions.Logging.Abstractions.NullLogger.Instance,
            CancellationToken.None);

    private static async Task<long> CountAsync(ContentDb db, string table)
    {
        await using var context = db.NewContext();
        var connection = context.Database.GetDbConnection();
        await connection.OpenAsync();
        await using var command = connection.CreateCommand();
        command.CommandText = $"SELECT count(*) FROM {table}";
        return Convert.ToInt64(await command.ExecuteScalarAsync(), System.Globalization.CultureInfo.InvariantCulture);
    }

    [Fact]
    public async Task It_writes_the_profile_experiences_skills_and_published_projects_of_the_cv()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var code = await RunAsync(db, [SeedCvCommand.Name]);

        Assert.Equal(SeedCvCommand.Succeeded, code);
        Assert.Equal(1, await CountAsync(db, "profile"));
        Assert.Equal(3, await CountAsync(db, "experiences"));
        Assert.Equal(3, await CountAsync(db, "projects"));
        Assert.True(await CountAsync(db, "skills") >= 20);
        Assert.Equal(0, await CountAsync(db, "posts"));
    }

    [Fact]
    public async Task Running_it_again_creates_nothing()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await RunAsync(db, [SeedCvCommand.Name]);
        var projects = await CountAsync(db, "projects");
        var skills = await CountAsync(db, "skills");

        var code = await RunAsync(db, [SeedCvCommand.Name]);

        Assert.Equal(SeedCvCommand.Succeeded, code);
        Assert.Equal(projects, await CountAsync(db, "projects"));
        Assert.Equal(skills, await CountAsync(db, "skills"));
        Assert.Equal(1, await CountAsync(db, "profile"));
    }

    [Fact]
    public async Task An_option_it_does_not_know_refuses_and_writes_nothing()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var code = await RunAsync(db, [SeedCvCommand.Name, "--scale"]);

        Assert.Equal(SeedCvCommand.Refused, code);
        Assert.Equal(0, await CountAsync(db, "profile"));
    }

    [Fact]
    public async Task A_missing_connection_string_fails()
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(SeedCvCommand.Failed, await RunAsync(db, [SeedCvCommand.Name], connection: " "));
    }

    [Fact]
    public async Task A_connection_that_cannot_be_reached_fails_and_writes_nothing()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var code = await RunAsync(
            db,
            [SeedCvCommand.Name],
            "Host=127.0.0.1;Port=1;Database=x;Username=x;Password=x;Timeout=1");

        Assert.Equal(SeedCvCommand.Failed, code);
        Assert.Equal(0, await CountAsync(db, "profile"));
    }
}
