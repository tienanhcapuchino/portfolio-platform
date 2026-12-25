using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Portfolio.Domain.Content;

namespace Portfolio.Infrastructure.Content;

/// <summary>
/// Tables of the Content model. A bilingual field is a pair of columns; the database refuses blank
/// text in them, unknown statuses and a status without its instant.
/// </summary>
internal static class ContentModelConfiguration
{
    /// <summary>Compares slugs byte by byte, whatever the language settings of the database.</summary>
    private const string ByteOrder = "C";

    public static ModelBuilder ApplyContentModel(this ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Profile>(ConfigureProfile);
        modelBuilder.Entity<Experience>(ConfigureExperience);
        modelBuilder.Entity<Skill>(ConfigureSkill);
        modelBuilder.Entity<Project>(ConfigureProject);
        modelBuilder.Entity<Post>(ConfigurePost);
        modelBuilder.Entity<SitePage>(ConfigureSitePage);
        return modelBuilder;
    }

    private static void ConfigureProfile(EntityTypeBuilder<Profile> profile)
    {
        // At most one row: the migration adds a unique index on a constant expression.
        profile.ToTable("profile", table => NotBlank(table, "profile", "full_name", "headline", "summary"));
        Localized(profile, item => item.FullName, "full_name", Profile.FullNameMaxLength);
        Localized(profile, item => item.Headline, "headline", Profile.HeadlineMaxLength);
        Localized(profile, item => item.Summary, "summary", Profile.SummaryMaxLength);
        // New in U15 (ADR-0044): nullable columns and a default, so the image of the release before it still runs on the new schema.
        Localized(profile, item => item.Statement, "statement", Profile.StatementMaxLength);
        profile.Property(item => item.Hobbies).IsJsonList();
        profile.Property(item => item.Hobbies).HasDefaultValueSql("'[]'::jsonb");
        profile.Property(item => item.Showcase).HasColumnName("showcase").IsJsonDocument();
        profile.Property(item => item.Links).IsJsonList();
        profile.Property(item => item.AvatarMediaId);
        profile.Property(item => item.Version);
    }

    private static void ConfigureExperience(EntityTypeBuilder<Experience> experience)
    {
        experience.ToTable("experiences", table =>
        {
            table.HasCheckConstraint("ck_experiences_kind", "kind IN ('work', 'education', 'freelance')");
            NotBlank(table, "experiences", "organization", "role", "description");
        });
        experience.Property(item => item.Kind)
            .HasMaxLength(16)
            .HasConversion(
                kind => kind == ExperienceKind.Work ? "work" : kind == ExperienceKind.Freelance ? "freelance" : "education",
                text => text == "work" ? ExperienceKind.Work : text == "freelance" ? ExperienceKind.Freelance : ExperienceKind.Education);
        Localized(experience, item => item.Organization, "organization", Experience.NameMaxLength);
        Localized(experience, item => item.Role, "role", Experience.NameMaxLength);
        experience.Property(item => item.StartMonth);
        experience.Property(item => item.EndMonth);
        Localized(experience, item => item.Description, "description", Experience.DescriptionMaxLength);
        experience.Property(item => item.Achievements).IsJsonList();
        // New column with a default, so the image of the release before it still runs on the new schema.
        experience.Property(item => item.HideDates).HasDefaultValue(false);
        experience.Property(item => item.DisplayOrder);
        experience.Property(item => item.Version);
    }

    private static void ConfigureSkill(EntityTypeBuilder<Skill> skill)
    {
        skill.ToTable("skills", table => NotBlank(table, "skills", "name", "group"));
        Localized(skill, item => item.Name, "name", Skill.NameMaxLength);
        Localized(skill, item => item.Group, "group", Skill.NameMaxLength);
        skill.Property(item => item.DisplayOrder);
        skill.HasIndex(item => new { item.DisplayOrder, item.Id }).HasDatabaseName("ix_skills_display_order_id");
        skill.Property(item => item.Version);
    }

