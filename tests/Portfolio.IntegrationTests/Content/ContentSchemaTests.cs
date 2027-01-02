using Microsoft.EntityFrameworkCore;
using Npgsql;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Content;

[Trait("Unit", "u2-content-api")]
[Collection(PostgresCollection.Name)]
public sealed class ContentSchemaTests(PostgresFixture postgres)
{
    private const string CheckViolation = "23514";
    private const string UniqueViolation = "23505";

    [Fact]
    public async Task The_migration_only_adds_the_six_content_tables_after_the_baseline()
    {
        var db = await ContentDb.CreateAsync(postgres);

        var tables = await postgres.ScalarAsync<string>(
            db.Database.Name,
            "SELECT string_agg(table_name, ',' ORDER BY table_name) FROM information_schema.tables WHERE table_schema = 'public'");
        var projectColumns = await postgres.ScalarAsync<string>(
            db.Database.Name,
            "SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns WHERE table_name = 'projects'");

        // The six content tables, plus the two tables the admin login migration (u1-password-login) adds and the
        // three of the second factor (u2-two-factor: pending_logins, recovery_codes, totp_credentials) and the security trail
        // (u3-lockout-limits: security_events) and the contact messages (u1-contact-api: contact_messages) and the
        // media library (u5-media: media, media_usages) and the settings of the look of the site (u11-site-branding: site_settings)
        // and the CV arrangement with its colour sets (u12-cv-studio: cv_layouts, cv_palettes).
        Assert.Equal(
            "__ef_migrations_history,admin_account,admin_session,contact_messages,cv_layouts,cv_palettes,experiences,media,media_usages,pending_logins,posts,profile,projects,"
            + "recovery_codes,security_events,site_pages,site_settings,skills,totp_credentials",
            tables);
        // Compared as sets: the order of a database sort depends on its collation, which is not the point of this test.
        // The columns of U15 (case_*, place_*, start_month, end_month, flow_scenario, showcase) are the last ten in this list.
        Assert.Equal(
            ("architecture_en,architecture_vi,body_en,body_vi,cover_media_id,created_at,deleted_at,demo_url,en_first_published_at,en_visible,featured,id,"
            + "measured_results_en,measured_results_vi,metrics,published_at,repository_url,scale_en,scale_vi,scheduled_at,"
            + "slug,status,summary_en,summary_vi,tags,title_en,title_vi,trade_offs_en,trade_offs_vi,updated_at,version,vi_first_published_at,vi_visible,"
            + "case_title_vi,case_title_en,case_lead_vi,case_lead_en,place_vi,place_en,start_month,end_month,flow_scenario,showcase").Split(',').Order(StringComparer.Ordinal),
            projectColumns!.Split(',').Order(StringComparer.Ordinal));
        await using var context = db.NewContext();
        Assert.Equal(["20261202092113_InitialBaseline"], (await context.Database.GetAppliedMigrationsAsync()).Take(1));
    }

