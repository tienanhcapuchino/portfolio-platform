using System.Diagnostics;
using Portfolio.Application.Content;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Content;

[Trait("Unit", "u2-content-api")]
[Collection(PostgresCollection.Name)]
public sealed class PublicContentReaderTests(PostgresFixture postgres)
{
    private static DateTimeOffset Start => ContentDb.Start;

    [Fact]
    public async Task Projects_follow_the_visibility_matrix_and_the_order_of_the_effective_date()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Project.Create(ContentDb.ProjectDraft("published-both", PublicationState.Published(Start.AddDays(-10)))),
            Project.Create(ContentDb.ProjectDraft("newest", PublicationState.Published(Start.AddDays(-1)))),
            Project.Create(ContentDb.ProjectDraft("scheduled-due", PublicationState.Scheduled(Start.AddHours(-2)))),
            Project.Create(ContentDb.ProjectDraft("scheduled-future", PublicationState.Scheduled(Start.AddDays(1)))),
            Project.Create(ContentDb.ProjectDraft("draft", PublicationState.Draft)),
            Project.Create(ContentDb.ProjectDraft("trashed", PublicationState.Published(Start.AddDays(-3)))),
            Project.Create(ContentDb.ProjectDraft("trashed-scheduled", PublicationState.Scheduled(Start.AddDays(-3)))),
            Project.Create(ContentDb.ProjectDraft("vi-only", PublicationState.Published(Start.AddDays(-5))) with
            {
                Title = new LocalizedText("Tiêu đề", null),
                Body = new LocalizedText("Nội dung", null),
            }),
            Project.Create(ContentDb.ProjectDraft("en-only", PublicationState.Published(Start.AddDays(-5))) with
            {
                Title = new LocalizedText(null, "Title"),
                Body = new LocalizedText(null, "Body"),
            }),
            Project.Create(ContentDb.ProjectDraft("no-body", PublicationState.Published(Start.AddDays(-4))) with { Body = null }),
            Project.Create(ContentDb.ProjectDraft("split", PublicationState.Published(Start.AddDays(-4))) with
            {
                Title = new LocalizedText("Tiêu đề", null),
                Body = new LocalizedText(null, "Body"),
            }));
        await db.TrashAsync<Project>("trashed");
        await db.TrashAsync<Project>("trashed-scheduled");

        var rows = await db.NewReader().ListProjectsAsync(Start, CancellationToken.None);

        Assert.Equal(["scheduled-due", "newest", "en-only", "vi-only", "published-both"], rows.Select(row => row.Slug));
        Assert.Equal(Start.AddHours(-2), rows[0].PublishedAt);
        var viOnly = rows.Single(row => row.Slug == "vi-only");
        Assert.True(viOnly.HasVietnamese);
        Assert.False(viOnly.HasEnglish);
        var enOnly = rows.Single(row => row.Slug == "en-only");
        Assert.False(enOnly.HasVietnamese);
        Assert.True(enOnly.HasEnglish);
    }

    [Fact]
    public async Task A_scheduled_item_appears_the_moment_its_time_comes_and_keeps_the_scheduled_date()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var at = Start.AddHours(3);
        await db.SaveAllAsync(
            Project.Create(ContentDb.ProjectDraft("later", PublicationState.Scheduled(at))),
            Post.Create(ContentDb.PostDraft("later", PublicationState.Scheduled(at))),
            SitePage.Create(ContentDb.PageDraft("later", PublicationState.Scheduled(at))));
        var reader = db.NewReader();

        Assert.Empty(await reader.ListProjectsAsync(at.AddTicks(-1), CancellationToken.None));
        Assert.Null(await reader.FindProjectAsync("later", at.AddTicks(-1), CancellationToken.None));
        Assert.Null(await reader.FindPostAsync("later", at.AddTicks(-1), CancellationToken.None));
        Assert.Null(await reader.FindPageAsync("later", at.AddTicks(-1), CancellationToken.None));

        Assert.Equal(at, Assert.Single(await reader.ListProjectsAsync(at, CancellationToken.None)).PublishedAt);
        Assert.NotNull(await reader.FindProjectAsync("later", at, CancellationToken.None));
        Assert.NotNull(await reader.FindPostAsync("later", at, CancellationToken.None));
        Assert.NotNull(await reader.FindPageAsync("later", at, CancellationToken.None));
    }

    [Fact]
    public async Task A_stored_published_date_wins_over_the_scheduled_date_in_the_effective_date()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Project.Create(ContentDb.ProjectDraft("pinned", new PublicationState(
            PublicationStatus.Scheduled,
            Start.AddHours(-1),
            Start.AddDays(-9)))));

        var row = Assert.Single(await db.NewReader().ListProjectsAsync(Start, CancellationToken.None));

        Assert.Equal(Start.AddDays(-9), row.PublishedAt);
    }

    [Fact]
    public async Task Items_published_at_the_same_time_are_ordered_by_slug_in_byte_order()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var at = Start.AddDays(-2);
        await db.SaveAllAsync(
            Project.Create(ContentDb.ProjectDraft("a0", PublicationState.Published(at))),
            Project.Create(ContentDb.ProjectDraft("a-b", PublicationState.Published(at))),
            Post.Create(ContentDb.PostDraft("b0", PublicationState.Published(at))),
            Post.Create(ContentDb.PostDraft("b-a", PublicationState.Published(at))));
        var reader = db.NewReader();

        Assert.Equal(["a-b", "a0"], (await reader.ListProjectsAsync(Start, CancellationToken.None)).Select(row => row.Slug));
        Assert.Equal(["b-a", "b0"], (await reader.ListPostsAsync(Start, CancellationToken.None)).Select(row => row.Slug));
    }

    [Fact]
    public async Task Posts_and_pages_hide_what_is_not_public_and_return_the_same_nothing_for_every_reason()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Post.Create(ContentDb.PostDraft("visible", PublicationState.Published(Start.AddDays(-1)))),
            Post.Create(ContentDb.PostDraft("draft", PublicationState.Draft)),
            Post.Create(ContentDb.PostDraft("future", PublicationState.Scheduled(Start.AddDays(2)))),
            Post.Create(ContentDb.PostDraft("trashed", PublicationState.Published(Start.AddDays(-1)))),
            Post.Create(ContentDb.PostDraft("no-body", PublicationState.Published(Start.AddDays(-1))) with { Body = null }),
            SitePage.Create(ContentDb.PageDraft("visible")),
            SitePage.Create(ContentDb.PageDraft("draft", PublicationState.Draft)),
            SitePage.Create(ContentDb.PageDraft("future", PublicationState.Scheduled(Start.AddDays(2)))));
        await db.TrashAsync<Post>("trashed");
        var reader = db.NewReader();

        Assert.Equal(["visible"], (await reader.ListPostsAsync(Start, CancellationToken.None)).Select(row => row.Slug));
        Assert.NotNull(await reader.FindPostAsync("visible", Start, CancellationToken.None));
        Assert.NotNull(await reader.FindPageAsync("visible", Start, CancellationToken.None));
        foreach (var slug in new[] { "draft", "future", "trashed", "no-body", "missing", "Visible" })
        {
            Assert.Null(await reader.FindPostAsync(slug, Start, CancellationToken.None));
            Assert.Null(await reader.FindProjectAsync(slug, Start, CancellationToken.None));
            Assert.Null(await reader.FindPageAsync(slug, Start, CancellationToken.None));
        }
    }

    [Fact]
    public async Task A_project_detail_carries_the_stored_values()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Project.Create(ContentDb.ProjectDraft("detail") with
        {
            Tags = [new Tag("b", 1), new Tag("a", 0)],
            Metrics = [new ProjectMetric(new LocalizedText("Nhãn", "Label"), "42", 0)],
            ProductionSystem = new ProductionSystemBlock(new LocalizedText("Quy mô", null), null, null, null),
            RepositoryUrl = "https://example.com/repo",
        }));

        var project = await db.NewReader().FindProjectAsync("detail", Start, CancellationToken.None);

        Assert.NotNull(project);
        Assert.Equal(["a", "b"], project.Tags.Select(tag => tag.Name));
        Assert.Equal("42", Assert.Single(project.Metrics).Value);
        Assert.Equal("Quy mô", project.ProductionSystem.Scale.Vi);
        Assert.Equal("https://example.com/repo", project.RepositoryUrl);
        Assert.Equal("Nội dung", project.Body.Vi);
    }

    [Fact]
    public async Task The_profile_is_read_in_the_display_order_and_an_empty_database_still_answers()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var empty = await db.NewReader().GetProfileAsync(CancellationToken.None);
        Assert.Null(empty.Profile);
        Assert.Empty(empty.Experiences);
        Assert.Empty(empty.Skills);

        var low = Guid.Parse("00000000-0000-7000-8000-000000000001");
        var high = Guid.Parse("00000000-0000-7000-8000-000000000002");
        await db.SaveAllAsync(
            Profile.Create(ContentDb.ProfileDraft()),
            Experience.Create(high, ContentDb.ExperienceDraft() with { }),
            Experience.Create(low, new ExperienceDraft(ExperienceKind.Education, ContentDb.Both("Trường", "School"), ContentDb.Both("Sinh viên", "Student"), new DateOnly(2016, 9, 1), 0)),
            Experience.Create(
                Guid.CreateVersion7(),
                new ExperienceDraft(ExperienceKind.Work, ContentDb.Both("Mới", "New"), ContentDb.Both("Kỹ sư", "Engineer"), new DateOnly(2023, 1, 1), 0)),
            Skill.Create(high, new SkillDraft(ContentDb.Both("B", "B"), ContentDb.Both("Nhóm", "Group"), 1)),
            Skill.Create(low, new SkillDraft(ContentDb.Both("A", "A"), ContentDb.Both("Nhóm", "Group"), 1)),
            Skill.Create(Guid.CreateVersion7(), new SkillDraft(ContentDb.Both("C", "C"), ContentDb.Both("Khác", "Other"), 0)));

        var data = await db.NewReader().GetProfileAsync(CancellationToken.None);

        Assert.NotNull(data.Profile);
        Assert.Equal(
            ["Mới", "Công ty", "Trường"],
            data.Experiences.Select(item => item.Organization.Vi));
        Assert.Equal(["C", "A", "B"], data.Skills.Select(item => item.Name.Vi));
    }

    [Fact]
    public async Task The_number_of_queries_does_not_grow_with_the_number_of_items_and_lists_skip_the_body()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(Enumerable.Range(0, 25)
            .SelectMany(index => new object[]
            {
                Project.Create(ContentDb.ProjectDraft($"project-{index:00}", PublicationState.Published(Start.AddDays(-index - 1)))),
                Post.Create(ContentDb.PostDraft($"post-{index:00}", PublicationState.Published(Start.AddDays(-index - 1)))),
            })
            .ToArray());

        var projects = new CommandLog();
        Assert.Equal(25, (await db.NewReader(projects).ListProjectsAsync(Start, CancellationToken.None)).Count);
        var posts = new CommandLog();
        Assert.Equal(25, (await db.NewReader(posts).ListPostsAsync(Start, CancellationToken.None)).Count);
        var detail = new CommandLog();
        Assert.NotNull(await db.NewReader(detail).FindProjectAsync("project-07", Start, CancellationToken.None));
        var profile = new CommandLog();
        await db.NewReader(profile).GetProfileAsync(CancellationToken.None);

        Assert.Equal(1, projects.Count);
        Assert.Equal(1, posts.Count);
        Assert.Equal(1, detail.Count);
        Assert.Equal(3, profile.Count);
        Assert.DoesNotContain(projects.Columns, name => name.StartsWith("body", StringComparison.Ordinal));
        Assert.DoesNotContain(posts.Columns, name => name.StartsWith("body", StringComparison.Ordinal));
        Assert.Contains(detail.Columns, name => name == "body_vi");
    }

    [Fact]
    public async Task A_database_that_stops_answering_fails_the_read_in_under_two_seconds()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Project.Create(ContentDb.ProjectDraft("sample")));
        var reader = db.NewReader();

        // Warm the pool so the read has an open connection to a server that then stops.
        Assert.Single(await reader.ListProjectsAsync(Start, CancellationToken.None));

        await postgres.Container.PauseAsync();
        try
        {
            var stopwatch = Stopwatch.StartNew();
            var error = await Record.ExceptionAsync(() => db.NewReader().ListProjectsAsync(Start, CancellationToken.None));
            stopwatch.Stop();

            Assert.IsType<ContentReadTimeoutException>(error);
            Assert.True(stopwatch.Elapsed < TimeSpan.FromSeconds(2), $"The read took {stopwatch.Elapsed}.");
            Assert.True(stopwatch.Elapsed >= TimeSpan.FromMilliseconds(1400), $"The read ended early after {stopwatch.Elapsed}.");
        }
        finally
        {
            await postgres.Container.UnpauseAsync();
        }
    }

    [Fact]
    public async Task A_caller_that_goes_away_cancels_the_read_without_a_timeout_error()
    {
        var db = await ContentDb.CreateAsync(postgres);
        using var cancelled = new CancellationTokenSource();
        await cancelled.CancelAsync();

        var error = await Record.ExceptionAsync(() => db.NewReader().ListProjectsAsync(Start, cancelled.Token));

        Assert.IsNotType<ContentReadTimeoutException>(error);
        Assert.IsAssignableFrom<OperationCanceledException>(error);
    }
}