    private static void ConfigureProject(EntityTypeBuilder<Project> project)
    {
        project.ToTable("projects", table =>
        {
            PublicationConstraints(table, "projects");
            NotBlank(table, "projects", "title", "summary", "body", "scale", "architecture", "trade_offs", "measured_results");
        });
        Publishable(project);
        LanguagePublication(project, "projects");
        Localized(project, item => item.Summary, "summary", Project.SummaryMaxLength);
        project.ComplexProperty(item => item.ProductionSystem, block =>
        {
            block.IsRequired();
            Part(block, item => item.Scale, "scale");
            Part(block, item => item.Architecture, "architecture");
            Part(block, item => item.TradeOffs, "trade_offs");
            Part(block, item => item.MeasuredResults, "measured_results");
        });
        project.Property(item => item.Metrics).IsJsonList();
        project.Property(item => item.Tags).IsJsonList();
        project.Property(item => item.Featured);
        // New in U15 (ADR-0044, ADR-0045): every column is nullable or has a default.
        Localized(project, item => item.CaseTitle, "case_title", Project.CaseTitleMaxLength);
        Localized(project, item => item.CaseLead, "case_lead", Project.CaseLeadMaxLength);
        Localized(project, item => item.Place, "place", Project.PlaceMaxLength);
        project.Property(item => item.StartMonth).HasColumnName("start_month");
        project.Property(item => item.EndMonth).HasColumnName("end_month");
        project.Property(item => item.FlowScenario).HasColumnName("flow_scenario").IsJsonDocument();
        project.Property(item => item.Showcase).HasColumnName("showcase").IsJsonDocument();
        project.Property(item => item.RepositoryUrl).HasMaxLength(ContentRules.UrlMaxLength);
        project.Property(item => item.DemoUrl).HasMaxLength(ContentRules.UrlMaxLength);
        project.Property(item => item.CoverMediaId);
        project.Property(item => item.DeletedAt);
        // The admin list (20 rows a page, newest change first) reads in index order (NFR17).
        project.HasIndex(item => new { item.UpdatedAt, item.Id }).HasDatabaseName("ix_projects_updated_at_id").IsDescending(true, true);
    }

    private static void ConfigurePost(EntityTypeBuilder<Post> post)
    {
        post.ToTable("posts", table =>
        {
            PublicationConstraints(table, "posts");
            NotBlank(table, "posts", "title", "excerpt", "body");
        });
        Publishable(post);
        Localized(post, item => item.Excerpt, "excerpt", Post.ExcerptMaxLength);
        post.Property(item => item.Tags).IsJsonList();
        post.Property(item => item.CoverMediaId);
        post.Property(item => item.DeletedAt);
    }

    private static void ConfigureSitePage(EntityTypeBuilder<SitePage> page)
    {
        page.ToTable("site_pages", table =>
        {
            PublicationConstraints(table, "site_pages");
            NotBlank(table, "site_pages", "title", "body");
        });
        Publishable(page);
        LanguagePublication(page, "site_pages");
    }

    private static void Publishable<T>(EntityTypeBuilder<T> item)
        where T : PublishableContent
    {
        item.Property(content => content.Slug).HasMaxLength(ContentRules.SlugMaxLength).UseCollation(ByteOrder);
        // Unique over every row, soft deleted ones included.
        item.HasIndex(content => content.Slug).IsUnique();
        item.Property(content => content.Status)
            .HasMaxLength(16)
            .HasConversion(status => StatusText(status), text => StatusOf(text));
        item.Property(content => content.ScheduledAt);
        item.Property(content => content.PublishedAt);
        item.Property(content => content.Version);
        Localized(item, content => content.Title, "title", PublishableContent.TitleMaxLength);
        Localized(item, content => content.Body, "body", PublishableContent.BodyMaxLength);
    }

