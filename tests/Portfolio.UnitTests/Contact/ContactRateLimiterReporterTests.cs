using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Contact;
using Portfolio.Infrastructure.Contact;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class ContactRateLimiterReporterTests
{
    private static async Task WaitUntilAsync(Func<bool> done)
    {
        var deadline = DateTime.UtcNow.AddSeconds(10);
        while (!done())
        {
            Assert.True(DateTime.UtcNow < deadline, "The condition did not hold in time.");
            await Task.Delay(5);
        }
    }

    [Fact]
    public async Task It_writes_one_line_an_hour_with_the_counts_and_never_a_key()
    {
        var clock = new FakeTimeProvider(new DateTimeOffset(2026, 12, 11, 9, 0, 0, TimeSpan.Zero));
        var limiter = new ContactRateLimiter(1, TimeSpan.FromDays(1), 1, clock);
        limiter.TryAcquire("203.0.113.9");
        limiter.TryAcquire("203.0.113.10");
        var log = new CapturedLog<ContactRateLimiterReporter>();
        using var reporter = new ContactRateLimiterReporter(limiter, clock, log);
        await reporter.StartAsync(CancellationToken.None);

        // The loop makes its timer on the thread pool; the clock must not move before it exists.
        await Task.Delay(150);
        Assert.Empty(log.Entries);
        clock.Advance(TimeSpan.FromHours(1));
        await WaitUntilAsync(() => log.Entries.Count == 1);

        Assert.Equal("Contact counter holds 1 keys; 1 windows dropped early so far", log.Entries[0].Text);
        Assert.DoesNotContain("203.0.113", log.Entries[0].Text, StringComparison.Ordinal);
        await reporter.StopAsync(CancellationToken.None);
    }
}
