using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddAdminContent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Check before (u6 plan, step 2): the stored text fits the new limits (title 120, project summary 300) and the
            // number of rows and of (item, language) pairs shown on the site is written down to compare afterwards. Nothing is cut.
            migrationBuilder.Sql(@"
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM projects WHERE char_length(title_vi) > 120 OR char_length(title_en) > 120
                                           OR char_length(summary_vi) > 300 OR char_length(summary_en) > 300)
     OR EXISTS (SELECT 1 FROM site_pages WHERE char_length(title_vi) > 120 OR char_length(title_en) > 120) THEN
    RAISE EXCEPTION 'AddAdminContent: a stored title is longer than 120 or a project summary longer than 300 characters; shorten it first';
  END IF;
END $$;

CREATE TABLE u6_precheck AS
SELECT (SELECT count(*) FROM projects) AS projects,
       (SELECT count(*) FROM site_pages) AS site_pages,
       (SELECT count(*) FROM media_usages) AS media_usages,
       (SELECT count(*) FROM projects WHERE deleted_at IS NULL AND (status = 'published' OR (status = 'scheduled' AND scheduled_at <= now())) AND title_vi IS NOT NULL AND body_vi IS NOT NULL)
       + (SELECT count(*) FROM projects WHERE deleted_at IS NULL AND (status = 'published' OR (status = 'scheduled' AND scheduled_at <= now())) AND title_en IS NOT NULL AND body_en IS NOT NULL) AS shown_projects,
       (SELECT count(*) FROM site_pages WHERE (status = 'published' OR (status = 'scheduled' AND scheduled_at <= now())) AND title_vi IS NOT NULL AND body_vi IS NOT NULL)
       + (SELECT count(*) FROM site_pages WHERE (status = 'published' OR (status = 'scheduled' AND scheduled_at <= now())) AND title_en IS NOT NULL AND body_en IS NOT NULL) AS shown_pages;");

            migrationBuilder.DropPrimaryKey(
                name: "pk_media_usages",
                table: "media_usages");

            migrationBuilder.DropIndex(
                name: "ux_media_usages_project",
                table: "media_usages");

            migrationBuilder.DropCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "en_first_published_at",
                table: "site_pages",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "en_visible",
                table: "site_pages",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValueSql: "'draft'");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "vi_first_published_at",
                table: "site_pages",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "vi_visible",
                table: "site_pages",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValueSql: "'draft'");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "en_first_published_at",
                table: "projects",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "en_visible",
                table: "projects",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValueSql: "'draft'");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "vi_first_published_at",
                table: "projects",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "vi_visible",
                table: "projects",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValueSql: "'draft'");

            migrationBuilder.AddColumn<string>(
                name: "role",
                table: "media_usages",
                type: "character varying(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "cover");

            migrationBuilder.AddPrimaryKey(
                name: "pk_media_usages",
                table: "media_usages",
                columns: new[] { "media_id", "used_by_kind", "used_by_id", "role" });

            migrationBuilder.CreateIndex(
                name: "ix_skills_display_order_id",
                table: "skills",
                columns: new[] { "display_order", "id" });

            // Move the old general status into the status of each language: a language is shown when the item was shown and the
            // language has a title and a body; its first publication instant is the old published_at (or scheduled_at of an item
            // whose time has come), which also locks the slug (BR14.6). Rows of media_usages already have role = 'cover'.
            foreach (var table in new[] { "projects", "site_pages" })
            {
                migrationBuilder.Sql($@"
UPDATE {table} SET
  vi_visible = CASE WHEN (status = 'published' OR (status = 'scheduled' AND scheduled_at <= now())) AND title_vi IS NOT NULL AND body_vi IS NOT NULL THEN 'published' ELSE 'draft' END,
  en_visible = CASE WHEN (status = 'published' OR (status = 'scheduled' AND scheduled_at <= now())) AND title_en IS NOT NULL AND body_en IS NOT NULL THEN 'published' ELSE 'draft' END,
  vi_first_published_at = CASE WHEN title_vi IS NOT NULL AND body_vi IS NOT NULL THEN COALESCE(published_at, CASE WHEN status = 'scheduled' AND scheduled_at <= now() THEN scheduled_at END) END,
  en_first_published_at = CASE WHEN title_en IS NOT NULL AND body_en IS NOT NULL THEN COALESCE(published_at, CASE WHEN status = 'scheduled' AND scheduled_at <= now() THEN scheduled_at END) END;");
            }

            // Check after: the same number of rows, and the same (item, language) pairs are shown.
            migrationBuilder.Sql(@"
DO $$
DECLARE before_counts u6_precheck%ROWTYPE;
BEGIN
  SELECT * INTO before_counts FROM u6_precheck;
  IF before_counts.projects <> (SELECT count(*) FROM projects)
     OR before_counts.site_pages <> (SELECT count(*) FROM site_pages)
     OR before_counts.media_usages <> (SELECT count(*) FROM media_usages) THEN
    RAISE EXCEPTION 'AddAdminContent: the number of rows changed';
  END IF;
  IF before_counts.shown_projects <> (SELECT count(*) FROM projects WHERE deleted_at IS NULL AND vi_visible = 'published')
                                    + (SELECT count(*) FROM projects WHERE deleted_at IS NULL AND en_visible = 'published')
     OR before_counts.shown_pages <> (SELECT count(*) FROM site_pages WHERE vi_visible = 'published')
                                    + (SELECT count(*) FROM site_pages WHERE en_visible = 'published') THEN
    RAISE EXCEPTION 'AddAdminContent: the set of items shown on the site changed';
  END IF;
END $$;
DROP TABLE u6_precheck;");

            migrationBuilder.AddCheckConstraint(
                name: "ck_site_pages_en_visible",
                table: "site_pages",
                sql: "en_visible IN ('draft', 'published')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_site_pages_vi_visible",
                table: "site_pages",
                sql: "vi_visible IN ('draft', 'published')");

            migrationBuilder.CreateIndex(
                name: "ix_projects_updated_at_id",
                table: "projects",
                columns: new[] { "updated_at", "id" },
                descending: new bool[0]);

            migrationBuilder.AddCheckConstraint(
                name: "ck_projects_en_visible",
                table: "projects",
                sql: "en_visible IN ('draft', 'published')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_projects_vi_visible",
                table: "projects",
                sql: "vi_visible IN ('draft', 'published')");

            migrationBuilder.CreateIndex(
                name: "ux_media_usages_project",
                table: "media_usages",
                columns: new[] { "used_by_kind", "used_by_id" },
                unique: true,
                filter: "role = 'cover'");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages",
                sql: "used_by_kind IN ('project', 'sitepage', 'profile')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_usages_role",
                table: "media_usages",
                sql: "role IN ('cover', 'body', 'avatar')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_skills_display_order_id",
                table: "skills");

            migrationBuilder.DropCheckConstraint(
                name: "ck_site_pages_en_visible",
                table: "site_pages");

            migrationBuilder.DropCheckConstraint(
                name: "ck_site_pages_vi_visible",
                table: "site_pages");

            migrationBuilder.DropIndex(
                name: "ix_projects_updated_at_id",
                table: "projects");

            migrationBuilder.DropCheckConstraint(
                name: "ck_projects_en_visible",
                table: "projects");

            migrationBuilder.DropCheckConstraint(
                name: "ck_projects_vi_visible",
                table: "projects");

            migrationBuilder.DropPrimaryKey(
                name: "pk_media_usages",
                table: "media_usages");

            migrationBuilder.DropIndex(
                name: "ux_media_usages_project",
                table: "media_usages");

            migrationBuilder.DropCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages");

            migrationBuilder.DropCheckConstraint(
                name: "ck_media_usages_role",
                table: "media_usages");

            migrationBuilder.DropColumn(
                name: "en_first_published_at",
                table: "site_pages");

            migrationBuilder.DropColumn(
                name: "en_visible",
                table: "site_pages");

            migrationBuilder.DropColumn(
                name: "vi_first_published_at",
                table: "site_pages");

            migrationBuilder.DropColumn(
                name: "vi_visible",
                table: "site_pages");

            migrationBuilder.DropColumn(
                name: "en_first_published_at",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "en_visible",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "vi_first_published_at",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "vi_visible",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "role",
                table: "media_usages");

            migrationBuilder.AddPrimaryKey(
                name: "pk_media_usages",
                table: "media_usages",
                columns: new[] { "media_id", "used_by_kind", "used_by_id" });

            migrationBuilder.CreateIndex(
                name: "ux_media_usages_project",
                table: "media_usages",
                columns: new[] { "used_by_kind", "used_by_id" },
                unique: true,
                filter: "used_by_kind = 'project'");

            migrationBuilder.AddCheckConstraint(
                name: "ck_media_usages_kind",
                table: "media_usages",
                sql: "used_by_kind IN ('project')");
        }
    }
}
