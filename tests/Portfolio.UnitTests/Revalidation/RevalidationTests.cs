using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Revalidation;

namespace Portfolio.UnitTests.Revalidation;

[Trait("Unit", "u1-skeleton")]
public sealed class RevalidationTests
{
    [Fact]
    public async Task The_default_notifier_reports_success()
    {
        var notifier = new NoOpRevalidationNotifier(NullLogger<NoOpRevalidationNotifier>.Instance);

        await notifier.NotifyAsync(new RevalidationRequest(tags: ["posts"]));
    }

    [Fact]
    public void A_request_needs_a_tag_or_a_path()
    {
        Assert.Throws<ArgumentException>(() => new RevalidationRequest());
        Assert.Throws<ArgumentException>(() => new RevalidationRequest([], []));
        Assert.Equal("/blog", Assert.Single(new RevalidationRequest(paths: ["/blog"]).Paths));
    }
}
