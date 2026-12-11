using System.Diagnostics;
using System.Net;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.Contact;

/// <summary>NFR5.1: the API time of a valid request, without the call to Cloudflare (the bot check is a fake that answers at once).</summary>
[Trait("Unit", "u1-contact-api")]
[Collection(PostgresCollection.Name)]
public sealed class ContactPerformanceTests(PostgresFixture postgres)
{
    [Fact]
    public async Task The_p95_of_200_valid_requests_at_concurrency_10_is_below_200_ms()
    {
        await using var host = await ContactHost.StartAsync(postgres);

        // Warm-up outside the 200 measured requests: the first calls pay for start-up work.
        for (var index = 0; index < 10; index++)
        {
            await host.PostValidAsync($"198.51.100.{index + 1}");
        }

        var times = new double[200];
        using var gate = new SemaphoreSlim(10);
        await Task.WhenAll(Enumerable.Range(0, 200).Select(async index =>
        {
            await gate.WaitAsync();
            try
            {
                // Each request has its own address, so the counter never refuses one.
                var started = Stopwatch.GetTimestamp();
                var response = await host.PostValidAsync($"203.0.{index / 250}.{index % 250 + 1}");
                times[index] = Stopwatch.GetElapsedTime(started).TotalMilliseconds;
                Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);
            }
            finally
            {
                gate.Release();
            }
        }));

        Array.Sort(times);
        var p95 = times[(int)Math.Ceiling(times.Length * 0.95) - 1];
        Assert.True(p95 < 200, $"p95 was {p95:F1} ms");
        Assert.Equal(210, await host.CountAsync());
    }
}
