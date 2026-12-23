using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPublicSiteV2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_site_settings_admin_theme",
                table: "site_settings");

            migrationBuilder.DropCheckConstraint(
                name: "ck_site_settings_public_theme",
                table: "site_settings");

            migrationBuilder.DropCheckConstraint(
                name: "ck_experiences_kind",
                table: "experiences");

            migrationBuilder.AlterColumn<string>(
                name: "public_theme_id",
                table: "site_settings",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "workshop",
                oldClrType: typeof(string),
                oldType: "character varying(16)",
                oldMaxLength: 16,
                oldDefaultValue: "claude");

            migrationBuilder.AlterColumn<string>(
                name: "admin_theme_id",
                table: "site_settings",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "workshop",
                oldClrType: typeof(string),
                oldType: "character varying(16)",
                oldMaxLength: 16,
                oldDefaultValue: "claude");

            migrationBuilder.AddColumn<string>(
                name: "showcase",
                table: "projects",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "showcase",
                table: "profile",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "closing_text_en",
                table: "site_settings",
                type: "character varying(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "closing_text_vi",
                table: "site_settings",
                type: "character varying(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "closing_title_en",
                table: "site_settings",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "closing_title_vi",
                table: "site_settings",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "case_lead_en",
                table: "projects",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "case_lead_vi",
                table: "projects",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "case_title_en",
                table: "projects",
                type: "character varying(160)",
                maxLength: 160,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "case_title_vi",
                table: "projects",
                type: "character varying(160)",
                maxLength: 160,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "end_month",
                table: "projects",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "flow_scenario",
                table: "projects",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "place_en",
                table: "projects",
                type: "character varying(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "place_vi",
                table: "projects",
                type: "character varying(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "start_month",
                table: "projects",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "hobbies",
                table: "profile",
                type: "jsonb",
                nullable: false,
                defaultValueSql: "'[]'::jsonb");

            migrationBuilder.AddColumn<string>(
                name: "statement_en",
                table: "profile",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "statement_vi",
                table: "profile",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            // The old codes become the new ones (ADR-0044); a code that is not one of the five (it cannot exist while the old check
            // stands) becomes the default theme. Runs between dropping the old check and adding the new one.
            migrationBuilder.Sql(
                """
                UPDATE site_settings SET
                    public_theme_id = CASE public_theme_id
                        WHEN 'claude' THEN 'workshop' WHEN 'ocean' THEN 'blueprint' WHEN 'forest' THEN 'verdigris'
                        WHEN 'violet' THEN 'arc' WHEN 'slate' THEN 'safety' ELSE 'workshop' END,
                    admin_theme_id = CASE admin_theme_id
                        WHEN 'claude' THEN 'workshop' WHEN 'ocean' THEN 'blueprint' WHEN 'forest' THEN 'verdigris'
                        WHEN 'violet' THEN 'arc' WHEN 'slate' THEN 'safety' ELSE 'workshop' END;
                """);

            migrationBuilder.AddCheckConstraint(
                name: "ck_site_settings_admin_theme",
                table: "site_settings",
                sql: "admin_theme_id IN ('workshop', 'safety', 'blueprint', 'verdigris', 'arc')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_site_settings_public_theme",
                table: "site_settings",
                sql: "public_theme_id IN ('workshop', 'safety', 'blueprint', 'verdigris', 'arc')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_experiences_kind",
                table: "experiences",
                sql: "kind IN ('work', 'education', 'freelance')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "showcase",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "showcase",
                table: "profile");

            migrationBuilder.DropCheckConstraint(
                name: "ck_site_settings_admin_theme",
                table: "site_settings");

            migrationBuilder.DropCheckConstraint(
                name: "ck_site_settings_public_theme",
                table: "site_settings");

            migrationBuilder.DropCheckConstraint(
                name: "ck_experiences_kind",
                table: "experiences");

            migrationBuilder.DropColumn(
                name: "closing_text_en",
                table: "site_settings");

            migrationBuilder.DropColumn(
                name: "closing_text_vi",
                table: "site_settings");

            migrationBuilder.DropColumn(
                name: "closing_title_en",
                table: "site_settings");

            migrationBuilder.DropColumn(
                name: "closing_title_vi",
                table: "site_settings");

            migrationBuilder.DropColumn(
                name: "case_lead_en",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "case_lead_vi",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "case_title_en",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "case_title_vi",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "end_month",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "flow_scenario",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "place_en",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "place_vi",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "start_month",
                table: "projects");

            migrationBuilder.DropColumn(
                name: "hobbies",
                table: "profile");

            migrationBuilder.DropColumn(
                name: "statement_en",
                table: "profile");

            migrationBuilder.DropColumn(
                name: "statement_vi",
                table: "profile");

            migrationBuilder.AlterColumn<string>(
                name: "public_theme_id",
                table: "site_settings",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "claude",
                oldClrType: typeof(string),
                oldType: "character varying(16)",
                oldMaxLength: 16,
                oldDefaultValue: "workshop");

            migrationBuilder.AlterColumn<string>(
                name: "admin_theme_id",
                table: "site_settings",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "claude",
                oldClrType: typeof(string),
                oldType: "character varying(16)",
                oldMaxLength: 16,
                oldDefaultValue: "workshop");

            // Back to the old codes; the lane "freelance" did not exist before, so its entries become work.
            migrationBuilder.Sql(
                """
                UPDATE site_settings SET
                    public_theme_id = CASE public_theme_id
                        WHEN 'workshop' THEN 'claude' WHEN 'blueprint' THEN 'ocean' WHEN 'verdigris' THEN 'forest'
                        WHEN 'arc' THEN 'violet' WHEN 'safety' THEN 'slate' ELSE 'claude' END,
                    admin_theme_id = CASE admin_theme_id
                        WHEN 'workshop' THEN 'claude' WHEN 'blueprint' THEN 'ocean' WHEN 'verdigris' THEN 'forest'
                        WHEN 'arc' THEN 'violet' WHEN 'safety' THEN 'slate' ELSE 'claude' END;
                UPDATE experiences SET kind = 'work' WHERE kind = 'freelance';
                """);

            migrationBuilder.AddCheckConstraint(
                name: "ck_site_settings_admin_theme",
                table: "site_settings",
                sql: "admin_theme_id IN ('claude', 'ocean', 'forest', 'violet', 'slate')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_site_settings_public_theme",
                table: "site_settings",
                sql: "public_theme_id IN ('claude', 'ocean', 'forest', 'violet', 'slate')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_experiences_kind",
                table: "experiences",
                sql: "kind IN ('work', 'education')");
        }
    }
}
