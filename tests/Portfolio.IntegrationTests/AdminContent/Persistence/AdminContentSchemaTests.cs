using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.AdminContent.Persistence;

/// <summary>The migration AddAdminContent on a real PostgreSQL: data move, constraints and backward compatibility (BR14.6, NFR12.1).</summary>
[Trait("Unit", "u6-admin-content")]
[Collection(PostgresCollection.Name)]
public sealed class AdminContentSchemaTests(PostgresFixture postgres)
{
    private const string PreviousMigration = "20261212111946_AddMedia";
    private const string Columns =
        "id, slug, status, scheduled_at, published_at, title_vi, title_en, summary_vi, summary_en, body_vi, body_en, metrics, tags, featured, version, created_at, updated_at";

    [Fact]
    public async Task The_migration_moves_the_old_status_into_each_language_and_keeps_the_shown_set()
    {
        var db = await OldDatabaseAsync();
        var published = Guid.NewGuid();
        var viOnly = Guid.NewGuid();
        var draftThatWasPublic = Guid.NewGuid();
        await InsertProjectAsync(db, published, "both-languages", "published", "'2026-12-01T00:00:00Z'", "'Tiêu đề'", "'Title'");
        await InsertProjectAsync(db, viOnly, "vi-only", "published", "'2026-12-02T00:00:00Z'", "'Tiêu đề'", "NULL");
        await InsertProjectAsync(db, draftThatWasPublic, "was-public", "draft", "'2026-11-01T00:00:00Z'", "'Tiêu đề'", "'Title'");

        await MigrateAsync(db);

        await using var context = db.NewContext();
        var all = await context.Projects.AsNoTracking().ToDictionaryAsync(project => project.Id);
        Assert.Equal(LanguageVisibility.Published, all[published].Publication.ViVisible);
        Assert.Equal(LanguageVisibility.Published, all[published].Publication.EnVisible);
        Assert.Equal(LanguageVisibility.Published, all[viOnly].Publication.ViVisible);
        Assert.Equal(LanguageVisibility.Draft, all[viOnly].Publication.EnVisible);
        Assert.Null(all[viOnly].Publication.EnFirstPublishedAt);
        Assert.Equal(new DateTimeOffset(2026, 12, 2, 0, 0, 0, TimeSpan.Zero), all[viOnly].Publication.ViFirstPublishedAt);
        Assert.Equal(LanguageVisibility.Draft, all[draftThatWasPublic].Publication.ViVisible);
        Assert.True(all[draftThatWasPublic].SlugLocked);
    }

    [Fact]
    public async Task A_row_of_the_old_usage_table_becomes_a_cover_and_the_old_release_can_still_write()
    {
        var db = await OldDatabaseAsync();
        var project = Guid.NewGuid();
        var media = Guid.NewGuid();
        await InsertProjectAsync(db, project, "with-cover", "draft", "NULL", "'Tiêu đề'", "'Title'");
        await ExecuteAsync(db, $"INSERT INTO media (id, file_name, storage_key, content_type, size_bytes, width, height, alt_vi, alt_en, uploaded_at, created_at, updated_at) VALUES ('{media}', 'a.jpg', 'media/{media}.webp', 'image/webp', 10, 10, 10, '', '', now(), now(), now())");
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id) VALUES ('{media}', 'project', '{project}')");

        await MigrateAsync(db);

