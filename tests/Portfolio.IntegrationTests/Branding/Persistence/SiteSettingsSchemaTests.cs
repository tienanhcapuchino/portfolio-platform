using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using Portfolio.Domain.Branding;
using Portfolio.Domain.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Branding.Persistence;

/// <summary>The migration AddSiteSettings and the table it makes, on a real PostgreSQL (BR21.1, BR22.3, BR22.4, BR24.1, NFR22).</summary>
[Trait("Unit", "u11-site-branding")]
[Collection(PostgresCollection.Name)]
public sealed class SiteSettingsSchemaTests(PostgresFixture postgres)
{
    private const string PreviousMigration = "20261213123231_AddAdminContent";
    private const string Row = "00000000-0000-0000-0000-000000000011";

    [Fact]
    public async Task The_migration_keeps_the_media_and_usages_of_u5_and_u6_and_adds_an_empty_table()
    {
        var db = await OldDatabaseAsync();
        var project = Guid.NewGuid();
        var media = Guid.NewGuid();
        await ExecuteAsync(db, $"INSERT INTO media (id, file_name, storage_key, content_type, size_bytes, width, height, alt_vi, alt_en, uploaded_at, created_at, updated_at) VALUES ('{media}', 'a.jpg', 'media/{media}.webp', 'image/webp', 10, 10, 10, '', '', now(), now(), now())");
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{media}', 'project', '{project}', 'cover')");

        await MigrateAsync(db);

        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM media"));
        Assert.Equal("cover", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT role FROM media_usages"));
        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM site_settings"));
        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM information_schema.tables WHERE table_name = 'u11_precheck'"));
    }

    [Fact]
    public async Task The_table_has_one_foreign_key_to_the_library_for_each_of_the_seven_images_and_none_cascades()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var keys = await postgres.ScalarAsync<long>(
            db.Database.Name,
            "SELECT count(*) FROM pg_constraint WHERE conrelid = 'site_settings'::regclass AND contype = 'f' AND confrelid = 'media'::regclass AND confdeltype = 'r'");

        Assert.Equal(7L, keys);
    }

    [Fact]
    public async Task A_second_row_is_refused_by_the_check_on_the_fixed_id()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await ExecuteAsync(db, $"INSERT INTO site_settings (id, created_at, updated_at) VALUES ('{Row}', now(), now())");

        var error = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO site_settings (id, created_at, updated_at) VALUES ('{Guid.NewGuid()}', now(), now())"));

