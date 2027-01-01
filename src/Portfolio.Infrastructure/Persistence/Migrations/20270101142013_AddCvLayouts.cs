using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCvLayouts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "cv_layouts",
                columns: table => new
                {
                    language = table.Column<string>(type: "character varying(2)", maxLength: 2, nullable: false),
                    draft = table.Column<string>(type: "jsonb", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false),
                    published = table.Column<string>(type: "jsonb", nullable: true),
                    published_version = table.Column<int>(type: "integer", nullable: false),
                    previous_published = table.Column<string>(type: "jsonb", nullable: true),
                    published_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_cv_layouts", x => x.language);
                    table.CheckConstraint("ck_cv_layouts_language", "language IN ('en', 'vi')");
                    table.CheckConstraint("ck_cv_layouts_version", "version >= 1 AND published_version >= 0");
                });

            migrationBuilder.CreateTable(
                name: "cv_palettes",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    colors = table.Column<string>(type: "jsonb", nullable: false),
                    version = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_cv_palettes", x => x.id);
                    table.CheckConstraint("ck_cv_palettes_version", "version >= 1");
                });

            migrationBuilder.CreateIndex(
                name: "ix_cv_palettes_name",
                table: "cv_palettes",
                column: "name",
                unique: true);

            // The two sets the owner starts with; they can be changed and removed like any other (U12).
            var seededAt = new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero);
            migrationBuilder.InsertData(
                table: "cv_palettes",
                columns: ["id", "name", "colors", "version", "created_at", "updated_at"],
                columnTypes: ["uuid", "character varying(40)", "jsonb", "integer", "timestamp with time zone", "timestamp with time zone"],
                values: new object[,]
                {
                    {
                        new Guid("0d7c6f0e-9a51-4c3e-9b8a-000000000101"),
                        "Graphite đơn sắc",
                        """{"heading":"#111827","body":"#111827","secondary":"#4B5563","link":"#1F2937","divider":"#9CA3AF"}""",
                        1,
                        seededAt,
                        seededAt,
                    },
                    {
                        new Guid("0d7c6f0e-9a51-4c3e-9b8a-000000000102"),
                        "Xanh rêu kỹ thuật",
                        """{"heading":"#0F5257","body":"#1B1B1B","secondary":"#4F5B5D","link":"#0B6E75","divider":"#9CC5C8"}""",
                        1,
                        seededAt.AddSeconds(1),
                        seededAt.AddSeconds(1),
                    },
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "cv_layouts");

            migrationBuilder.DropTable(
                name: "cv_palettes");
        }
    }
}