        Assert.Equal("cover", await postgres.ScalarAsync<string>(db.Database.Name, "SELECT role FROM media_usages"));
        // The previous release does not know the new columns: its insert still works and gets the defaults.
        var again = Guid.NewGuid();
        await InsertProjectAsync(db, again, "old-release-insert", "draft", "NULL", "'Tiêu đề'", "'Title'");
        Assert.Equal("draft", await postgres.ScalarAsync<string>(db.Database.Name, $"SELECT vi_visible FROM projects WHERE id = '{again}'"));
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id) VALUES ('{media}', 'project', '{again}')");
    }

    [Fact]
    public async Task The_old_release_can_replace_a_cover_on_the_rebuilt_key_of_the_usage_table()
    {
        var db = await OldDatabaseAsync();
        var project = Guid.NewGuid();
        var first = Guid.NewGuid();
        var second = Guid.NewGuid();
        await InsertProjectAsync(db, project, "swap-cover", "draft", "NULL", "'Tiêu đề'", "'Title'");
        foreach (var media in new[] { first, second })
        {
            await ExecuteAsync(db, $"INSERT INTO media (id, file_name, storage_key, content_type, size_bytes, width, height, alt_vi, alt_en, uploaded_at, created_at, updated_at) VALUES ('{media}', 'a.jpg', 'media/{media}.webp', 'image/webp', 10, 10, 10, '', '', now(), now(), now())");
        }
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id) VALUES ('{first}', 'project', '{project}')");

        await MigrateAsync(db);

        // The previous release swaps a cover the way U5 did: delete every usage of the project, then insert one without a role.
        await ExecuteAsync(db, $"DELETE FROM media_usages WHERE used_by_kind = 'project' AND used_by_id = '{project}'");
        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id) VALUES ('{second}', 'project', '{project}')");

        Assert.Equal(1, await postgres.ScalarAsync<long>(db.Database.Name, $"SELECT count(*) FROM media_usages WHERE used_by_id = '{project}'"));
        Assert.Equal("cover", await postgres.ScalarAsync<string>(db.Database.Name, $"SELECT role FROM media_usages WHERE used_by_id = '{project}'"));
        Assert.Equal(second.ToString(), await postgres.ScalarAsync<string>(db.Database.Name, $"SELECT media_id::text FROM media_usages WHERE used_by_id = '{project}'"));
    }

    [Fact]
    public async Task One_cover_per_item_is_enforced_but_body_rows_are_not_limited()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await db.SaveAsync(MediaData.NewProject("usage-rules"));
        var first = await db.SaveAsync(MediaData.Asset());
        var second = await db.SaveAsync(MediaData.Asset());

        await db.SaveAllAsync(
            MediaUsage.Create(first.Id, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Cover),
            MediaUsage.Create(first.Id, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Body),
            MediaUsage.Create(second.Id, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Body));

        var secondCover = await db.RefusedAsync(MediaUsage.Create(second.Id, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Cover));
        Assert.Equal("23505", secondCover.SqlState);
        var sameRow = await db.RefusedAsync(MediaUsage.Create(first.Id, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Body));
        Assert.Equal("23505", sameRow.SqlState);
    }

    [Fact]
    public async Task A_page_and_the_profile_can_use_images_and_an_unknown_kind_is_refused_by_the_database()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        await db.SaveAllAsync(
            MediaUsage.Create(asset.Id, MediaUsageKinds.SitePage, Guid.NewGuid(), MediaUsageRoles.Body),
            MediaUsage.Create(asset.Id, MediaUsageKinds.Profile, Guid.NewGuid(), MediaUsageRoles.Avatar));

        var error = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{asset.Id}', 'post', '{Guid.NewGuid()}', 'cover')"));

        Assert.Equal("23514", Assert.IsType<PostgresException>(error).SqlState);
    }

    [Fact]
    public async Task The_status_columns_only_take_draft_or_published_and_the_interceptor_sets_updated_at()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = await db.SaveAsync(Project.Create(ContentDb.ProjectDraft("stamped", PublicationState.Draft)));
        var badState = await Record.ExceptionAsync(() => ExecuteAsync(db, $"UPDATE projects SET vi_visible = 'scheduled' WHERE id = '{project.Id}'"));
        Assert.Equal("23514", Assert.IsType<PostgresException>(badState).SqlState);

        db.Clock.Advance(TimeSpan.FromMinutes(5));
        await using (var context = db.NewContext())
        {
            var tracked = await context.Projects.SingleAsync();
            tracked.Publish([ContentLanguage.Vi], db.Clock.GetUtcNow());
            await context.SaveChangesAsync();
        }

        await using var read = db.NewContext();
        var stored = await read.Projects.AsNoTracking().SingleAsync();
        Assert.Equal(db.Clock.GetUtcNow(), stored.UpdatedAt);
        Assert.Equal(2, stored.Version);
        Assert.Equal(LanguageVisibility.Published, stored.Publication.ViVisible);
        Assert.Equal(PublicationStatus.Published, stored.Status);
    }

    [Fact]
    public async Task The_check_before_refuses_a_title_over_the_new_limit_and_changes_nothing()
    {
        var db = await OldDatabaseAsync();
        var longTitle = new string('a', 130);
        await InsertProjectAsync(db, Guid.NewGuid(), "too-long", "draft", "NULL", $"'{longTitle}'", "'Title'");

        var error = await Record.ExceptionAsync(() => MigrateAsync(db));

        Assert.Contains("120", Assert.IsType<PostgresException>(error).MessageText, StringComparison.Ordinal);
        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'vi_visible'"));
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

    private static Task InsertProjectAsync(ContentDb db, Guid id, string slug, string status, string publishedAt, string titleVi, string titleEn) =>
        ExecuteAsync(db, $"INSERT INTO projects ({Columns}) VALUES ('{id}', '{slug}', '{status}', NULL, {publishedAt}, {titleVi}, {titleEn}, 'Tóm tắt', 'Summary', 'Nội dung', {(titleEn == "NULL" ? "NULL" : "'Body'")}, '[]', '[]', false, 1, now(), now())");

    private static async Task ExecuteAsync(ContentDb db, string sql)
    {
        await using var connection = new NpgsqlConnection(db.Database.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }
}
