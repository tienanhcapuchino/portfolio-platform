using System.Net;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using Portfolio.Application.Media;
using Portfolio.Domain.Branding;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Media;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Media;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Branding.Persistence;

/// <summary>NFR25.2: the way back from the migration AddSiteSettings. An image in use is protected before it, and the public read of the earlier release is the same after it.</summary>
[Trait("Unit", "u11-site-branding")]
[Collection(PostgresCollection.Name)]
public sealed class BrandingRollbackTests(PostgresFixture postgres)
{
    private const string PreviousMigration = "20261213123231_AddAdminContent";

    [Fact]
    public async Task An_image_in_use_cannot_be_deleted_before_the_way_back_and_the_public_content_is_the_same_after_it()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));
        var logo = await db.SaveAsync(MediaData.Asset());
        await using (var context = db.NewContext())
        {
            // The branding save of U11 uses the image: the library refuses to delete it.
            context.Add(SiteSettings.Create(BrandingDraft.Default with { SharedLogo = new LogoIds(logo.Id, null) }));
            context.MediaUsages.Add(MediaUsage.Create(logo.Id, MediaUsageKinds.SiteSettings, SiteSettings.SingletonId, MediaUsageRoles.Logo));
            await context.SaveChangesAsync();
        }

        await using (var context = db.NewContext())
        {
            var refused = await new MediaRepository(context).DeleteAsync(logo.Id, CancellationToken.None);
            Assert.Equal(MediaDeleteStatus.InUse, refused.Status);
        }

        var before = await PublicProfileAsync(db);

        // The way back: the settings go, then the migration goes down (it refuses while a usage row has the new values).
        await ExecuteAsync(db, "DELETE FROM media_usages WHERE used_by_kind = 'sitesettings'");
        await ExecuteAsync(db, "DELETE FROM site_settings");
        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        // Going down to PreviousMigration also removes the later column experiences.hide_dates, which this test is not about: put it back so the API (current code) can still read the table.
        await ExecuteAsync(db, "ALTER TABLE experiences ADD COLUMN hide_dates boolean NOT NULL DEFAULT false");

        // The same for the columns of U15 (AddPublicSiteV2), which the way back to this migration also removed.
        await ExecuteAsync(
            db,
            """
            ALTER TABLE profile ADD COLUMN statement_vi varchar(200), ADD COLUMN statement_en varchar(200), ADD COLUMN hobbies jsonb NOT NULL DEFAULT '[]'::jsonb, ADD COLUMN showcase jsonb;
            ALTER TABLE projects ADD COLUMN case_title_vi varchar(160), ADD COLUMN case_title_en varchar(160), ADD COLUMN case_lead_vi varchar(500),
                ADD COLUMN case_lead_en varchar(500), ADD COLUMN place_vi varchar(80), ADD COLUMN place_en varchar(80),
                ADD COLUMN start_month date, ADD COLUMN end_month date, ADD COLUMN flow_scenario jsonb, ADD COLUMN showcase jsonb;
            """);

        Assert.Equal(0L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM information_schema.tables WHERE table_name = 'site_settings'"));
        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, $"SELECT count(*) FROM media WHERE id = '{logo.Id}'"));
        Assert.Equal(before, await PublicProfileAsync(db));
    }

    [Fact]
    public async Task After_the_way_back_the_statements_of_the_earlier_release_on_the_usage_table_work_and_the_new_values_are_refused()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var asset = await db.SaveAsync(MediaData.Asset());
        await using (var context = db.NewContext())
        {
            await context.GetService<IMigrator>().MigrateAsync(PreviousMigration);
        }

        await ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{asset.Id}', 'project', '{Guid.NewGuid()}', 'cover')");
        var refused = await Record.ExceptionAsync(() => ExecuteAsync(db, $"INSERT INTO media_usages (media_id, used_by_kind, used_by_id, role) VALUES ('{asset.Id}', 'sitesettings', '{Guid.NewGuid()}', 'logo')"));

        Assert.Equal(1L, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM media_usages"));
        Assert.Equal("ck_media_usages_kind", Assert.IsType<PostgresException>(refused).ConstraintName);
    }

    /// <summary>The public profile as the earlier release serves it: it does not touch the branding table.</summary>
    private static async Task<string> PublicProfileAsync(ContentDb db)
    {
        await using var factory = new ApiFactory { Clock = db.Clock };
        factory.Settings["ConnectionStrings:Portfolio"] = db.Database.ConnectionString;
        var response = await factory.CreateClient().GetAsync("/api/public/profile?lang=en");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("Nguyen Van A", body, StringComparison.Ordinal);
        return body;
    }

    private static async Task ExecuteAsync(ContentDb db, string sql)
    {
        await using var connection = new NpgsqlConnection(db.Database.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }
}