    [Fact]
    public async Task Every_entity_survives_a_round_trip_with_both_languages_lists_and_the_system_block()
    {
        var db = await ContentDb.CreateAsync(postgres);
        // The cover of a project is a real image since u5-media (a foreign key); the post and the profile still hold a plain id.
        var cover = (await db.SaveAsync(Portfolio.Domain.Media.MediaAsset.Create(Guid.CreateVersion7(), "cover.jpg", 100, 10, 10, ContentDb.Start))).Id;
        var project = Project.Create(ContentDb.ProjectDraft("round-trip") with
        {
            Summary = new LocalizedText("Tóm tắt có dấu", null),
            ProductionSystem = new ProductionSystemBlock(new LocalizedText("Quy mô", "Scale"), null, null, new LocalizedText(null, "Results")),
            Metrics = [new ProjectMetric(new LocalizedText("Người dùng", "Users"), "1,200", 0)],
            Tags = [new Tag("C#", 0), new Tag("PostgreSQL", 1)],
            Featured = true,
            RepositoryUrl = "https://github.com/example/repo",
            CoverMediaId = cover,
        });
        var post = Post.Create(ContentDb.PostDraft("round-trip") with { Tags = [new Tag("tag", 0)], CoverMediaId = cover });
        var page = SitePage.Create(ContentDb.PageDraft("privacy"));
        var profile = Profile.Create(ContentDb.ProfileDraft() with
        {
            Links = [new ProfileLink(ProfileLinkKind.Email, "Email", "mailto:a@example.com", 0)],
            AvatarMediaId = cover,
        });
        var experience = Experience.Create(ContentDb.ExperienceDraft() with
        {
            Achievements = [new LocalizedText("Thành tích", "Achievement")],
            EndMonth = new DateOnly(2022, 6, 1),
        });
        var skill = Skill.Create(new SkillDraft(ContentDb.Both("Ngôn ngữ", "Language"), ContentDb.Both("Nhóm", "Group"), 3));
        await db.SaveAllAsync(project, post, page, profile, experience, skill);

        await using var reader = db.NewContext();
        var storedProject = await reader.Projects.SingleAsync();
        var storedProfile = await reader.Profiles.SingleAsync();
        var storedExperience = await reader.Experiences.SingleAsync();

        Assert.Equal(project.Id, storedProject.Id);
        Assert.Equal("Tóm tắt có dấu", storedProject.Summary.Vi);
        Assert.Null(storedProject.Summary.En);
        Assert.Equal(new LocalizedText("Quy mô", "Scale"), storedProject.ProductionSystem.Scale);
        Assert.True(storedProject.ProductionSystem.Architecture.IsEmpty);
        Assert.Equal(new LocalizedText(null, "Results"), storedProject.ProductionSystem.MeasuredResults);
        Assert.Equal(project.Metrics, storedProject.Metrics);
        Assert.Equal(["C#", "PostgreSQL"], storedProject.Tags.Select(tag => tag.Name));
        Assert.True(storedProject.Featured);
        Assert.Equal(cover, storedProject.CoverMediaId);
        Assert.Equal(PublicationStatus.Published, storedProject.Status);
        Assert.Equal(["tag"], (await reader.Posts.SingleAsync()).Tags.Select(tag => tag.Name));
        Assert.Equal("privacy", (await reader.SitePages.SingleAsync()).Slug);
        Assert.Equal(ProfileLinkKind.Email, Assert.Single(storedProfile.Links).Kind);
        Assert.Equal(cover, storedProfile.AvatarMediaId);
        Assert.Equal(new DateOnly(2020, 3, 1), storedExperience.StartMonth);
        Assert.Equal(new DateOnly(2022, 6, 1), storedExperience.EndMonth);
        Assert.Equal("Thành tích", Assert.Single(storedExperience.Achievements).Vi);
        Assert.Equal(3, (await reader.Skills.SingleAsync()).DisplayOrder);
    }

    [Fact]
    public async Task A_slug_is_unique_in_each_table_also_against_the_trash()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var trashed = Project.Create(ContentDb.ProjectDraft("taken"));
        await db.SaveAsync(trashed);
        await using (var context = db.NewContext())
        {
            context.Projects.Remove(await context.Projects.SingleAsync());
            await context.SaveChangesAsync();
        }

        var again = await db.RefusedAsync(Project.Create(ContentDb.ProjectDraft("taken")));
        await db.SaveAsync(Post.Create(ContentDb.PostDraft("taken")));
        var post = await db.RefusedAsync(Post.Create(ContentDb.PostDraft("taken")));
        await db.SaveAsync(SitePage.Create(ContentDb.PageDraft("taken")));
        var page = await db.RefusedAsync(SitePage.Create(ContentDb.PageDraft("taken")));

        Assert.Equal(UniqueViolation, again.SqlState);
        Assert.Equal(UniqueViolation, post.SqlState);
        Assert.Equal(UniqueViolation, page.SqlState);
        Assert.Equal(1, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM projects"));
    }

