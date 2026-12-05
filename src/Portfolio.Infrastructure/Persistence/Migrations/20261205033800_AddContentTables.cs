using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddContentTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "experiences",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    kind = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    start_month = table.Column<DateOnly>(type: "date", nullable: false),
                    end_month = table.Column<DateOnly>(type: "date", nullable: true),
                    achievements = table.Column<string>(type: "jsonb", nullable: false),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    description_en = table.Column<string>(type: "character varying(5000)", maxLength: 5000, nullable: true),
                    description_vi = table.Column<string>(type: "character varying(5000)", maxLength: 5000, nullable: true),
                    organization_en = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    organization_vi = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    role_en = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    role_vi = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_experiences", x => x.id);
                    table.CheckConstraint("ck_experiences_kind", "kind IN ('work', 'education')");
                    table.CheckConstraint("ck_experiences_text_not_blank", "(organization_vi IS NULL OR organization_vi ~ '[^[:space:]]') AND (organization_en IS NULL OR organization_en ~ '[^[:space:]]') AND (role_vi IS NULL OR role_vi ~ '[^[:space:]]') AND (role_en IS NULL OR role_en ~ '[^[:space:]]') AND (description_vi IS NULL OR description_vi ~ '[^[:space:]]') AND (description_en IS NULL OR description_en ~ '[^[:space:]]')");
                });

            migrationBuilder.CreateTable(
                name: "posts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tags = table.Column<string>(type: "jsonb", nullable: false),
                    cover_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    body_en = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: true),
                    body_vi = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: true),
                    excerpt_en = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    excerpt_vi = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    title_en = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    title_vi = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false, collation: "C"),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    scheduled_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    published_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_posts", x => x.id);
                    table.CheckConstraint("ck_posts_published_at", "status <> 'published' OR published_at IS NOT NULL");
                    table.CheckConstraint("ck_posts_scheduled_at", "status <> 'scheduled' OR scheduled_at IS NOT NULL");
                    table.CheckConstraint("ck_posts_status", "status IN ('draft', 'scheduled', 'published')");
                    table.CheckConstraint("ck_posts_text_not_blank", "(title_vi IS NULL OR title_vi ~ '[^[:space:]]') AND (title_en IS NULL OR title_en ~ '[^[:space:]]') AND (excerpt_vi IS NULL OR excerpt_vi ~ '[^[:space:]]') AND (excerpt_en IS NULL OR excerpt_en ~ '[^[:space:]]') AND (body_vi IS NULL OR body_vi ~ '[^[:space:]]') AND (body_en IS NULL OR body_en ~ '[^[:space:]]')");
                });

            migrationBuilder.CreateTable(
                name: "profile",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    links = table.Column<string>(type: "jsonb", nullable: false),
                    avatar_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    full_name_en = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    full_name_vi = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                    headline_en = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    headline_vi = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    summary_en = table.Column<string>(type: "character varying(5000)", maxLength: 5000, nullable: true),
                    summary_vi = table.Column<string>(type: "character varying(5000)", maxLength: 5000, nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_profile", x => x.id);
                    table.CheckConstraint("ck_profile_text_not_blank", "(full_name_vi IS NULL OR full_name_vi ~ '[^[:space:]]') AND (full_name_en IS NULL OR full_name_en ~ '[^[:space:]]') AND (headline_vi IS NULL OR headline_vi ~ '[^[:space:]]') AND (headline_en IS NULL OR headline_en ~ '[^[:space:]]') AND (summary_vi IS NULL OR summary_vi ~ '[^[:space:]]') AND (summary_en IS NULL OR summary_en ~ '[^[:space:]]')");
                });

            migrationBuilder.CreateTable(
                name: "projects",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    metrics = table.Column<string>(type: "jsonb", nullable: false),
                    tags = table.Column<string>(type: "jsonb", nullable: false),
                    featured = table.Column<bool>(type: "boolean", nullable: false),
                    repository_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    demo_url = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    cover_media_id = table.Column<Guid>(type: "uuid", nullable: true),
                    deleted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    body_en = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: true),
                    body_vi = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: true),
                    architecture_en = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    architecture_vi = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    measured_results_en = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    measured_results_vi = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    scale_en = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    scale_vi = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    trade_offs_en = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    trade_offs_vi = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    summary_en = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    summary_vi = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    title_en = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    title_vi = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false, collation: "C"),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    scheduled_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    published_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_projects", x => x.id);
                    table.CheckConstraint("ck_projects_published_at", "status <> 'published' OR published_at IS NOT NULL");
                    table.CheckConstraint("ck_projects_scheduled_at", "status <> 'scheduled' OR scheduled_at IS NOT NULL");
                    table.CheckConstraint("ck_projects_status", "status IN ('draft', 'scheduled', 'published')");
                    table.CheckConstraint("ck_projects_text_not_blank", "(title_vi IS NULL OR title_vi ~ '[^[:space:]]') AND (title_en IS NULL OR title_en ~ '[^[:space:]]') AND (summary_vi IS NULL OR summary_vi ~ '[^[:space:]]') AND (summary_en IS NULL OR summary_en ~ '[^[:space:]]') AND (body_vi IS NULL OR body_vi ~ '[^[:space:]]') AND (body_en IS NULL OR body_en ~ '[^[:space:]]') AND (scale_vi IS NULL OR scale_vi ~ '[^[:space:]]') AND (scale_en IS NULL OR scale_en ~ '[^[:space:]]') AND (architecture_vi IS NULL OR architecture_vi ~ '[^[:space:]]') AND (architecture_en IS NULL OR architecture_en ~ '[^[:space:]]') AND (trade_offs_vi IS NULL OR trade_offs_vi ~ '[^[:space:]]') AND (trade_offs_en IS NULL OR trade_offs_en ~ '[^[:space:]]') AND (measured_results_vi IS NULL OR measured_results_vi ~ '[^[:space:]]') AND (measured_results_en IS NULL OR measured_results_en ~ '[^[:space:]]')");
                });

            migrationBuilder.CreateTable(
                name: "site_pages",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    body_en = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: true),
                    body_vi = table.Column<string>(type: "character varying(100000)", maxLength: 100000, nullable: true),
                    title_en = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    title_vi = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false, collation: "C"),
                    status = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    scheduled_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    published_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_site_pages", x => x.id);
                    table.CheckConstraint("ck_site_pages_published_at", "status <> 'published' OR published_at IS NOT NULL");
                    table.CheckConstraint("ck_site_pages_scheduled_at", "status <> 'scheduled' OR scheduled_at IS NOT NULL");
                    table.CheckConstraint("ck_site_pages_status", "status IN ('draft', 'scheduled', 'published')");
                    table.CheckConstraint("ck_site_pages_text_not_blank", "(title_vi IS NULL OR title_vi ~ '[^[:space:]]') AND (title_en IS NULL OR title_en ~ '[^[:space:]]') AND (body_vi IS NULL OR body_vi ~ '[^[:space:]]') AND (body_en IS NULL OR body_en ~ '[^[:space:]]')");
                });

            migrationBuilder.CreateTable(
                name: "skills",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    display_order = table.Column<int>(type: "integer", nullable: false),
                    group_en = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    group_vi = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    name_en = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    name_vi = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_skills", x => x.id);
                    table.CheckConstraint("ck_skills_text_not_blank", "(name_vi IS NULL OR name_vi ~ '[^[:space:]]') AND (name_en IS NULL OR name_en ~ '[^[:space:]]') AND (group_vi IS NULL OR group_vi ~ '[^[:space:]]') AND (group_en IS NULL OR group_en ~ '[^[:space:]]')");
                });

            // Written by hand: there is at most one profile, and the model cannot express an index
            // on a constant expression.
            migrationBuilder.Sql("CREATE UNIQUE INDEX ux_profile_single ON profile ((true));");

            migrationBuilder.CreateIndex(
                name: "ix_posts_slug",
                table: "posts",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_projects_slug",
                table: "projects",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_site_pages_slug",
                table: "site_pages",
                column: "slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "experiences");

            migrationBuilder.DropTable(
                name: "posts");

            migrationBuilder.DropTable(
                name: "profile");

            migrationBuilder.DropTable(
                name: "projects");

            migrationBuilder.DropTable(
                name: "site_pages");

            migrationBuilder.DropTable(
                name: "skills");
        }
    }
}
