using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.Content;

[Trait("Unit", "u2-content-api")]
public sealed class ContentModelTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("\t\n")]
    public void A_blank_language_version_is_stored_as_null(string? blank)
    {
        var text = new LocalizedText(blank, "kept");

        Assert.Null(text.Vi);
        Assert.Equal("kept", text.En);
        Assert.False(text.IsEmpty);
        Assert.True(new LocalizedText(blank, blank).IsEmpty);
    }

    [Fact]
    public void Text_that_has_a_value_is_kept_exactly()
    {
        var text = new LocalizedText("  Xin chào  ", "Hello");

        Assert.Equal("  Xin chào  ", text.Vi);
    }

    [Theory]
    [InlineData("a")]
    [InlineData("case-study-2")]
    [InlineData("a1-b2-c3")]
    [InlineData("0")]
    public void A_slug_of_lower_case_letters_digits_and_single_hyphens_is_accepted(string slug)
    {
        Assert.True(ContentRules.IsValidSlug(slug));
        Assert.Equal(slug, Project.Create(ContentSamples.ProjectDraft(slug)).Slug);
    }

    [Theory]
    [InlineData("")]
    [InlineData("-leading")]
    [InlineData("trailing-")]
    [InlineData("double--hyphen")]
    [InlineData("Upper")]
    [InlineData("under_score")]
    [InlineData("space here")]
    [InlineData("dấu")]
    [InlineData("new\nline")]
    [InlineData("trailing-newline\n")]
    [InlineData("a/b")]
    public void A_malformed_slug_is_refused_and_named(string slug)
    {
        Assert.False(ContentRules.IsValidSlug(slug));

        var error = Assert.Throws<ContentValidationException>(() => Project.Create(ContentSamples.ProjectDraft(slug)));

        Assert.Equal("slug", error.Field);
    }

    [Fact]
    public void A_slug_is_at_most_one_hundred_characters()
    {
        Assert.True(ContentRules.IsValidSlug(ContentSamples.Text(100)));
        Assert.False(ContentRules.IsValidSlug(ContentSamples.Text(101)));
        Assert.False(ContentRules.IsValidSlug(null));
    }

    [Fact]
    public void A_scheduled_item_needs_a_scheduled_instant_and_a_published_item_a_published_instant()
    {
        var scheduled = new ProjectDraft("p", new PublicationState(PublicationStatus.Scheduled));
        var published = new ProjectDraft("p", new PublicationState(PublicationStatus.Published));

        Assert.Equal("scheduledAt", Assert.Throws<ContentValidationException>(() => Project.Create(scheduled)).Field);
        Assert.Equal("publishedAt", Assert.Throws<ContentValidationException>(() => Project.Create(published)).Field);
        Assert.Equal(
            "status",
            Assert.Throws<ContentValidationException>(
                () => Project.Create(new ProjectDraft("p", new PublicationState((PublicationStatus)9)))).Field);
    }

    [Fact]
    public void Instants_are_stored_in_utc()
    {
        var local = new DateTimeOffset(2026, 12, 5, 16, 0, 0, TimeSpan.FromHours(7));

        var post = Post.Create(new PostDraft("p", PublicationState.Scheduled(local)));

        Assert.Equal(TimeSpan.Zero, post.ScheduledAt!.Value.Offset);
        Assert.Equal(local, post.ScheduledAt);
    }

    [Fact]
    public void A_new_item_has_a_version_7_key_and_version_one()
    {
        var project = Project.Create(ContentSamples.ProjectDraft());

        Assert.Equal(7, project.Id.Version);
        Assert.Equal(1, project.Version);
        Assert.Null(project.DeletedAt);
        Assert.NotEqual(project.Id, Project.Create(ContentSamples.ProjectDraft("another")).Id);
    }

    [Theory]
    [InlineData("title", 201)]
    [InlineData("body", 100_001)]
    [InlineData("summary", 501)]
    public void A_project_text_over_its_limit_is_refused_in_either_language(string field, int length)
    {
        var tooLong = new LocalizedText("ok", ContentSamples.Text(length));
        var draft = field switch
        {
            "title" => ContentSamples.ProjectDraft() with { Title = tooLong },
            "body" => ContentSamples.ProjectDraft() with { Body = tooLong },
            _ => ContentSamples.ProjectDraft() with { Summary = tooLong },
        };

        Assert.Equal(field, Assert.Throws<ContentValidationException>(() => Project.Create(draft)).Field);
    }

    [Fact]
    public void A_text_exactly_at_its_limit_is_accepted()
    {
        var draft = ContentSamples.PostDraft() with
        {
            Title = new LocalizedText(ContentSamples.Text(200), null),
            Excerpt = new LocalizedText(null, ContentSamples.Text(500)),
            Body = new LocalizedText(ContentSamples.Text(100_000), null),
        };

        Assert.Equal(200, Post.Create(draft).Title.Vi!.Length);
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("data:text/html,<script>1</script>")]
    [InlineData("ftp://example.com/file")]
    [InlineData("file:///etc/passwd")]
    [InlineData("/relative/path")]
    [InlineData("example.com")]
    [InlineData("https://exa mple.com")]
    [InlineData(" https://example.com")]
    [InlineData("mailto:someone@example.com")]
    public void An_external_project_link_must_be_an_absolute_http_or_https_address(string url)
    {
        var repository = ContentSamples.ProjectDraft() with { RepositoryUrl = url };
        var demo = ContentSamples.ProjectDraft() with { DemoUrl = url };

        Assert.Equal("repositoryUrl", Assert.Throws<ContentValidationException>(() => Project.Create(repository)).Field);
        Assert.Equal("demoUrl", Assert.Throws<ContentValidationException>(() => Project.Create(demo)).Field);
    }

    [Fact]
    public void Project_links_are_optional_and_blank_means_none()
    {
        var project = Project.Create(ContentSamples.ProjectDraft() with { RepositoryUrl = " ", DemoUrl = "https://example.com/demo" });

        Assert.Null(project.RepositoryUrl);
        Assert.Equal("https://example.com/demo", project.DemoUrl);
    }

    [Fact]
    public void An_email_link_is_a_mailto_address_and_other_links_are_web_addresses()
    {
        Assert.Equal("mailto:a@example.com", new ProfileLink(ProfileLinkKind.Email, null, "mailto:a@example.com", 0).Url);
        Assert.Equal("https://github.com/x", new ProfileLink(ProfileLinkKind.Github, "GitHub", "https://github.com/x", 1).Url);
        Assert.Equal("links.url", Assert.Throws<ContentValidationException>(
            () => new ProfileLink(ProfileLinkKind.Email, null, "https://example.com", 0)).Field);
        Assert.Equal("links.url", Assert.Throws<ContentValidationException>(
            () => new ProfileLink(ProfileLinkKind.Website, null, "mailto:a@example.com", 0)).Field);
        Assert.Equal("links.url", Assert.Throws<ContentValidationException>(
            () => new ProfileLink(ProfileLinkKind.Other, null, "javascript:1", 0)).Field);
        Assert.Equal("links.url", Assert.Throws<ContentValidationException>(
            () => new ProfileLink(ProfileLinkKind.Email, null, "mailto:", 0)).Field);
    }

    [Fact]
    public void A_link_label_is_at_most_sixty_characters_and_blank_means_none()
    {
        Assert.Null(new ProfileLink(ProfileLinkKind.Website, "  ", "https://example.com", 0).Label);
        Assert.Equal("links.label", Assert.Throws<ContentValidationException>(
            () => new ProfileLink(ProfileLinkKind.Website, ContentSamples.Text(61), "https://example.com", 0)).Field);
    }

    [Fact]
    public void The_end_month_may_not_precede_the_start_month_and_months_are_first_days()
    {
        var current = Experience.Create(ContentSamples.ExperienceDraft() with { StartMonth = new DateOnly(2020, 3, 17) });
        var sameMonth = Experience.Create(ContentSamples.ExperienceDraft() with { EndMonth = new DateOnly(2020, 3, 31) });
        var before = ContentSamples.ExperienceDraft() with { EndMonth = new DateOnly(2020, 2, 28) };

        Assert.Equal(new DateOnly(2020, 3, 1), current.StartMonth);
        Assert.Null(current.EndMonth);
        Assert.Equal(new DateOnly(2020, 3, 1), sameMonth.EndMonth);
        Assert.Equal("endMonth", Assert.Throws<ContentValidationException>(() => Experience.Create(before)).Field);
    }

    [Fact]
    public void An_experience_needs_an_organization_and_a_role_in_at_least_one_language()
    {
        var withoutOrganization = ContentSamples.ExperienceDraft() with { Organization = LocalizedText.Empty };
        var withoutRole = ContentSamples.ExperienceDraft() with { Role = new LocalizedText(" ", null) };

        Assert.Equal("organization", Assert.Throws<ContentValidationException>(() => Experience.Create(withoutOrganization)).Field);
        Assert.Equal("role", Assert.Throws<ContentValidationException>(() => Experience.Create(withoutRole)).Field);
    }

    [Fact]
    public void Achievements_keep_their_order_and_each_needs_a_value_within_the_limit()
    {
        var kept = Experience.Create(ContentSamples.ExperienceDraft() with
        {
            Achievements = [new LocalizedText("b", null), new LocalizedText(null, "a")],
        });

        Assert.Equal(["b", null], kept.Achievements.Select(item => item.Vi));
        Assert.Equal("achievements", Assert.Throws<ContentValidationException>(() => Experience.Create(
            ContentSamples.ExperienceDraft() with { Achievements = [LocalizedText.Empty] })).Field);
        Assert.Equal("achievements", Assert.Throws<ContentValidationException>(() => Experience.Create(
            ContentSamples.ExperienceDraft() with { Achievements = [new LocalizedText(ContentSamples.Text(501), null)] })).Field);
    }

    [Fact]
    public void A_display_order_is_not_negative()
    {
        Assert.Equal("displayOrder", Assert.Throws<ContentValidationException>(
            () => Experience.Create(ContentSamples.ExperienceDraft() with { DisplayOrder = -1 })).Field);
        Assert.Equal("displayOrder", Assert.Throws<ContentValidationException>(
            () => Skill.Create(new SkillDraft(ContentSamples.Both(), ContentSamples.Both(), -1))).Field);
    }

    [Fact]
    public void A_skill_needs_a_name_and_a_group()
    {
        Assert.Equal("name", Assert.Throws<ContentValidationException>(
            () => Skill.Create(new SkillDraft(LocalizedText.Empty, ContentSamples.Both(), 0))).Field);
        Assert.Equal("group", Assert.Throws<ContentValidationException>(
            () => Skill.Create(new SkillDraft(ContentSamples.Both(), LocalizedText.Empty, 0))).Field);
        Assert.Equal(7, Skill.Create(new SkillDraft(ContentSamples.Both(), ContentSamples.Both(), 0)).Id.Version);
    }

    [Fact]
    public void A_profile_needs_a_full_name_and_keeps_its_links_in_display_order()
    {
        var profile = Profile.Create(ContentSamples.ProfileDraft() with
        {
            Links =
            [
                new ProfileLink(ProfileLinkKind.Website, null, "https://b.example.com", 2),
                new ProfileLink(ProfileLinkKind.Github, null, "https://github.com/x", 1),
            ],
        });

        Assert.Equal([1, 2], profile.Links.Select(link => link.DisplayOrder));
        Assert.Equal("fullName", Assert.Throws<ContentValidationException>(
            () => Profile.Create(new ProfileDraft(LocalizedText.Empty))).Field);
        Assert.Equal("links", Assert.Throws<ContentValidationException>(() => Profile.Create(ContentSamples.ProfileDraft() with
        {
            Links =
            [
                new ProfileLink(ProfileLinkKind.Website, null, "https://a.example.com", 1),
                new ProfileLink(ProfileLinkKind.Website, null, "https://b.example.com", 1),
            ],
        })).Field);
    }

    [Fact]
    public void Tags_are_ordered_and_neither_names_nor_positions_may_repeat()
    {
        var project = Project.Create(ContentSamples.ProjectDraft() with
        {
            Tags = [new Tag("b", 2), new Tag("a", 1)],
        });

        Assert.Equal(["a", "b"], project.Tags.Select(tag => tag.Name));
        Assert.Equal("tags", Assert.Throws<ContentValidationException>(() => Project.Create(ContentSamples.ProjectDraft() with
        {
            Tags = [new Tag("Docker", 1), new Tag("docker", 2)],
        })).Field);
        Assert.Equal("tags", Assert.Throws<ContentValidationException>(() => Post.Create(ContentSamples.PostDraft() with
        {
            Tags = [new Tag("a", 1), new Tag("b", 1)],
        })).Field);
        Assert.Equal("tags.name", Assert.Throws<ContentValidationException>(() => new Tag(ContentSamples.Text(41), 0)).Field);
        Assert.Equal("tags.name", Assert.Throws<ContentValidationException>(() => new Tag(" ", 0)).Field);
    }

    [Fact]
    public void Metrics_need_a_label_a_short_value_and_a_unique_position()
    {
        var project = Project.Create(ContentSamples.ProjectDraft() with
        {
            Metrics = [new ProjectMetric(new LocalizedText(null, "Users"), "1,200", 5), new ProjectMetric(ContentSamples.Both(), "9", 1)],
        });

        Assert.Equal(["9", "1,200"], project.Metrics.Select(metric => metric.Value));
        Assert.Equal("metrics.label", Assert.Throws<ContentValidationException>(
            () => new ProjectMetric(LocalizedText.Empty, "1", 0)).Field);
        Assert.Equal("metrics.value", Assert.Throws<ContentValidationException>(
            () => new ProjectMetric(ContentSamples.Both(), ContentSamples.Text(41), 0)).Field);
        Assert.Equal("metrics", Assert.Throws<ContentValidationException>(() => Project.Create(ContentSamples.ProjectDraft() with
        {
            Metrics = [new ProjectMetric(ContentSamples.Both(), "1", 1), new ProjectMetric(ContentSamples.Both(), "2", 1)],
        })).Field);
    }

    [Fact]
    public void The_running_system_block_holds_four_optional_parts_of_at_most_twenty_thousand_characters()
    {
        var block = new ProductionSystemBlock(new LocalizedText("quy mô", null), null, null, new LocalizedText(null, "results"));
        var project = Project.Create(ContentSamples.ProjectDraft() with { ProductionSystem = block });

        Assert.Equal("quy mô", project.ProductionSystem.Scale.Vi);
        Assert.True(project.ProductionSystem.Architecture.IsEmpty);
        Assert.True(Project.Create(ContentSamples.ProjectDraft()).ProductionSystem.Scale.IsEmpty);
        Assert.Equal("productionSystemBlock.tradeOffs", Assert.Throws<ContentValidationException>(
            () => new ProductionSystemBlock(null, null, new LocalizedText(ContentSamples.Text(20_001), null), null)).Field);
    }

    [Fact]
    public void A_cover_and_an_avatar_are_only_references()
    {
        var media = Guid.CreateVersion7();

        Assert.Equal(media, Project.Create(ContentSamples.ProjectDraft() with { CoverMediaId = media }).CoverMediaId);
        Assert.Equal(media, Post.Create(ContentSamples.PostDraft() with { CoverMediaId = media }).CoverMediaId);
        Assert.Equal(media, Profile.Create(ContentSamples.ProfileDraft() with { AvatarMediaId = media }).AvatarMediaId);
        Assert.Null(Post.Create(ContentSamples.PostDraft()).CoverMediaId);
    }

    [Fact]
    public void A_site_page_is_identified_by_its_slug_and_has_no_soft_delete()
    {
        var page = SitePage.Create(new SitePageDraft("privacy", PublicationState.Draft) { Title = ContentSamples.Both(), Body = ContentSamples.Both() });

        Assert.Equal("privacy", page.Slug);
        Assert.Equal(PublicationStatus.Draft, page.Status);
        Assert.IsNotAssignableFrom<Portfolio.Domain.Common.ISoftDeletable>(page);
    }
}
