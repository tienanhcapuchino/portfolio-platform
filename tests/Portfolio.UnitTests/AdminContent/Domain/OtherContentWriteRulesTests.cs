using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.AdminContent.Domain;

/// <summary>Write rules of the site page, the profile, experiences and skills (BR5, BR6, BR7, BR8).</summary>
[Trait("Unit", "u6-admin-content")]
public sealed class OtherContentWriteRulesTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 13, 8, 0, 0, TimeSpan.Zero);

    private static SitePage Page() => SitePage.Create(new SitePageDraft("privacy", PublicationState.Draft)
    {
        Title = new LocalizedText("Riêng tư", "Privacy"),
        Body = new LocalizedText("Nội dung", "Body"),
    });

    [Fact]
    public void A_page_needs_only_a_title_and_a_body_to_be_published()
    {
        var page = Page();

        var result = page.Publish([ContentLanguage.Vi, ContentLanguage.En], Now);

        Assert.True(result.Succeeded);
        Assert.True(page.IsShownIn(ContentLanguage.En));
    }

    [Fact]
    public void A_page_keeps_its_slug_and_raises_the_version_when_edited()
    {
        var page = Page();

        var issues = page.Edit(new LocalizedText("Mới", "New"), new LocalizedText("Thân", "Text"));

        Assert.Empty(issues);
        Assert.Equal("privacy", page.Slug);
        Assert.Equal(2, page.Version);
    }

    [Fact]
    public void A_page_title_over_120_characters_is_refused()
    {
        var issues = Page().Edit(new LocalizedText(new string('a', 121), "x"), new LocalizedText("a", "b"));

        Assert.Equal([new ContentIssue("title", ContentIssue.TooLong, ContentLanguage.Vi)], issues);
    }

    [Fact]
    public void A_published_page_language_cannot_lose_its_body()
    {
        var page = Page();
        page.Publish([ContentLanguage.En], Now);

        var issues = page.Edit(new LocalizedText("a", "b"), new LocalizedText("a", null));

        Assert.Equal([new ContentIssue("body", ContentIssue.MissingField, ContentLanguage.En)], issues);
    }

    [Fact]
    public void The_profile_needs_a_name_in_both_languages()
    {
        var profile = Profile.Create(new ProfileDraft(new LocalizedText("A", "B")));

        var issues = profile.Update(new ProfileDraft(new LocalizedText("A", null)));

        Assert.Equal([new ContentIssue("fullName", ContentIssue.MissingField, ContentLanguage.En)], issues);
        Assert.Equal(1, profile.Version);
    }

    [Fact]
    public void A_profile_save_replaces_the_text_and_links_and_raises_the_version()
    {
        var profile = Profile.Create(new ProfileDraft(new LocalizedText("A", "B")));

        var issues = profile.Update(new ProfileDraft(new LocalizedText("C", "D"))
        {
            Headline = new LocalizedText("Một", null),
            Links = [new ProfileLink(ProfileLinkKind.Email, null, "mailto:a@b.vn", 0), new ProfileLink(ProfileLinkKind.Github, "Mã", "https://github.com/x", 1)],
        });

        Assert.Empty(issues);
        Assert.Equal(2, profile.Version);
        Assert.Equal(2, profile.Links.Count);
        Assert.Equal("Một", profile.Headline.Vi);
    }

    [Theory]
    [InlineData(120, true)]
    [InlineData(121, false)]
    public void The_profile_name_limit_is_120(int length, bool fits)
    {
        var profile = Profile.Create(new ProfileDraft(new LocalizedText("A", "B")));

        var issues = profile.Update(new ProfileDraft(new LocalizedText(new string('a', length), "B")));

        Assert.Equal(fits, issues.Count == 0);
    }

    [Fact]
    public void Two_profile_links_in_one_position_are_refused()
    {
        var profile = Profile.Create(new ProfileDraft(new LocalizedText("A", "B")));

        var issues = profile.Update(new ProfileDraft(new LocalizedText("A", "B"))
        {
            Links = [new ProfileLink(ProfileLinkKind.Website, null, "https://a.vn", 0), new ProfileLink(ProfileLinkKind.Other, null, "https://b.vn", 0)],
        });

        Assert.Equal([new ContentIssue("links", ContentIssue.Invalid)], issues);
    }

    [Theory]
    [InlineData(ProfileLinkKind.Email, "https://a.vn")]
    [InlineData(ProfileLinkKind.Website, "mailto:a@b.vn")]
    [InlineData(ProfileLinkKind.Website, "javascript:alert(1)")]
    [InlineData(ProfileLinkKind.Website, "https://a b.vn")]
    public void A_link_of_the_wrong_kind_of_address_is_refused(ProfileLinkKind kind, string url)
    {
        Assert.Throws<ContentValidationException>(() => new ProfileLink(kind, null, url, 0));
    }

    private static ExperienceDraft Experience(string? organizationEn = "Company", DateOnly? end = null, string? achievementEn = "Done") =>
        new(ExperienceKind.Work, new LocalizedText("Công ty", organizationEn), new LocalizedText("Kỹ sư", "Engineer"), new DateOnly(2020, 3, 15), 4)
        {
            EndMonth = end,
            Achievements = [new LocalizedText("Xong", achievementEn)],
        };

    [Fact]
    public void An_experience_needs_organization_and_role_in_both_languages()
    {
        var issues = Portfolio.Domain.Content.Experience.Validate(Experience(organizationEn: null));

        Assert.Equal([new ContentIssue("organization", ContentIssue.MissingField, ContentLanguage.En)], issues);
    }

    [Fact]
    public void An_achievement_needs_both_languages()
    {
        var issues = Portfolio.Domain.Content.Experience.Validate(Experience(achievementEn: null));

        Assert.Equal([new ContentIssue("achievements", ContentIssue.MissingField, ContentLanguage.En)], issues);
    }

    [Fact]
    public void The_end_month_may_not_be_before_the_start_month_but_may_be_the_same()
    {
        Assert.Equal([new ContentIssue("endMonth", ContentIssue.Invalid)], Portfolio.Domain.Content.Experience.Validate(Experience(end: new DateOnly(2020, 2, 1))));
        Assert.Empty(Portfolio.Domain.Content.Experience.Validate(Experience(end: new DateOnly(2020, 3, 31))));
    }

    [Fact]
    public void Updating_an_experience_keeps_its_position_and_raises_the_version()
    {
        var experience = Portfolio.Domain.Content.Experience.Create(Experience());

        var issues = experience.Update(Experience(organizationEn: "Other") with { DisplayOrder = 99 });

        Assert.Empty(issues);
        Assert.Equal(4, experience.DisplayOrder);
        Assert.Equal(2, experience.Version);
        Assert.Equal("Other", experience.Organization.En);
    }

    [Fact]
    public void Moving_an_experience_sets_its_position_and_raises_the_version()
    {
        var experience = Portfolio.Domain.Content.Experience.Create(Experience());

        experience.MoveTo(0);

        Assert.Equal(0, experience.DisplayOrder);
        Assert.Equal(2, experience.Version);
    }

    [Theory]
    [InlineData(80, true)]
    [InlineData(81, false)]
    public void A_skill_name_is_at_most_80_characters(int length, bool fits)
    {
        var issues = Skill.Validate(new SkillDraft(new LocalizedText(new string('a', length), "x"), new LocalizedText("g", "g"), 0));

        Assert.Equal(fits, issues.Count == 0);
    }

    [Fact]
    public void A_skill_needs_name_and_group_in_both_languages()
    {
        var issues = Skill.Validate(new SkillDraft(new LocalizedText("a", null), new LocalizedText(null, "g"), 0));

        Assert.Equal(2, issues.Count);
    }

    [Fact]
    public void Updating_a_skill_raises_the_version_and_keeps_the_position()
    {
        var skill = Skill.Create(new SkillDraft(new LocalizedText("a", "b"), new LocalizedText("c", "d"), 7));

        Assert.Empty(skill.Update(new SkillDraft(new LocalizedText("x", "y"), new LocalizedText("c", "d"), 0)));

        Assert.Equal(7, skill.DisplayOrder);
        Assert.Equal(2, skill.Version);
    }

    [Fact]
    public void The_publication_value_keeps_the_earliest_instant_of_the_two_languages()
    {
        var publication = new PublicationByLanguage().WithPublished(ContentLanguage.En, Now.AddDays(2)).WithPublished(ContentLanguage.Vi, Now);

        Assert.Equal(Now, publication.EarliestFirstPublishedAt);
        Assert.Equal(Now.AddDays(2), publication.FirstPublishedAt(ContentLanguage.En));
    }
}