        var refused = Assert.IsType<PostgresException>(error);
        Assert.Equal(PostgresErrorCodes.CheckViolation, refused.SqlState);
        Assert.Equal("ck_site_settings_single_row", refused.ConstraintName);
    }

    [Fact]
    public async Task The_same_row_twice_is_a_primary_key_violation()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await ExecuteAsync(db, $"INSERT INTO site_settings (id, created_at, updated_at) VALUES ('{Row}', now(), now())");

        var error = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO site_settings (id, created_at, updated_at) VALUES ('{Row}', now(), now())"));

        Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(error).SqlState);
    }

    [Fact]
    public async Task A_row_with_no_values_has_the_defaults_of_the_look_before_u11()
    {
        var db = await ContentDb.CreateAsync(postgres);

        await ExecuteAsync(db, $"INSERT INTO site_settings (id, created_at, updated_at) VALUES ('{Row}', now(), now())");

        Assert.Equal("workshop", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT public_theme_id FROM site_settings"));
        Assert.Equal("workshop", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT admin_theme_id FROM site_settings"));
        Assert.Equal("besideName", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT logo_display_mode FROM site_settings"));
        Assert.Equal(1, await postgres.ScalarAsync<int>(db.Database.Name, "SELECT version FROM site_settings"));
    }

    [Theory]
    [InlineData("public_theme_id", "red", "ck_site_settings_public_theme")]
    [InlineData("admin_theme_id", "Claude", "ck_site_settings_admin_theme")]
    [InlineData("logo_display_mode", "hidden", "ck_site_settings_logo_display_mode")]
    [InlineData("version", "0", "ck_site_settings_version")]
    public async Task A_value_outside_the_known_list_is_refused_by_the_database(string column, string value, string constraint)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var literal = column == "version" ? value : $"'{value}'";

        var error = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO site_settings (id, {column}, created_at, updated_at) VALUES ('{Row}', {literal}, now(), now())"));

        var refused = Assert.IsType<PostgresException>(error);
        Assert.Equal(PostgresErrorCodes.CheckViolation, refused.SqlState);
        Assert.Equal(constraint, refused.ConstraintName);
    }

    [Theory]
    [InlineData("shared")]
    [InlineData("public")]
    [InlineData("admin")]
    public async Task A_dark_logo_without_a_light_logo_is_refused_by_the_database(string set)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());

        var error = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO site_settings (id, {set}_logo_dark_media_id, created_at, updated_at) VALUES ('{Row}', '{asset.Id}', now(), now())"));

        var refused = Assert.IsType<PostgresException>(error);
        Assert.Equal(PostgresErrorCodes.CheckViolation, refused.SqlState);
        Assert.Equal($"ck_site_settings_{set}_logo_light", refused.ConstraintName);
    }

    [Fact]
    public async Task A_record_saved_through_the_model_has_its_times_stamped_and_reads_back()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logo = await db.SaveAsync(MediaData.Asset());
        var favicon = await db.SaveAsync(MediaData.Asset());

        await db.SaveAsync(SiteSettings.Create(BrandingDraft.Default with
        {
            SiteName = "Name",
            PublicLogo = new LogoIds(logo.Id, null),
            FaviconMediaId = favicon.Id,
        }));

        await using var context = db.NewContext();
        var stored = await context.SiteSettings.AsNoTracking().SingleAsync();
        Assert.Equal(SiteSettings.SingletonId, stored.Id);
        Assert.Equal(1, stored.Version);
        Assert.Equal("Name", stored.SiteName);
        Assert.Equal(logo.Id, stored.PublicLogoMediaId);
        Assert.Equal(favicon.Id, stored.FaviconMediaId);
        Assert.Equal(ContentDb.Start, stored.CreatedAt);
        Assert.Equal(ContentDb.Start, stored.UpdatedAt);
    }

    [Fact]
    public async Task An_update_through_the_model_moves_updated_at_and_not_created_at()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(SiteSettings.Create(BrandingDraft.Default));
        db.Clock.Advance(TimeSpan.FromHours(2));

        await using (var context = db.NewContext())
        {
            var settings = await context.SiteSettings.SingleAsync();
            settings.Update(BrandingDraft.Default with { SiteName = "Later" });
            await context.SaveChangesAsync();
        }

        await using var read = db.NewContext();
        var stored = await read.SiteSettings.AsNoTracking().SingleAsync();
        Assert.Equal(2, stored.Version);
        Assert.Equal(ContentDb.Start, stored.CreatedAt);
        Assert.Equal(ContentDb.Start.AddHours(2), stored.UpdatedAt);
    }

    [Fact]
    public async Task An_image_a_setting_points_to_cannot_be_deleted_from_the_library()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var logo = await db.SaveAsync(MediaData.Asset());
        await db.SaveAsync(SiteSettings.Create(BrandingDraft.Default with { SharedLogo = new LogoIds(logo.Id, null) }));

        await using var context = db.NewContext();
        context.Remove(await context.Set<MediaAsset>().SingleAsync(asset => asset.Id == logo.Id));
        var error = await Record.ExceptionAsync(() => context.SaveChangesAsync());

        var refused = Assert.IsType<DbUpdateException>(error);
        Assert.Equal(PostgresErrorCodes.ForeignKeyViolation, Assert.IsType<PostgresException>(refused.InnerException).SqlState);
    }

    [Fact]
    public async Task A_setting_that_points_to_an_image_that_does_not_exist_is_refused()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var refused = await db.RefusedAsync(SiteSettings.Create(BrandingDraft.Default with { FaviconMediaId = Guid.NewGuid() }));

        Assert.Equal(PostgresErrorCodes.ForeignKeyViolation, refused.SqlState);
    }

    [Theory]
    [InlineData("sitesettings", "logo")]
    [InlineData("sitesettings", "favicon")]
    public async Task The_usage_table_accepts_the_new_kind_and_roles_of_the_settings(string kind, string role)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());

        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{asset.Id}', '{kind}', '{Row}', '{role}')");

        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, $"SELECT count(*) FROM media_usages WHERE role = '{role}'"));
    }

    [Fact]
    public async Task The_usage_table_still_refuses_a_kind_or_role_that_is_not_known()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());

        var kind = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{asset.Id}', 'post', '{Row}', 'cover')"));
        var role = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{asset.Id}', 'sitesettings', '{Row}', 'banner')"));

        Assert.Equal("ck_media_usages_kind", Assert.IsType<PostgresException>(kind).ConstraintName);
        Assert.Equal("ck_media_usages_role", Assert.IsType<PostgresException>(role).ConstraintName);
    }

    [Fact]
    public async Task The_old_release_can_still_read_and_write_the_usage_table_on_the_new_schema()
    {
        var db = await OldDatabaseAsync();
        var project = Guid.NewGuid();
        var media = Guid.NewGuid();
        await ExecuteAsync(db, $"INSERT INTO media (id, file_name, storage_key, content_type, size_bytes, width, height, alt_vi, alt_en, uploaded_at, created_at, updated_at) VALUES ('{media}', 'a.jpg', 'media/{media}.webp', 'image/webp', 10, 10, 10, '', '', now(), now(), now())");
        await MigrateAsync(db);

        // The statements of the previous release: its kinds and roles are all still accepted.
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{media}', 'project', '{project}', 'body')");
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{media}', 'sitepage', '{project}', 'cover')");
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{media}', 'profile', '{project}', 'avatar')");

        Assert.Equal(3L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM media_usages"));
    }

    [Fact]
    public async Task The_down_migration_refuses_to_run_while_a_usage_uses_the_new_values_and_then_removes_the_table()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{asset.Id}', 'sitesettings', '{Row}', 'logo')");

        await using (var context = db.NewContext())
        {
            var refused = await Record.ExceptionAsync(() => context.GetService<IMigrator>().MigrateAsync(PreviousMigration));
            Assert.NotNull(refused);
        }

        await ExecuteAsync(db, "DELETE FROM media_usages WHERE used_by_kind = 'sitesettings'");
        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM information_schema.tables WHERE table_name = 'site_settings'"));
    }

    [Fact]
    public async Task The_hand_written_snapshot_matches_the_model_so_there_is_nothing_left_to_migrate()
    {
        var db = await ContentDb.CreateAsync(postgres);

        await using var context = db.NewContext();

        Assert.False(context.Database.HasPendingModelChanges());
        Assert.Empty(await context.Database.GetPendingMigrationsAsync());
    }

    private async Task<ContentDb> OldDatabaseAsync()
    {
        var database = await postgres.CreateDatabaseAsync();
        var db = ContentDb.ForDatabase(database);
        await using var context = db.NewContext();
        await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        return db;
    }

    private static async Task MigrateAsync(ContentDb db)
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
