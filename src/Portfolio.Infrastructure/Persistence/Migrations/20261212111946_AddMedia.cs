using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddMedia : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "media",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    file_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    storage_key = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    content_type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    size_bytes = table.Column<long>(type: "bigint", nullable: false),
                    width = table.Column<int>(type: "integer", nullable: false),
                    height = table.Column<int>(type: "integer", nullable: false),
                    alt_vi = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    alt_en = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    uploaded_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_media", x => x.id);
                    table.CheckConstraint("ck_media_content_type", "content_type = 'image/webp'");
                    table.CheckConstraint("ck_media_dimensions", "width BETWEEN 1 AND 2000 AND height BETWEEN 1 AND 2000");
                    table.CheckConstraint("ck_media_size_bytes", "size_bytes >= 1");
                });

            migrationBuilder.CreateTable(
                name: "media_usages",
                columns: table => new
                {
                    media_id = table.Column<Guid>(type: "uuid", nullable: false),
                    used_by_kind = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    used_by_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_media_usages", x => new { x.media_id, x.used_by_kind, x.used_by_id });
                    table.CheckConstraint("ck_media_usages_kind", "used_by_kind IN ('project')");
                    table.ForeignKey(
                        name: "fk_media_usages_media_media_id",
                        column: x => x.media_id,
                        principalTable: "media",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_projects_cover_media_id",
                table: "projects",
                column: "cover_media_id");

            migrationBuilder.CreateIndex(
                name: "ix_media_storage_key",
                table: "media",
                column: "storage_key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_media_uploaded_at",
                table: "media",
                columns: new[] { "uploaded_at", "id" },
                descending: new[] { true, false });

            migrationBuilder.CreateIndex(
                name: "ux_media_usages_project",
                table: "media_usages",
                columns: new[] { "used_by_kind", "used_by_id" },
                unique: true,
                filter: "used_by_kind = 'project'");

            // The media table was just created and is empty, so a cover id that exists today points to nothing.
            // Clear it so the key can be added (the column was a plain reference until now).
            migrationBuilder.Sql("UPDATE projects SET cover_media_id = NULL WHERE cover_media_id IS NOT NULL;");

            migrationBuilder.AddForeignKey(
                name: "fk_projects_media_cover_media_id",
                table: "projects",
                column: "cover_media_id",
                principalTable: "media",
                principalColumn: "id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_projects_media_cover_media_id",
                table: "projects");

            migrationBuilder.DropTable(
                name: "media_usages");

            migrationBuilder.DropTable(
                name: "media");

            migrationBuilder.DropIndex(
                name: "ix_projects_cover_media_id",
                table: "projects");
        }
    }
}
