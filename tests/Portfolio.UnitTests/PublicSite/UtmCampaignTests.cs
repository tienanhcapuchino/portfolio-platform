using Portfolio.Application.Cv;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>PS34: what becomes the campaign of the CvDownloaded event.</summary>
public sealed class UtmCampaignTests
{
    [Theory]
    [InlineData("linkedin", "linkedin")]
    [InlineData("  Spring-2026 ", "spring-2026")]
    [InlineData("a", "a")]
    [InlineData("a-b-c", "a-b-c")]
    public void A_valid_value_is_trimmed_and_lower_cased(string input, string expected) =>
        Assert.Equal(expected, UtmCampaign.Normalize(input));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("-start")]
    [InlineData("end-")]
    [InlineData("double--hyphen")]
    [InlineData("under_score")]
    [InlineData("has space")]
    [InlineData("dấu")]
    [InlineData("a.b")]
    [InlineData("<script>")]
    public void A_value_that_breaks_the_rule_is_unknown(string? input) =>
        Assert.Null(UtmCampaign.Normalize(input));

    [Fact]
    public void The_limit_is_64_characters()
    {
        Assert.Equal(new string('a', 64), UtmCampaign.Normalize(new string('a', 64)));
        Assert.Null(UtmCampaign.Normalize(new string('a', 65)));
    }

    [Fact]
    public void A_non_ascii_letter_that_lower_cases_to_ascii_is_not_accepted() =>
        Assert.Null(UtmCampaign.Normalize("K"));
}