    /// <summary>
    /// The publication per language (Q3): two states and two first-publication instants. The columns default to draft and null, so a
    /// release that does not know them still inserts rows (NFR12.1); the old general status stays and is written alongside (BR2.8).
    /// </summary>
    private static void LanguagePublication<T>(EntityTypeBuilder<T> item, string table)
        where T : LanguagePublishableContent
    {
        item.ToTable(table, builder =>
        {
            builder.HasCheckConstraint($"ck_{table}_vi_visible", "vi_visible IN ('draft', 'published')");
            builder.HasCheckConstraint($"ck_{table}_en_visible", "en_visible IN ('draft', 'published')");
        });
        item.ComplexProperty(content => content.Publication, publication =>
        {
            publication.IsRequired();
            Visible(publication.Property(value => value.ViVisible), "vi_visible");
            Visible(publication.Property(value => value.EnVisible), "en_visible");
            publication.Property(value => value.ViFirstPublishedAt).HasColumnName("vi_first_published_at");
            publication.Property(value => value.EnFirstPublishedAt).HasColumnName("en_first_published_at");
        });
    }

    private static void Visible(ComplexTypePropertyBuilder<LanguageVisibility> property, string column) =>
        property
            .HasColumnName(column)
            .HasMaxLength(16)
            .HasDefaultValueSql("'draft'")
            .HasConversion(
                state => state == LanguageVisibility.Published ? "published" : "draft",
                text => text == "published" ? LanguageVisibility.Published : LanguageVisibility.Draft);

    private static string StatusText(PublicationStatus status) => status switch
    {
        PublicationStatus.Draft => "draft",
        PublicationStatus.Scheduled => "scheduled",
        PublicationStatus.Published => "published",
        _ => throw new ArgumentOutOfRangeException(nameof(status)),
    };

    private static PublicationStatus StatusOf(string text) => text switch
    {
        "draft" => PublicationStatus.Draft,
        "scheduled" => PublicationStatus.Scheduled,
        "published" => PublicationStatus.Published,
        _ => throw new ArgumentOutOfRangeException(nameof(text)),
    };

    private static void Localized<T>(
        EntityTypeBuilder<T> item,
        Expression<Func<T, LocalizedText?>> property,
        string column,
        int maxLength)
        where T : class =>
        item.ComplexProperty(property, text =>
        {
            text.IsRequired();
            text.Property(value => value!.Vi).HasColumnName($"{column}_vi").HasMaxLength(maxLength);
            text.Property(value => value!.En).HasColumnName($"{column}_en").HasMaxLength(maxLength);
        });

    private static void Part(
        ComplexPropertyBuilder<ProductionSystemBlock> block,
        Expression<Func<ProductionSystemBlock, LocalizedText?>> property,
        string column) =>
        block.ComplexProperty(property, text =>
        {
            text.IsRequired();
            text.Property(value => value!.Vi).HasColumnName($"{column}_vi").HasMaxLength(ProductionSystemBlock.PartMaxLength);
            text.Property(value => value!.En).HasColumnName($"{column}_en").HasMaxLength(ProductionSystemBlock.PartMaxLength);
        });

    private static void PublicationConstraints<T>(TableBuilder<T> table, string name)
        where T : class
    {
        table.HasCheckConstraint($"ck_{name}_status", "status IN ('draft', 'scheduled', 'published')");
        table.HasCheckConstraint($"ck_{name}_scheduled_at", "status <> 'scheduled' OR scheduled_at IS NOT NULL");
        table.HasCheckConstraint($"ck_{name}_published_at", "status <> 'published' OR published_at IS NOT NULL");
    }

    private static void NotBlank<T>(TableBuilder<T> table, string name, params string[] fields)
        where T : class
    {
        var conditions = fields
            .SelectMany(field => new[] { $"{field}_vi", $"{field}_en" })
            .Select(column => $"({column} IS NULL OR {column} ~ '[^[:space:]]')");
        table.HasCheckConstraint($"ck_{name}_text_not_blank", string.Join(" AND ", conditions));
    }
}
