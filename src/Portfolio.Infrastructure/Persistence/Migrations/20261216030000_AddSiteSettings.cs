using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddSiteSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Check before (u11 plan, step 2): the migration only adds, so the number of rows of the tables it touches or reads is
            // written down to compare afterwards. Nothing is changed or removed.
            migrationBuilder.Sql(@"
CREATE TABLE u11_precheck AS
SELECT (SELECT count(*) FROM media) AS media,
       (SELECT count(*) FROM media_usages) AS media_usages,
       (SELECT count(*) FROM projects) AS projects,
       (SELECT count(*) FROM site_pages) AS site_pages,
       (SELECT count(*) FROM profile) AS profile;");

            migrationBuilder.CreateTable(
                name: "site_settings",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false, defaultValue: 1),
                    site_name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    copyright_text = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    logo_display_mode = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false, defaultValue: "besideName"),
                    public_theme_id = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false, defaultValue: "claude"),
                    admin_theme_id = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false, defaultValue: "claude"),
                    shared_logo_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    shared_logo_dark_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    public_logo_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    public_logo_dark_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    admin_logo_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    admin_logo_dark_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    favicon_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_site_settings", x => x.id);
                    table.CheckConstraint("ck_site_settings_admin_logo_light", "admin_logo_dark_media_id IS NULL OR admin_logo_media_id IS NOT NULL");
                    table.CheckConstraint("ck_site_settings_admin_theme", "admin_theme_id IN ('claude', 'ocean', 'forest', 'violet', 'slate')");
                    table.CheckConstraint("ck_site_settings_logo_display_mode", "logo_display_mode IN ('besideName', 'replacesName')");
                    table.CheckConstraint("ck_site_settings_public_logo_light", "public_logo_dark_media_id IS NULL OR public_logo_media_id IS NOT NULL");
                    table.CheckConstraint("ck_site_settings_public_theme", "public_theme_id IN ('claude', 'ocean', 'forest', 'violet', 'slate')");
                    table.CheckConstraint("ck_site_settings_shared_logo_light", "shared_logo_dark_media_id IS NULL OR shared_logo_media_id IS NOT NULL");
                    table.CheckConstraint("ck_site_settings_single_row", "id = '00000000-0000-0000-0000-000000000011'");
                    table.CheckConstraint("ck_site_settings_version", "version >= 1");
                    table.ForeignKey(
                        name: "fk_site_settings_media_admin_logo_dark_media_id",
                        column: x => x.admin_logo_dark_media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_site_settings_media_admin_logo_media_id",
                        column: x => x.admin_logo_media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_site_settings_media_favicon_media_id",
                        column: x => x.favicon_media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_site_settings_media_public_logo_dark_media_id",
                        column: x => x.public_logo_dark_media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_site_settings_media_public_logo_media_id",
                        column: x => x.public_logo_media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_site_settings_media_shared_logo_dark_media_id",
                        column: x => x.shared_logo_dark_media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_site_settings_media_shared_logo_media_id",
                        column: x => x.shared_logo_media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_site_settings_admin_logo_dark_media_id",
                table: "site_settings",
                column: "admin_logo_dark_media_id");

            migrationBuilder.CreateIndex(
                name: "ix_site_settings_admin_logo_media_id",
                table: "site_settings",
                column: "admin_logo_media_id");

            migrationBuilder.CreateIndex(
                name: "ix_site_settings_favicon_media_id",
                table: "site_settings",
                column: "favicon_media_id");

            migrationBuilder.CreateIndex(
                name: "ix_site_settings_public_logo_dark_media_id",
                table: "site_settings",
                column: "public_logo_dark_media_id");

            migrationBuilder.CreateIndex(
                name: "ix_site_settings_public_logo_media_id",
                table: "site_settings",
                column: "public_logo_media_id");

            migrationBuilder.CreateIndex(
                name: "ix_site_settings_shared_logo_dark_media_id",
                table: "site_settings",
                column: "shared_logo_dark_media_id");

            migrationBuilder.CreateIndex(
                name: "ix_site_settings_shared_logo_media_id",
                table: "site_settings",
                column: "shared_logo_media_id");

            // The two checks of media_usages take the new kind and the two new roles; every old value stays allowed, so the
            // previous release keeps working on this schema (NFR25.1).
            migrationBuilder.DropCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages");

            migrationBuilder.DropCheckConstraint(
                name: "ck_media_usages_role",
                table: "media_usages");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages",
                sql: "used_by_kind IN ('project', 'sitepage', 'profile', 'sitesettings')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_usages_role",
                table: "media_usages",
                sql: "role IN ('cover', 'body', 'avatar', 'logo', 'favicon')");

            // Check after: no row of the tables it reads changed, the new table is empty (the first save creates the row) and the two
            // checks now allow the new values.
            migrationBuilder.Sql(@"
DO $$
DECLARE before_counts u11_precheck%ROWTYPE;
BEGIN
  SELECT * INTO before_counts FROM u11_precheck;
  IF before_counts.media <> (SELECT count(*) FROM media)
     OR before_counts.media_usages <> (SELECT count(*) FROM media_usages)
     OR before_counts.projects <> (SELECT count(*) FROM projects)
     OR before_counts.site_pages <> (SELECT count(*) FROM site_pages)
     OR before_counts.profile <> (SELECT count(*) FROM profile) THEN
    RAISE EXCEPTION 'AddSiteSettings: the number of rows changed';
  END IF;
  IF (SELECT count(*) FROM site_settings) <> 0 THEN
    RAISE EXCEPTION 'AddSiteSettings: the new table is not empty';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_media_usages_kind' AND pg_get_constraintdef(oid) LIKE '%sitesettings%')
     OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_media_usages_role' AND pg_get_constraintdef(oid) LIKE '%favicon%') THEN
    RAISE EXCEPTION 'AddSiteSettings: the checks of media_usages were not widened';
  END IF;
END $$;
DROP TABLE u11_precheck;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // The old checks do not allow the new values: stop when a row still uses them instead of deleting someone's data.
            migrationBuilder.Sql(@"
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM media_usages WHERE used_by_kind = 'sitesettings' OR role IN ('logo', 'favicon')) THEN
    RAISE EXCEPTION 'AddSiteSettings: media_usages still has rows of the branding settings; remove them first';
  END IF;
END $$;");

            migrationBuilder.DropCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages");

            migrationBuilder.DropCheckConstraint(
                name: "ck_media_usages_role",
                table: "media_usages");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages",
                sql: "used_by_kind IN ('project', 'sitepage', 'profile')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_usages_role",
                table: "media_usages",
                sql: "role IN ('cover', 'body', 'avatar')");

            migrationBuilder.DropTable(
                name: "site_settings");
        }
    }
}
