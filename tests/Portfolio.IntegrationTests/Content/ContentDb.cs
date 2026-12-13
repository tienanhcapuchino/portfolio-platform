using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Time.Testing;
using Npgsql;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Content;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Content;

/// <summary>A migrated database of its own, with the clock the tests move.</summary>
public sealed class ContentDb
{
    public static readonly DateTimeOffset Start = new(2026, 12, 5, 9, 0, 0, TimeSpan.Zero);

    private ContentDb(TestDatabase database, FakeTimeProvider clock)
    {
        Database = database;
        Clock = clock;
    }

    public TestDatabase Database { get; }

    public FakeTimeProvider Clock { get; }

    public string ConnectionString => PortfolioConnectionString.BuildForApi(Database.ConnectionString);

    public static async Task<ContentDb> CreateAsync(PostgresFixture postgres)
    {
        var database = await postgres.CreateDatabaseAsync();
        var created = new ContentDb(database, new FakeTimeProvider(Start));
        await using var context = created.NewContext();
        await context.Database.MigrateAsync();
        return created;
    }

    /// <summary>A handle on a database that is not migrated (or only to an earlier migration).</summary>
    public static ContentDb ForDatabase(TestDatabase database) => new(database, new FakeTimeProvider(Start));

    public PortfolioDbContext NewContext(params IInterceptor[] interceptors)
    {
        var options = new DbContextOptionsBuilder<PortfolioDbContext>();
        options.UsePortfolioDatabase(ConnectionString, Clock);
        options.AddInterceptors(interceptors);
        return new PortfolioDbContext(options.Options);
    }

    public PublicContentReader NewReader(params IInterceptor[] interceptors) =>
        new(NewContext(interceptors), new ReadRetryPolicy(TimeProvider.System), TimeProvider.System);

    /// <summary>Moves the item with the slug to the trash.</summary>
    public async Task TrashAsync<T>(string slug)
        where T : PublishableContent
    {
        await using var context = NewContext();
        context.Remove(await context.Set<T>().SingleAsync(item => item.Slug == slug));
        await context.SaveChangesAsync();
    }

    public async Task<T> SaveAsync<T>(T entity)
        where T : class
    {
        await using var context = NewContext();
        context.Add(entity);
        await context.SaveChangesAsync();
        return entity;
    }

    public async Task SaveAllAsync(params object[] entities)
    {
        await using var context = NewContext();
        context.AddRange(entities);
        await context.SaveChangesAsync();
    }

    /// <summary>Saves the entity and returns the PostgreSQL error that refused it.</summary>
    public async Task<PostgresException> RefusedAsync(object entity)
    {
        var error = await Record.ExceptionAsync(() => SaveAsync(entity));
        var refused = Assert.IsType<DbUpdateException>(error);
        return Assert.IsType<PostgresException>(refused.InnerException);
    }

    public static ProjectDraft ProjectDraft(string slug, PublicationState? state = null) =>
        new(slug, state ?? PublicationState.Published(Start.AddDays(-5)))
        {
            Title = new LocalizedText($"Tiêu đề {slug}", $"Title {slug}"),
            Summary = new LocalizedText("Tóm tắt", "Summary"),
            Body = new LocalizedText("Nội dung", "Body"),
        };

    public static PostDraft PostDraft(string slug, PublicationState? state = null) =>
        new(slug, state ?? PublicationState.Published(Start.AddDays(-5)))
        {
            Title = new LocalizedText($"Tiêu đề {slug}", $"Title {slug}"),
            Excerpt = new LocalizedText("Trích đoạn", "Excerpt"),
            Body = new LocalizedText("Nội dung", "Body"),
        };

    public static LocalizedText Both(string vi, string en) => new(vi, en);

    public static ProfileDraft ProfileDraft() => new(Both("Nguyễn Văn A", "Nguyen Van A"));

    public static ExperienceDraft ExperienceDraft() =>
        new(ExperienceKind.Work, Both("Công ty", "Company"), Both("Kỹ sư", "Engineer"), new DateOnly(2020, 3, 1), 0);

    public static SitePageDraft PageDraft(string slug, PublicationState? state = null) =>
        new(slug, state ?? PublicationState.Published(Start.AddDays(-5)))
        {
            Title = new LocalizedText("Trang", "Page"),
            Body = new LocalizedText("Nội dung", "Body"),
        };
}
