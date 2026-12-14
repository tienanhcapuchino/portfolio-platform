using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Content.Seeding;

namespace Portfolio.UnitTests.Content;

[Trait("Unit", "u6-admin-content")]
public sealed class CvSeedPrivacyTests
{
    private static SitePage Privacy() =>
        Assert.Single(CvContent.Build(DateTimeOffset.UtcNow).Pages, page => page.Slug == "privacy");

    [Fact]
    public void The_cv_seed_has_one_privacy_page_so_the_admin_has_a_page_to_edit()
    {
        Assert.Single(CvContent.Build(DateTimeOffset.UtcNow).Pages);
        Assert.Equal("privacy", Privacy().Slug);
    }

    [Fact]
    public void The_privacy_page_is_a_draft_in_both_languages_until_the_owner_publishes_it()
    {
        var publication = Privacy().Publication;

        Assert.Equal(LanguageVisibility.Draft, publication.ViVisible);
        Assert.Equal(LanguageVisibility.Draft, publication.EnVisible);
        Assert.False(publication.AnyPublished);
    }

    [Fact]
    public void The_privacy_page_has_a_title_and_a_text_in_both_languages_that_state_the_retention_of_6_months()
    {
        var page = Privacy();

        Assert.False(string.IsNullOrWhiteSpace(page.Title.Vi));
        Assert.False(string.IsNullOrWhiteSpace(page.Title.En));
        Assert.Contains("6 tháng", page.Body.Vi, StringComparison.Ordinal);
        Assert.Contains("6 months", page.Body.En, StringComparison.Ordinal);
        Assert.Contains("Turnstile", page.Body.Vi, StringComparison.Ordinal);
        Assert.Contains("Turnstile", page.Body.En, StringComparison.Ordinal);
    }
}
