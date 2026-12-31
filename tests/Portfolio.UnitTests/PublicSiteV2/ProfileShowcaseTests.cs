using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSiteV2;

/// <summary>Lot 19: the availability line of the profile.</summary>
[Trait("Unit", "u15-public-site-v2")]
public sealed class ProfileShowcaseTests
{
    private static List<ContentIssue> Validate(string vi, string en) =>
        ProfileShowcase.Validate(new ProfileShowcase { AvailabilityLine = new LocalizedText(vi, en) }, "showcase");

    [Fact]
    public void The_availability_line_takes_120_characters_and_no_more()
    {
        Assert.Empty(Validate(new string('a', 120), new string('b', 120)));

        var issues = Validate(new string('a', 121), "ok");

        var issue = Assert.Single(issues);
        Assert.Equal("showcase.availabilityLine", issue.Field);
        Assert.Equal(ContentIssue.TooLong, issue.Code);
    }

    [Fact]
    public void The_availability_line_is_one_line() =>
        Assert.Equal(ContentIssue.Invalid, Assert.Single(Validate("ok", "two\nlines")).Code);

    [Fact]
    public void A_missing_line_is_empty_and_a_language_not_shown_is_left_out()
    {
        Assert.Equal(LocalizedText.Empty, new ProfileShowcase { AvailabilityLine = null! }.Normalized().AvailabilityLine);

        var shown = new ProfileShowcase { AvailabilityLine = new LocalizedText("Từ xa", "Remote") }.ForLanguages(vietnamese: false, english: true);

        Assert.Equal(new LocalizedText(null, "Remote"), shown.AvailabilityLine);
    }
}
