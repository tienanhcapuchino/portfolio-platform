using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Portfolio.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ShortNameByLanguage : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // showcase.shortName was one text; it becomes a text per language, both starting from the old one. Only a text
            // is changed, so a row that already has the new shape is left alone.
            migrationBuilder.Sql("""
                UPDATE projects
                SET showcase = jsonb_set(showcase, '{shortName}', jsonb_build_object('vi', showcase->>'shortName', 'en', showcase->>'shortName'))
                WHERE jsonb_typeof(showcase->'shortName') = 'string';
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Back to one text: the English name, else the Vietnamese one. The older api cannot read the object.
            migrationBuilder.Sql("""
                UPDATE projects
                SET showcase = jsonb_set(showcase, '{shortName}', to_jsonb(COALESCE(showcase#>>'{shortName,en}', showcase#>>'{shortName,vi}', '')))
                WHERE jsonb_typeof(showcase->'shortName') = 'object';
                """);
        }
    }
}
