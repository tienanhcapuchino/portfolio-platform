using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Content;

/// <summary>The migration ShortNameByLanguage on a real PostgreSQL: the one short name becomes one per language, and back.</summary>
[Trait("Unit", "u15-public-site-v2")]
[Collection(PostgresCollection.Name)]
public sealed class ShortNameMigrationTests(PostgresFixture postgres)
{
    private const string PreviousMigration = "20261222142258_AddPublicSiteV2";

    [Fact]
    public async Task The_old_name_becomes_the_name_of_both_languages_and_the_rest_stays()
    {
        var db = await DatabaseWithOldProjectsAsync();

        await using (var context = db.NewContext())
        {
            await context.Database.MigrateAsync();
        }

        Assert.Equal("Factory server|Factory server|done|One", await postgres.ScalarAsync<string>(db.Database.Name,
            "SELECT concat_ws('|', showcase#>>'{shortName,vi}', showcase#>>'{shortName,en}', showcase->>'status', showcase#>>'{oneLiner,en}') FROM projects WHERE slug = 'named'"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM projects WHERE slug = 'bare' AND showcase IS NULL"));
        await using var read = db.NewContext();
        var named = await read.Set<Project>().SingleAsync(project => project.Slug == "named");
        Assert.Equal(new LocalizedText("Factory server", "Factory server"), named.Showcase!.ShortName);
    }

    [Fact]
    public async Task Going_back_leaves_one_text_the_english_one()
    {
        var db = await DatabaseWithOldProjectsAsync();
        await using (var context = db.NewContext())
        {
            await context.Database.MigrateAsync();
        }

        await ExecuteAsync(db, "UPDATE projects SET showcase = jsonb_set(showcase, '{shortName,vi}', '\"Server nhà máy\"') WHERE slug = 'named'");
        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        Assert.Equal("Factory server", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT showcase->>'shortName' FROM projects WHERE slug = 'named'"));
    }

    /// <summary>The statements of the deploy runbook: they must leave the database as the migration's Down does.</summary>
    [Fact]
    public async Task The_way_back_of_the_runbook_lets_the_migration_run_again()
    {
        var db = await DatabaseWithOldProjectsAsync();
        await using (var context = db.NewContext())
        {
            await context.Database.MigrateAsync();
        }

        var runbook = await File.ReadAllTextAsync(Path.Combine(RepositoryRoot(), "docs", "runbooks", "deploy-public-site-v2.md"));
        var sql = runbook[(runbook.LastIndexOf("```sql", StringComparison.Ordinal) + 6)..];
        await ExecuteAsync(db, sql[..sql.IndexOf("```", StringComparison.Ordinal)]);
        Assert.Equal("Factory server", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT showcase->>'shortName' FROM projects WHERE slug = 'named'"));

        await using (var context = db.NewContext())
        {
            await context.Database.MigrateAsync();
        }

        Assert.Equal("Factory server", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT showcase#>>'{shortName,vi}' FROM projects WHERE slug = 'named'"));
    }

    private static string RepositoryRoot()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (!File.Exists(Path.Combine(directory!.FullName, "Portfolio.slnx")) && !File.Exists(Path.Combine(directory.FullName, "global.json")))
        {
            directory = directory.Parent;
        }

        return directory.FullName;
    }

    private async Task<ContentDb> DatabaseWithOldProjectsAsync()
    {
        var database = await postgres.CreateDatabaseAsync();
        var db = ContentDb.ForDatabase(database);
        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        // The model of the table did not change, only the JSON inside one column: the rows are saved as usual and the column is
        // then given the old shape.
        await db.SaveAllAsync([Project.Create(ContentDb.ProjectDraft("named")), Project.Create(ContentDb.ProjectDraft("bare"))]);
        await ExecuteAsync(db, """
            UPDATE projects SET showcase = '{"shortName":"Factory server","status":"done","oneLiner":{"vi":"Một","en":"One"}}' WHERE slug = 'named';
            UPDATE projects SET showcase = NULL WHERE slug = 'bare';
            """);
        return db;
    }

    private static async Task ExecuteAsync(ContentDb db, string sql)
    {
        await using var connection = new NpgsqlConnection(db.Database.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }
}
