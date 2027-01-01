using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Cv;
using Portfolio.Infrastructure.Persistence;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.PublicSite;

/// <summary>The CV read against a real PostgreSQL: the columns, the order and the empty cases.</summary>
[Trait("Unit", "u3-public-site")]
[Collection(PostgresCollection.Name)]
public sealed class CvDataReaderTests(PostgresFixture postgres)
{
    private static CvDataReader NewReader(ContentDb db) =>
        new(db.NewContext(), new ReadRetryPolicy(TimeProvider.System), TimeProvider.System);

    [Fact]
    public async Task An_empty_database_gives_no_profile_and_no_entries()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var source = await NewReader(db).ReadAsync(CancellationToken.None);

        Assert.Null(source.Profile);
        Assert.Empty(source.Experiences);
        Assert.Empty(source.Skills);
        Assert.False(CvAvailability.IsAvailable(source, CvLanguage.En));
    }

    [Fact]
    public async Task Only_public_projects_are_read_newest_first()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var now = DateTimeOffset.UtcNow;
        ProjectDraft Draft(string slug, PublicationState state) => new(slug, state)
        {
            Title = ContentDb.Both("Tiêu đề " + slug, "Title " + slug),
            Body = ContentDb.Both("- Một", "- One"),
            Tags = [new Tag("c#", 0)],
        };
        await db.SaveAllAsync(
            Project.Create(Draft("old", PublicationState.Published(now.AddDays(-5)))),
            Project.Create(Draft("new", PublicationState.Published(now.AddDays(-1)))),
            Project.Create(Draft("draft", PublicationState.Draft)));

        var source = await NewReader(db).ReadAsync(CancellationToken.None);

        Assert.Equal(["Title new", "Title old"], source.PublicProjects.Select(item => item.Title.En));
        Assert.Equal("c#", source.PublicProjects[0].Tags.Single().Name);
    }

    [Theory]
    [InlineData(ContentLanguage.En, CvLanguage.En, CvLanguage.Vi)]
    [InlineData(ContentLanguage.Vi, CvLanguage.Vi, CvLanguage.En)]
    public async Task A_project_unpublished_in_one_language_keeps_its_text_but_leaves_only_that_cv(
        ContentLanguage unpublished, CvLanguage hidden, CvLanguage kept)
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = Project.Create(new ProjectDraft("one-side", PublicationState.Published(DateTimeOffset.UtcNow.AddDays(-1)))
        {
            Title = ContentDb.Both("Tiêu đề", "Title"),
            Body = ContentDb.Both("- Một", "- One"),
        });
        project.Unpublish([unpublished]);
        await db.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = ContentDb.Both("Tóm tắt", "Summary"),
            }),
            Experience.Create(ContentDb.ExperienceDraft()),
            project);

        var source = await NewReader(db).ReadAsync(CancellationToken.None);

        Assert.Empty(CvAvailability.Build(source, hidden)!.ProjectList);
        Assert.Single(CvAvailability.Build(source, kept)!.ProjectList);
    }

    [Fact]
    public async Task A_due_scheduled_project_is_read_in_both_languages_and_a_later_one_is_not()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var now = DateTimeOffset.UtcNow;
        ProjectDraft Draft(string slug, DateTimeOffset at) => new(slug, PublicationState.Scheduled(at))
        {
            Title = ContentDb.Both("Tiêu đề " + slug, "Title " + slug),
            Body = ContentDb.Both("- Một", "- One"),
        };
        await db.SaveAllAsync(Project.Create(Draft("due", now.AddMinutes(-1))), Project.Create(Draft("later", now.AddDays(1))));

        var project = Assert.Single((await NewReader(db).ReadAsync(CancellationToken.None)).PublicProjects);

        Assert.Equal("Title due", project.Title.En);
        Assert.True(project.ShownVi);
        Assert.True(project.ShownEn);
    }

    [Fact]
    public async Task The_profile_links_experiences_and_skills_are_read_in_display_order()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = ContentDb.Both("Tóm tắt", "Summary"),
                Headline = ContentDb.Both("Kỹ sư", "Engineer"),
                Links = [new ProfileLink(ProfileLinkKind.Github, null, "https://github.com/example", 0)],
                Showcase = new ProfileShowcase { AvailabilityLine = ContentDb.Both("Từ xa", "Remote") },
            }),
            Experience.Create(new ExperienceDraft(
                ExperienceKind.Work, ContentDb.Both("Công ty B", "Company B"), ContentDb.Both("Kỹ sư", "Engineer"), new DateOnly(2021, 1, 1), 2)),
            Experience.Create(new ExperienceDraft(
                ExperienceKind.Work, ContentDb.Both("Công ty A", "Company A"), ContentDb.Both("Kỹ sư", "Engineer"), new DateOnly(2018, 1, 1), 1)
            {
                Achievements = [ContentDb.Both("Thành tựu", "Achievement")],
            }),
            Skill.Create(new SkillDraft(ContentDb.Both("Hai", "Two"), ContentDb.Both("Nhóm", "Group"), 2)),
            Skill.Create(new SkillDraft(ContentDb.Both("Một", "One"), ContentDb.Both("Nhóm", "Group"), 1)));

        var source = await NewReader(db).ReadAsync(CancellationToken.None);

        Assert.Equal("Nguyễn Văn A", source.Profile!.FullName.Vi);
        Assert.Equal("https://github.com/example", Assert.Single(source.Profile.Links).Url);
        Assert.Equal("Remote", source.Profile.AvailabilityLine?.En);
        Assert.Equal(["Company A", "Company B"], source.Experiences.Select(item => item.Organization.En));
        Assert.Equal("Achievement", source.Experiences[0].Achievements.Single().En);
        Assert.Equal(["One", "Two"], source.Skills.Select(item => item.Name.En));
    }

    [Fact]
    public async Task A_language_missing_in_the_database_stays_null_and_makes_the_cv_unavailable_in_it()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = new LocalizedText("Tóm tắt", null),
            }),
            Experience.Create(ContentDb.ExperienceDraft()));

        var source = await NewReader(db).ReadAsync(CancellationToken.None);

        Assert.True(CvAvailability.IsAvailable(source, CvLanguage.Vi));
        Assert.False(CvAvailability.IsAvailable(source, CvLanguage.En));
    }

    [Fact]
    public async Task Education_is_separate_from_work()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = ContentDb.Both("Tóm tắt", "Summary"),
            }),
            Experience.Create(new ExperienceDraft(
                ExperienceKind.Education, ContentDb.Both("Đại học", "University"), ContentDb.Both("Cử nhân", "Bachelor"), new DateOnly(2012, 9, 1), 0)));

        var source = await NewReader(db).ReadAsync(CancellationToken.None);

        // Only education: no work entry, so no CV (PS14).
        Assert.Single(source.Experiences);
        Assert.False(CvAvailability.IsAvailable(source, CvLanguage.En));
    }

    [Fact]
    public async Task The_cases_of_the_home_page_stored_in_the_database_lead_the_projects()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var now = DateTimeOffset.UtcNow;
        ProjectDraft Draft(string slug, int? homeCaseOrder, int startYear) => new(slug, PublicationState.Published(now.AddDays(-1)))
        {
            Title = ContentDb.Both("Tiêu đề " + slug, "Title " + slug),
            Body = ContentDb.Both("- Một", "- One"),
            StartMonth = new DateOnly(startYear, 1, 1),
            Showcase = new ProjectShowcase { HomeCaseOrder = homeCaseOrder },
        };
        await db.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = ContentDb.Both("Tóm tắt", "Summary"),
            }),
            Experience.Create(ContentDb.ExperienceDraft()),
            Project.Create(Draft("newest", null, 2026)),
            Project.Create(Draft("second", 2, 2021)),
            Project.Create(Draft("first", 1, 2020)),
            Project.Create(Draft("third", 3, 2022)));

        var source = await NewReader(db).ReadAsync(CancellationToken.None);

        Assert.Equal(
            [1, 2, 3],
            source.PublicProjects.Select(item => item.HomeCaseOrder).OfType<int>().Order());
        Assert.Equal(
            ["Title first", "Title second", "Title third", "Title newest"],
            CvAvailability.Build(source, CvLanguage.En)!.ProjectList.Select(item => item.Title));
    }

    [Fact]
    public async Task The_fingerprint_follows_a_change_in_the_database()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAllAsync(
            Profile.Create(new ProfileDraft(ContentDb.Both("Nguyễn Văn A", "Nguyen Van A"))
            {
                Summary = ContentDb.Both("Tóm tắt", "Summary"),
            }),
            Experience.Create(ContentDb.ExperienceDraft()));
        var before = CvContentFingerprint.Compute(
            CvAvailability.Build(await NewReader(db).ReadAsync(CancellationToken.None), CvLanguage.En)!);

        await db.SaveAsync(Experience.Create(new ExperienceDraft(
            ExperienceKind.Work, ContentDb.Both("Công ty mới", "New company"), ContentDb.Both("Kỹ sư", "Engineer"), new DateOnly(2022, 1, 1), 5)));
        var after = CvContentFingerprint.Compute(
            CvAvailability.Build(await NewReader(db).ReadAsync(CancellationToken.None), CvLanguage.En)!);

        Assert.NotEqual(before, after);
    }
}