    [Fact]
    public async Task There_is_at_most_one_profile()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await db.SaveAsync(Profile.Create(ContentDb.ProfileDraft()));

        var second = await db.RefusedAsync(Profile.Create(ContentDb.ProfileDraft()));

        Assert.Equal(UniqueViolation, second.SqlState);
    }

    [Theory]
    [InlineData("status", "'archived'")]
    [InlineData("scheduled_at", "'scheduled'")]
    [InlineData("published_at", "'published'")]
    public async Task The_database_refuses_an_unknown_status_and_a_status_without_its_instant(string constraint, string status)
    {
        var db = await ContentDb.CreateAsync(postgres);

        foreach (var table in new[] { "projects", "posts", "site_pages" })
        {
            var error = await Assert.ThrowsAsync<PostgresException>(() => RawInsertAsync(db, table, "x", status, "NULL", "NULL", "NULL"));
            Assert.Equal(CheckViolation, error.SqlState);
            Assert.Equal($"ck_{table}_{constraint}", error.ConstraintName);
        }
    }

    [Theory]
    [InlineData("''")]
    [InlineData("'   '")]
    [InlineData("E'\\t\\n'")]
    public async Task The_database_refuses_a_blank_text_in_a_language_column(string blank)
    {
        var db = await ContentDb.CreateAsync(postgres);

        foreach (var table in new[] { "projects", "posts", "site_pages" })
        {
            var error = await Assert.ThrowsAsync<PostgresException>(
                () => RawInsertAsync(db, table, "x", "'draft'", "NULL", "NULL", blank));
            Assert.Equal(CheckViolation, error.SqlState);
            Assert.EndsWith("_text_not_blank", error.ConstraintName);
        }
    }

    [Fact]
    public async Task The_database_accepts_a_null_language_and_a_valid_row()
    {
        var db = await ContentDb.CreateAsync(postgres);

        await RawInsertAsync(db, "projects", "x", "'draft'", "NULL", "NULL", "NULL");
        await RawInsertAsync(db, "posts", "x", "'published'", "NULL", "now()", "'Tiêu đề'");

        Assert.Equal(1, await postgres.ScalarAsync<long>(db.Database.Name, "SELECT count(*) FROM posts WHERE title_en IS NULL"));
    }

    [Fact]
    public async Task Deleting_a_project_or_post_keeps_the_row_and_the_timestamps_follow_the_clock()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var project = Project.Create(ContentDb.ProjectDraft("trash-me"));
        await db.SaveAsync(project);
        db.Clock.Advance(TimeSpan.FromHours(2));

        await using (var context = db.NewContext())
        {
            context.Projects.Remove(await context.Projects.SingleAsync());
            await context.SaveChangesAsync();
        }

        await using var reader = db.NewContext();
        Assert.Empty(await reader.Projects.ToListAsync());
        var kept = await reader.Projects.IgnoreQueryFilters().SingleAsync();
        Assert.Equal(ContentDb.Start, kept.CreatedAt);
        Assert.Equal(ContentDb.Start.AddHours(2), kept.UpdatedAt);
        Assert.Equal(ContentDb.Start.AddHours(2), kept.DeletedAt);
        Assert.Equal(1, kept.Version);
    }

    private async Task RawInsertAsync(
        ContentDb db,
        string table,
        string slug,
        string status,
        string scheduledAt,
        string publishedAt,
        string title)
    {
        var extra = table == "projects" ? ", metrics, tags, featured" : table == "posts" ? ", tags" : string.Empty;
        var extraValues = table == "projects" ? ", '[]', '[]', false" : table == "posts" ? ", '[]'" : string.Empty;
        var sql = $"INSERT INTO {table} (id, slug, status, scheduled_at, published_at, title_vi, version, created_at, updated_at{extra}) "
            + $"VALUES (gen_random_uuid(), '{slug}', {status}, {scheduledAt}, {publishedAt}, {title}, 1, now(), now(){extraValues})";
        await postgres.ExecuteAsAdminAsync(sql, db.Database.Name);
    }
}
