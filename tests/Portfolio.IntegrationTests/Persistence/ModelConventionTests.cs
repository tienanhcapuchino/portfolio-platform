using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Domain.Common;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Persistence;

/// <summary>Checks the conventions later Units inherit, with an entity that exists only here.</summary>
[Trait("Unit", "u1-skeleton")]
[Collection(PostgresCollection.Name)]
public sealed class ModelConventionTests(PostgresFixture postgres)
{
    private static readonly DateTimeOffset Start = new(2026, 12, 2, 8, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task Tables_and_columns_use_snake_case_and_keys_are_version_7_guids()
    {
        var (database, clock) = await CreateSchemaAsync();
        await using var context = CreateContext(database, clock);
        var note = new SampleNote { DisplayTitle = "first" };

        context.Notes.Add(note);
        await context.SaveChangesAsync();

        Assert.Equal(7, note.Id.Version);
        var columns = await postgres.ScalarAsync<string>(
            database.Name,
            "SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns "
            + "WHERE table_name = 'sample_notes'");
        Assert.Equal("created_at,deleted_at,display_title,id,updated_at", columns);
    }

    [Fact]
    public async Task Timestamps_are_assigned_on_insert_and_only_updated_at_moves_on_update()
    {
        var (database, clock) = await CreateSchemaAsync();
        await using var context = CreateContext(database, clock);
        var note = new SampleNote { DisplayTitle = "first" };
        context.Notes.Add(note);
        await context.SaveChangesAsync();

        clock.Advance(TimeSpan.FromMinutes(5));
        note.DisplayTitle = "second";
        note.CreatedAt = Start.AddYears(-1);
        await context.SaveChangesAsync();

        await using var reader = CreateContext(database, clock);
        var stored = await reader.Notes.SingleAsync();
        Assert.Equal(Start, stored.CreatedAt);
        Assert.Equal(Start.AddMinutes(5), stored.UpdatedAt);
    }

    [Fact]
    public async Task Deleting_marks_the_row_and_queries_hide_it()
    {
        var (database, clock) = await CreateSchemaAsync();
        await using var context = CreateContext(database, clock);
        var note = new SampleNote { DisplayTitle = "first" };
        context.Notes.Add(note);
        await context.SaveChangesAsync();
        clock.Advance(TimeSpan.FromHours(1));

        context.Notes.Remove(note);
        context.SaveChanges();

        await using var reader = CreateContext(database, clock);
        Assert.Empty(await reader.Notes.ToListAsync());
        var kept = await reader.Notes.IgnoreQueryFilters().SingleAsync();
        Assert.Equal(Start.AddHours(1), kept.DeletedAt);
        Assert.Equal(Start.AddHours(1), kept.UpdatedAt);
    }

    private async Task<(TestDatabase Database, FakeTimeProvider Clock)> CreateSchemaAsync()
    {
        var database = await postgres.CreateDatabaseAsync();
        var clock = new FakeTimeProvider(Start);
        await using var context = CreateContext(database, clock);
        await context.GetService<IRelationalDatabaseCreator>().CreateTablesAsync();
        return (database, clock);
    }

    private static SampleDbContext CreateContext(TestDatabase database, TimeProvider clock)
    {
        var options = new DbContextOptionsBuilder<SampleDbContext>();
        options.UsePortfolioDatabase(database.ConnectionString, clock);
        return new SampleDbContext(options.Options);
    }

    private sealed class SampleNote : Entity, IAuditable, ISoftDeletable
    {
        public required string DisplayTitle { get; set; }

        public DateTimeOffset CreatedAt { get; set; }

        public DateTimeOffset UpdatedAt { get; set; }

        public DateTimeOffset? DeletedAt { get; set; }
    }

    private sealed class SampleDbContext(DbContextOptions<SampleDbContext> options) : PortfolioDbContext(options)
    {
        public DbSet<SampleNote> Notes => Set<SampleNote>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<SampleNote>().ToTable("sample_notes");
            base.OnModelCreating(modelBuilder);
        }
    }
}
