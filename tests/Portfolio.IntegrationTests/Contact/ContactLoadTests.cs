using System.Diagnostics;
using System.Net;
using Portfolio.Application.Admin;
using Portfolio.IntegrationTests.Support;
using Xunit.Abstractions;

namespace Portfolio.IntegrationTests.Contact;

/// <summary>
/// The load test runs alone: the other collections would take processor time from it and memory of theirs would
/// be counted as memory of the API.
/// </summary>
[CollectionDefinition(Name, DisableParallelization = true)]
public sealed class ContactLoadCollection : ICollectionFixture<PostgresFixture>
{
    public const string Name = "contact-load";
}

/// <summary>
/// NFR5.4: 200 requests a second for 30 seconds on the form, each from another address, while the bot check takes
/// 5 seconds. The API keeps serving, <c>/health/ready</c> keeps a p95 below 500 ms and the process grows by 100 MB
/// at most. The API runs in the test process, so the memory measured also holds the load generator and the kept
/// log events: it is more than the API alone would use.
/// </summary>
[Trait("Unit", "u1-contact-api")]
[Collection(ContactLoadCollection.Name)]
public sealed class ContactLoadTests(PostgresFixture postgres, ITestOutputHelper output)
{
    private const int RequestsPerSecond = 200;
    private const int Seconds = 30;
    private const long MaxGrowthBytes = 100L * 1024 * 1024;

    /// <summary>A bot check that passes every token after 5 seconds and counts the calls held at once.</summary>
    private sealed class SlowVerifier : ITurnstileVerifier
    {
        private readonly Lock _lock = new();
        private int _running;

        public int Peak { get; private set; }

        public Task<TurnstileResult> VerifyAsync(string? token, string? remoteIp, CancellationToken cancellationToken) =>
            VerifyForHostAsync(token, remoteIp, null, cancellationToken);

        public async Task<TurnstileResult> VerifyForHostAsync(string? token, string? remoteIp, string? expectedHostname, CancellationToken cancellationToken)
        {
            lock (_lock)
            {
                Peak = Math.Max(Peak, ++_running);
            }

            try
            {
                await Task.Delay(TimeSpan.FromSeconds(5), cancellationToken);
                return TurnstileResult.Passed;
            }
            finally
            {
                lock (_lock)
                {
                    _running--;
                }
            }
        }
    }

    [Fact]
    public async Task A_peak_of_200_requests_a_second_leaves_the_rest_of_the_api_responsive_and_its_memory_bounded()
    {
        var verifier = new SlowVerifier();
        await using var host = await ContactHost.StartAsync(postgres, factory => factory.TurnstileVerifier = verifier);

        // Warm-up outside the measures: the first calls pay for start-up work.
        var warmUp = await Task.WhenAll(Enumerable.Range(1, 10).Select(index => SendAsync(host, $"198.51.100.{index}")));
        Assert.All(warmUp, status => Assert.Equal(HttpStatusCode.Accepted, status));
        await ReadyAsync(host);

        using var process = Process.GetCurrentProcess();
        GC.Collect(GC.MaxGeneration, GCCollectionMode.Aggressive, blocking: true, compacting: true);
        process.Refresh();
        var before = process.WorkingSet64;
        var peak = before;

        using var stop = new CancellationTokenSource();
        var probes = new List<(HttpStatusCode Status, double Milliseconds)>();
        var watching = Task.Run(async () =>
        {
            while (!stop.IsCancellationRequested)
            {
                probes.Add(await ReadyAsync(host));
                process.Refresh();
                peak = Math.Max(peak, process.WorkingSet64);
                await Task.Delay(100);
            }
        });

        // An open model: request n starts at n/200 seconds, whether or not the earlier ones are answered.
        var requests = new Task<HttpStatusCode>[RequestsPerSecond * Seconds];
        var clock = Stopwatch.StartNew();
        for (var index = 0; index < requests.Length; index++)
        {
            var wait = TimeSpan.FromSeconds((double)index / RequestsPerSecond) - clock.Elapsed;
            if (wait > TimeSpan.Zero)
            {
                await Task.Delay(wait);
            }

            var visitor = $"203.0.{index / 250}.{index % 250 + 1}";
            requests[index] = Task.Run(() => SendAsync(host, visitor));
        }

        var sending = clock.Elapsed;
        await stop.CancelAsync();
        await watching;
        var statuses = await Task.WhenAll(requests);
        process.Refresh();
        peak = Math.Max(peak, process.WorkingSet64);

        var times = probes.Select(probe => probe.Milliseconds).Order().ToArray();
        var p95 = times[(int)Math.Ceiling(times.Length * 0.95) - 1];
        var accepted = statuses.Count(status => status == HttpStatusCode.Accepted);
        output.WriteLine(
            $"sent {statuses.Length} in {sending.TotalSeconds:F1} s; 202: {accepted}; "
            + $"503: {statuses.Count(status => status == HttpStatusCode.ServiceUnavailable)}; "
            + $"health probes: {times.Length}, p95 {p95:F1} ms; memory growth {(peak - before) / (1024.0 * 1024):F1} MB");

        // The rate was really reached.
        Assert.True(sending < TimeSpan.FromSeconds(Seconds + 3), $"sending took {sending.TotalSeconds:F1} s");
        // Every request got a planned answer: saved, or refused at once because the gate was full.
        Assert.All(statuses, status => Assert.Contains(status, new[] { HttpStatusCode.Accepted, HttpStatusCode.ServiceUnavailable }));
        Assert.InRange(accepted, 1, statuses.Length - 1);
        Assert.Equal(warmUp.Length + accepted, await host.CountAsync());
        Assert.True(verifier.Peak <= 10, $"{verifier.Peak} bot checks ran at once");

        Assert.True(times.Length >= 100, $"only {times.Length} health probes ran");
        Assert.All(probes, probe => Assert.Equal(HttpStatusCode.OK, probe.Status));
        Assert.True(p95 < 500, $"p95 of /health/ready was {p95:F1} ms");
        Assert.True(peak - before <= MaxGrowthBytes, $"the process grew by {(peak - before) / (1024.0 * 1024):F1} MB");

        // Still the same host, still serving.
        Assert.Equal(HttpStatusCode.OK, (await ReadyAsync(host)).Status);
    }

    private static async Task<HttpStatusCode> SendAsync(ContactHost host, string visitor)
    {
        using var response = await host.PostValidAsync(visitor);
        return response.StatusCode;
    }

    private static async Task<(HttpStatusCode Status, double Milliseconds)> ReadyAsync(ContactHost host)
    {
        var started = Stopwatch.GetTimestamp();
        using var response = await host.Client.GetAsync("/health/ready");
        return (response.StatusCode, Stopwatch.GetElapsedTime(started).TotalMilliseconds);
    }
}
