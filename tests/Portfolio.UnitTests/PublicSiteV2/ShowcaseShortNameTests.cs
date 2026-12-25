using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSiteV2;

/// <summary>The short name of a project is a text per language, checked and published like every other bilingual text.</summary>
[Trait("Unit", "u15-public-site-v2")]
public sealed class ShowcaseShortNameTests
{
    [Fact]
    public void A_language_that_is_not_public_has_no_short_name()
    {
        var showcase = new ProjectShowcase { ShortName = new LocalizedText("Server nhà máy", "Factory server") };

        var shown = showcase.ForLanguages(vietnamese: false, english: true);

        Assert.Null(shown.ShortName.Vi);
        Assert.Equal("Factory server", shown.ShortName.En);
    }

    [Fact]
    public void Each_language_has_the_limit_and_takes_no_control_character()
    {
        var showcase = new ProjectShowcase { ShortName = new LocalizedText(new string('a', ProjectShowcase.ShortNameMaxLength + 1), "Factory\nserver") };

        var issues = ProjectShowcase.Validate(showcase, "showcase");

        Assert.Equal(
            [new ContentIssue("showcase.shortName", ContentIssue.TooLong, ContentLanguage.Vi), new ContentIssue("showcase.shortName", ContentIssue.Invalid, ContentLanguage.En)],
            issues);
    }
}
