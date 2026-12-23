using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Branding.Persistence;

/// <summary>The migration AddPublicSiteV2 of U15 (ADR-0044, ADR-0045), on a real PostgreSQL: the old theme codes become the new ones, in both directions.</summary>
[Trait("Unit", "u15-public-site-v2")]
[Collection(PostgresCollection.Name)]
public sealed class PublicSiteV2MigrationTests(PostgresFixture postgres)
{
    private const string PreviousMigration = "20261220030922_AddExperienceHideDates";
    private const string ThisMigration = "20261222142258_AddPublicSiteV2";
    private const string Row = "00000000-0000-0000-0000-000000000011";

    [Theory]
    [InlineData("claude", "workshop")]
    [InlineData("ocean", "blueprint")]
    [InlineData("forest", "verdigris")]
    [InlineData("violet", "arc")]
    [InlineData("slate", "safety")]
    public async Task An_old_theme_code_of_either_site_becomes_its_new_code(string old, string expected)
    {
        var db = await DatabaseAtAsync(PreviousMigration);
        await ExecuteAsync(db, $"INSERT INTO site_settings (id, public_theme_id, admin_theme_id, created_at, updated_at) VALUES ('{Row}', '{old}', '{old}', now(), now())");

        await MigrateToLatestAsync(db);

        Assert.Equal(expected, await postgres.ScalarAsync<string>(db.Database.Name, "SELECT public_theme_id FROM site_settings"));
        Assert.Equal(expected, await postgres.ScalarAsync<string>(db.Database.Name, "SELECT admin_theme_id FROM site_settings"));
    }

    [Fact]
    public async Task The_two_sites_are_mapped_on_their_own()
    {
        var db = await DatabaseAtAsync(PreviousMigration);
        await ExecuteAsync(db, $"INSERT INTO site_settings (id, public_theme_id, admin_theme_id, created_at, updated_at) VALUES ('{Row}', 'ocean', 'slate', now(), now())");

        await MigrateToLatestAsync(db);

        Assert.Equal("blueprint", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT public_theme_id FROM site_settings"));
        Assert.Equal("safety", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT admin_theme_id FROM site_settings"));
    }

    [Fact]
    public async Task No_row_stays_no_row_and_a_new_row_gets_the_workshop_default()
    {
        var db = await DatabaseAtAsync(PreviousMigration);

        await MigrateToLatestAsync(db);

        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM site_settings"));
        await ExecuteAsync(db, $"INSERT INTO site_settings (id, created_at, updated_at) VALUES ('{Row}', now(), now())");
        Assert.Equal("workshop", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT public_theme_id FROM site_settings"));
    }

    [Theory]
    [InlineData("claude")]
    [InlineData("slate")]
    [InlineData("red")]
    public async Task The_new_check_refuses_an_old_or_unknown_code(string code)
    {
        var db = await DatabaseAtAsync(ThisMigration);

        var error = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO site_settings (id, public_theme_id, created_at, updated_at) VALUES ('{Row}', '{code}', now(), now())"));

        var refused = Assert.IsType<PostgresException>(error);
        Assert.Equal(PostgresErrorCodes.CheckViolation, refused.SqlState);
        Assert.Equal("ck_site_settings_public_theme", refused.ConstraintName);
    }

    [Fact]
    public async Task The_new_columns_are_optional_and_the_hobbies_default_to_an_empty_list()
    {
        var db = await DatabaseAtAsync(ThisMigration);

        var nullable = await postgres.ScalarAsync<long>(
            db.Database.Name,
            """
            SELECT count(*) FROM information_schema.columns
            WHERE is_nullable = 'YES' AND (
                (table_name = 'projects' AND column_name IN ('case_title_vi', 'case_title_en', 'case_lead_vi', 'case_lead_en', 'place_vi', 'place_en', 'start_month', 'end_month', 'flow_scenario'))
                OR (table_name = 'profile' AND column_name IN ('statement_vi', 'statement_en'))
                OR (table_name = 'site_settings' AND column_name IN ('closing_title_vi', 'closing_title_en', 'closing_text_vi', 'closing_text_en')))
            """);
        var hobbies = await postgres.ScalarAsync<string>(
            db.Database.Name,
            "SELECT column_default FROM information_schema.columns WHERE table_name = 'profile' AND column_name = 'hobbies'");

        Assert.Equal(15L, nullable);
        Assert.Contains("[]", hobbies, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_scenario_column_is_jsonb()
    {
        var db = await DatabaseAtAsync(ThisMigration);

        var type = await postgres.ScalarAsync<string>(
            db.Database.Name,
            "SELECT data_type FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'flow_scenario'");

        Assert.Equal("jsonb", type);
    }

    [Fact]
    public async Task The_freelance_lane_is_allowed_after_the_migration_and_not_before()
    {
        var before = await DatabaseAtAsync(PreviousMigration);
        var refused = await Record.ExceptionAsync(() => InsertExperienceAsync(before, "freelance"));
        Assert.Equal("ck_experiences_kind", Assert.IsType<PostgresException>(refused).ConstraintName);

        var after = await DatabaseAtAsync(ThisMigration);
        await InsertExperienceAsync(after, "freelance");
        Assert.Equal(1L, await postgres.ScalarAsync<long>(after.Database.Name, "SELECT count(*) FROM experiences WHERE kind = 'freelance'"));
    }

    [Fact]
    public async Task Going_back_restores_the_old_codes_and_turns_freelance_into_work()
    {
        var db = await DatabaseAtAsync(ThisMigration);
        await ExecuteAsync(db, $"INSERT INTO site_settings (id, public_theme_id, admin_theme_id, created_at, updated_at) VALUES ('{Row}', 'blueprint', 'arc', now(), now())");
        await InsertExperienceAsync(db, "freelance");

        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        Assert.Equal("ocean", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT public_theme_id FROM site_settings"));
        Assert.Equal("violet", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT admin_theme_id FROM site_settings"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM experiences WHERE kind = 'work'"));
    }

    private static Task InsertExperienceAsync(ContentDb db, string kind) =>
        ExecuteAsync(
            db,
            $"""
            INSERT INTO experiences (id, kind, organization_vi, organization_en, role_vi, role_en, start_month, display_order, version, achievements, created_at, updated_at)
            VALUES ('{Guid.NewGuid()}', '{kind}', 'Tổ chức', 'Organization', 'Vai trò', 'Role', DATE '2024-01-01', 0, 1, '[]'::jsonb, now(), now())
            """);

    private async Task<ContentDb> DatabaseAtAsync(string migration)
    {
        var database = await postgres.CreateDatabaseAsync();
        var db = ContentDb.ForDatabase(database);
        await using var context = db.NewContext();
        await context.GetService<IMigrator>().MigrateAsync(migration);
        return db;
    }

    private static async Task MigrateToLatestAsync(ContentDb db)
    {
        await using var context = db.NewContext();
        await context.Database.MigrateAsync();
    }

    private static async Task ExecuteAsync(ContentDb db, string sql)
    {
        await using var connection = new NpgsqlConnection(db.Database.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }
}
