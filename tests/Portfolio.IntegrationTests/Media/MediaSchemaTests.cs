using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Portfolio.Domain.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Media;

/// <summary>The tables of the media library on a real PostgreSQL (BR1, BR3.2, ADR-001, NFR12.1, NFR13.5).</summary>
[Trait("Unit", "u5-media")]
[Collection(PostgresCollection.Name)]
public sealed class MediaSchemaTests(PostgresFixture postgres)
{
    private const string PreviousMigration = "20261211085716_AddContactMessageUnreadIndex";

    [Fact]
    public async Task The_migration_creates_the_tables_the_indexes_and_the_foreign_keys()
    {
        var db = await ContentDb.CreateAsync(postgres);

        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM pg_indexes WHERE indexname = 'ix_media_uploaded_at' AND indexdef LIKE '%uploaded_at DESC%'"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM pg_indexes WHERE indexname = 'ux_media_usages_project'"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM pg_constraint WHERE conname = 'fk_projects_media_cover_media_id' AND confdeltype = 'r'"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM pg_constraint WHERE conname = 'fk_media_usages_media_media_id' AND confdeltype = 'r'"));
        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM information_schema.columns WHERE table_name = 'media' AND column_name = 'public_path'"));
    }

    [Fact]
    public async Task An_asset_round_trips_and_gets_its_public_path_from_its_id()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = MediaData.Asset();
        asset.SetAlt("Mô tả", "Description");
        await db.SaveAsync(asset);

        await using var context = db.NewContext();
        var stored = await context.MediaAssets.SingleAsync();

        Assert.Equal(asset.Id, stored.Id);
        Assert.Equal($"/api/public/media/{asset.Id}.webp", stored.PublicPath);
        Assert.Equal($"media/{asset.Id}.webp", stored.StorageKey);
        Assert.Equal("Mô tả", stored.AltVi);
        Assert.Equal("Description", stored.AltEn);
        Assert.Equal(7, stored.Id.Version);
    }

    [Fact]
    public async Task Timestamps_are_set_by_the_interceptor_and_only_updated_at_moves()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        db.Clock.Advance(TimeSpan.FromMinutes(3));

        await using (var context = db.NewContext())
        {
            var tracked = await context.MediaAssets.SingleAsync();
            tracked.SetAlt("a", "b");
            await context.SaveChangesAsync();
        }

        await using var reader = db.NewContext();
        var stored = await reader.MediaAssets.SingleAsync(item => item.Id == asset.Id);
        Assert.Equal(ContentDb.Start, stored.CreatedAt);
        Assert.Equal(ContentDb.Start.AddMinutes(3), stored.UpdatedAt);
    }

    [Fact]
    public async Task An_image_that_is_used_cannot_be_deleted_and_a_cover_cannot_point_to_nothing()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = MediaData.NewProject("with-cover");
        project.SetCover(asset.Id);
        await db.SaveAllAsync(project, MediaUsage.Create(asset.Id, MediaUsageKinds.Project, project.Id));

        var error = await Record.ExceptionAsync(() => postgres.ExecuteAsAdminAsync($"DELETE FROM media WHERE id = '{asset.Id}'", db.Database.Name));
        Assert.Equal("23503", Assert.IsType<Npgsql.PostgresException>(error).SqlState);

        var dangling = MediaData.NewProject("dangling");
        dangling.SetCover(Guid.CreateVersion7());
        Assert.Equal("23503", (await db.RefusedAsync(dangling)).SqlState);
    }

    [Fact]
    public async Task A_cover_set_on_a_project_blocks_the_delete_even_without_a_usage_row()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var project = MediaData.NewProject("cover-only");
        project.SetCover(asset.Id);
        await db.SaveAsync(project);

        var error = await Record.ExceptionAsync(() => postgres.ExecuteAsAdminAsync($"DELETE FROM media WHERE id = '{asset.Id}'", db.Database.Name));

        Assert.Equal("23503", Assert.IsType<Npgsql.PostgresException>(error).SqlState);
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM media"));
    }

    [Fact]
    public async Task A_project_has_at_most_one_cover_usage()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var first = await db.SaveAsync(MediaData.Asset());
        var second = await db.SaveAsync(MediaData.Asset());
        var project = await db.SaveAsync(MediaData.NewProject("one-cover"));
        await db.SaveAsync(MediaUsage.Create(first.Id, MediaUsageKinds.Project, project.Id));

        var refused = await db.RefusedAsync(MediaUsage.Create(second.Id, MediaUsageKinds.Project, project.Id));

        Assert.Equal("23505", refused.SqlState);
    }

    [Fact]
    public async Task The_same_image_can_be_the_cover_of_two_projects_but_not_twice_for_one()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        var one = await db.SaveAsync(MediaData.NewProject("p-one"));
        var two = await db.SaveAsync(MediaData.NewProject("p-two"));
        await db.SaveAsync(MediaUsage.Create(asset.Id, MediaUsageKinds.Project, one.Id));
        await db.SaveAsync(MediaUsage.Create(asset.Id, MediaUsageKinds.Project, two.Id));

        var duplicate = await db.RefusedAsync(MediaUsage.Create(asset.Id, MediaUsageKinds.Project, two.Id));

        Assert.Equal("23505", duplicate.SqlState);
    }

    [Fact]
    public async Task The_database_refuses_a_content_type_other_than_webp_and_a_size_of_zero()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());

        var wrongType = await Record.ExceptionAsync(() => postgres.ExecuteAsAdminAsync(
            $"UPDATE media SET content_type = 'image/png' WHERE id = '{asset.Id}'", db.Database.Name));
        var wrongSize = await Record.ExceptionAsync(() => postgres.ExecuteAsAdminAsync(
            $"UPDATE media SET size_bytes = 0 WHERE id = '{asset.Id}'", db.Database.Name));

        Assert.NotNull(wrongType);
        Assert.NotNull(wrongSize);
    }

    [Fact]
    public async Task Existing_cover_ids_without_an_image_are_cleared_so_the_key_can_be_added()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        // At the old schema no foreign key exists, so a project can carry any cover id (as the seed data could).
        // Raw SQL: the current model has columns the old schema does not.
        await postgres.ExecuteAsAdminAsync(
            "INSERT INTO projects (id, slug, status, title_vi, title_en, metrics, tags, featured, cover_media_id, version, created_at, updated_at) "
            + $"VALUES ('{Guid.CreateVersion7()}', 'old-cover', 'draft', 'a', 'b', '[]', '[]', false, '{Guid.CreateVersion7()}', 1, now(), now())",
            db.Database.Name);

        await using (var context = db.NewContext())
        {
            await context.Database.MigrateAsync();
        }

        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM projects WHERE cover_media_id IS NOT NULL"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM projects"));
    }

    [Fact]
    public async Task Going_back_one_migration_drops_the_media_tables_and_keeps_the_projects()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(MediaData.NewProject("stays"));

        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM information_schema.tables WHERE table_name IN ('media', 'media_usages')"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM projects"));
    }

    [Fact]
    public async Task The_list_is_read_newest_first_through_the_index_order()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var older = await db.SaveAsync(MediaData.Asset(ContentDb.Start.AddMinutes(-5)));
        var newer = await db.SaveAsync(MediaData.Asset(ContentDb.Start));

        await using var context = db.NewContext();
        var ids = await context.MediaAssets
            .OrderByDescending(item => item.UploadedAt).ThenBy(item => item.Id)
            .Select(item => item.Id).ToListAsync();

        Assert.Equal([newer.Id, older.Id], ids);
    }
}
