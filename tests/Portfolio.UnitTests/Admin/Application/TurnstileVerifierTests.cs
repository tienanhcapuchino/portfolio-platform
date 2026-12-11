using System.Net;
using System.Text;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Admin;
using Portfolio.Infrastructure.Admin;

namespace Portfolio.UnitTests.Admin.Application;

[Trait("Unit", "u4-admin-shell")]
public sealed class TurnstileVerifierTests
{
    // Marker values: if one of them shows up in a log line, something leaked.
    private const string TokenMarker = "token-marker-5521";
    private const string SecretMarker = "secret-marker-7730";
    private const string AddressMarker = "203.0.113.77";

    private readonly CapturedLog _log = new();
    private readonly FakeHandler _handler = new();

    private TurnstileVerifier Create(string? hostname = null, string secret = SecretMarker, TimeSpan? timeout = null) =>
        new(
            new HttpClient(_handler),
            new TurnstileSettings(true, secret, "site-key", hostname),
            _log,
            timeout);

    private static Task<TurnstileResult> Verify(TurnstileVerifier verifier, string? address = AddressMarker, CancellationToken token = default) =>
        verifier.VerifyAsync(TokenMarker, address, token);

    [Fact]
    public async Task A_success_answer_passes_and_sends_the_form_to_siteverify()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":true,"hostname":"admin.example.test"}""");

        var result = await Verify(Create());

        Assert.Equal(TurnstileResult.Passed, result);
        var request = Assert.Single(_handler.Requests);
        Assert.Equal(TurnstileVerifier.SiteverifyUrl, request.Uri);
        Assert.Equal(HttpMethod.Post, request.Method);
        Assert.Equal(SecretMarker, request.Form["secret"]);
        Assert.Equal(TokenMarker, request.Form["response"]);
        Assert.Equal(AddressMarker, request.Form["remoteip"]);
        Assert.Empty(_log.Entries);
    }

    [Fact]
    public async Task An_unknown_address_leaves_the_remoteip_field_out()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":true}""");

        await Verify(Create(), address: null);

        Assert.False(_handler.Requests[0].Form.ContainsKey("remoteip"));
    }

    [Theory]
    [InlineData("invalid-input-response", LogLevel.Information)]
    [InlineData("timeout-or-duplicate", LogLevel.Information)]
    [InlineData("a-code-nobody-knows", LogLevel.Warning)]
    public async Task A_refusal_is_rejected_and_logged_at_the_level_of_its_code(string code, LogLevel level)
    {
        _handler.Reply(HttpStatusCode.OK, $$"""{"success":false,"error-codes":["{{code}}"]}""");

        var result = await Verify(Create());

        Assert.Equal(TurnstileResult.Rejected, result);
        var entry = Assert.Single(_log.Entries);
        Assert.Equal(level, entry.Level);
        Assert.Contains("rejected", entry.Text);
    }

    [Theory]
    [InlineData("missing-input-secret")]
    [InlineData("invalid-input-secret")]
    public async Task A_wrong_secret_key_is_unavailable_with_an_error_line_because_the_check_cannot_be_made(string code)
    {
        _handler.Reply(HttpStatusCode.OK, $$"""{"success":false,"error-codes":["{{code}}"]}""");

        var result = await Verify(Create());

        Assert.Equal(TurnstileResult.Unavailable, result);
        var entry = Assert.Single(_log.Entries);
        Assert.Equal(LogLevel.Error, entry.Level);
        Assert.Contains("unavailable", entry.Text);
        Assert.Contains(code, entry.Text);
    }

    [Fact]
    public async Task The_log_shows_a_known_code_and_never_text_the_network_made_up()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":false,"error-codes":["made-up-by-the-network-3319"]}""");

        await Verify(Create());

        Assert.DoesNotContain("made-up-by-the-network-3319", _log.Entries[0].Text);
        Assert.Contains("unknown", _log.Entries[0].Text);
    }

    [Fact]
    public async Task An_internal_error_of_cloudflare_is_unavailable()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":false,"error-codes":["internal-error"]}""");

        Assert.Equal(TurnstileResult.Unavailable, await Verify(Create()));
    }

    [Fact]
    public async Task A_host_name_that_differs_is_rejected_when_one_is_expected()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":true,"hostname":"other.example.test"}""");

        var result = await Verify(Create(hostname: "admin.example.test"));

        Assert.Equal(TurnstileResult.Rejected, result);
        Assert.Contains("hostname-mismatch", _log.Entries[0].Text);
    }

    [Fact]
    public async Task A_matching_host_name_passes_whatever_its_case()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":true,"hostname":"ADMIN.example.test"}""");

        Assert.Equal(TurnstileResult.Passed, await Verify(Create(hostname: "admin.example.test")));
    }

    [Fact]
    public async Task A_check_for_another_host_compares_that_host_and_never_the_one_of_the_login()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":true,"hostname":"public.example.test"}""");
        using var verifier = Create(hostname: "admin.example.test");

        Assert.Equal(
            TurnstileResult.Passed,
            await verifier.VerifyForHostAsync(TokenMarker, null, "public.example.test", CancellationToken.None));
        Assert.Equal(TurnstileResult.Passed, await verifier.VerifyForHostAsync(TokenMarker, null, null, CancellationToken.None));
        Assert.Equal(
            TurnstileResult.Rejected,
            await verifier.VerifyForHostAsync(TokenMarker, null, "elsewhere.example.test", CancellationToken.None));
        Assert.Equal(TurnstileResult.Rejected, await Verify(verifier));
    }

    [Fact]
    public async Task A_published_test_key_is_exempt_from_the_host_name_check()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":true,"hostname":"example.com"}""");

        var result = await Verify(Create(hostname: "admin.example.test", secret: TurnstileSettings.PublishedTestSecretKeys[0]));

        Assert.Equal(TurnstileResult.Passed, result);
    }

    [Fact]
    public async Task A_missing_token_is_rejected_without_a_call()
    {
        var result = await Create().VerifyAsync(null, AddressMarker, CancellationToken.None);

        Assert.Equal(TurnstileResult.Rejected, result);
        Assert.Empty(_handler.Requests);
    }

    [Fact]
    public async Task A_network_error_is_unavailable_with_a_warning()
    {
        _handler.Throw(new HttpRequestException("connection refused"));

        Assert.Equal(TurnstileResult.Unavailable, await Verify(Create()));
        Assert.Equal(LogLevel.Warning, Assert.Single(_log.Entries).Level);
        Assert.Contains("network", _log.Entries[0].Text);
    }

    [Fact]
    public async Task A_server_error_is_unavailable()
    {
        _handler.Reply(HttpStatusCode.BadGateway, "bad gateway");

        Assert.Equal(TurnstileResult.Unavailable, await Verify(Create()));
    }

    [Fact]
    public async Task A_broken_answer_is_unavailable()
    {
        _handler.Reply(HttpStatusCode.OK, "this is not json");

        Assert.Equal(TurnstileResult.Unavailable, await Verify(Create()));
        Assert.Equal(LogLevel.Warning, Assert.Single(_log.Entries).Level);
    }

    [Fact]
    public async Task An_answer_that_is_not_an_object_is_unavailable()
    {
        _handler.Reply(HttpStatusCode.OK, "[1,2]");

        Assert.Equal(TurnstileResult.Unavailable, await Verify(Create()));
    }

    [Fact]
    public async Task No_answer_in_time_is_unavailable_with_a_timeout_warning()
    {
        _handler.Hang();

        var result = await Verify(Create(timeout: TimeSpan.FromMilliseconds(50)));

        Assert.Equal(TurnstileResult.Unavailable, result);
        Assert.Contains("timeout", Assert.Single(_log.Entries).Text);
    }

    [Fact]
    public async Task A_visitor_who_leaves_gets_unavailable_without_a_warning()
    {
        _handler.Hang();
        using var cancel = new CancellationTokenSource();
        var pending = Verify(Create(), token: cancel.Token);

        await _handler.WaitForCallsAsync(1);
        await cancel.CancelAsync();

        Assert.Equal(TurnstileResult.Unavailable, await pending);
        Assert.Empty(_log.Entries);
    }

    [Fact]
    public async Task The_twenty_first_concurrent_call_is_capacity_at_once_and_places_come_back()
    {
        var gate = new TaskCompletionSource();
        _handler.Hold(gate.Task, """{"success":true}""");
        using var verifier = Create();

        var running = Enumerable.Range(0, TurnstileVerifier.MaxConcurrent).Select(_ => Verify(verifier)).ToList();
        await _handler.WaitForCallsAsync(TurnstileVerifier.MaxConcurrent);

        var extra = await Verify(verifier);

        Assert.Equal(TurnstileResult.Capacity, extra);
        Assert.Equal(TurnstileVerifier.MaxConcurrent, _handler.Requests.Count);
        Assert.Contains("capacity", Assert.Single(_log.Entries).Text);

        gate.SetResult();
        Assert.All(await Task.WhenAll(running), result => Assert.Equal(TurnstileResult.Passed, result));

        // Every place was released exactly once: twenty new calls run again, the next one is refused.
        var gate2 = new TaskCompletionSource();
        _handler.Hold(gate2.Task, """{"success":true}""");
        var again = Enumerable.Range(0, TurnstileVerifier.MaxConcurrent).Select(_ => Verify(verifier)).ToList();
        await _handler.WaitForCallsAsync(TurnstileVerifier.MaxConcurrent * 2);
        Assert.Equal(TurnstileResult.Capacity, await Verify(verifier));
        gate2.SetResult();
        await Task.WhenAll(again);
    }

    [Fact]
    public async Task A_failed_call_gives_its_place_back()
    {
        _handler.Throw(new HttpRequestException("down"));
        using var verifier = Create();

        for (var index = 0; index < TurnstileVerifier.MaxConcurrent + 5; index++)
        {
            Assert.Equal(TurnstileResult.Unavailable, await Verify(verifier));
        }

        Assert.DoesNotContain(_log.Entries, entry => entry.Text.Contains("capacity", StringComparison.Ordinal));
    }

    [Fact]
    public async Task No_log_line_holds_the_token_the_secret_or_the_address()
    {
        _handler.Reply(HttpStatusCode.OK, """{"success":false,"error-codes":["invalid-input-response"]}""");
        await Verify(Create());
        _handler.Throw(new HttpRequestException($"failed for {TokenMarker} {SecretMarker} {AddressMarker}"));
        await Verify(Create());

        Assert.NotEmpty(_log.Entries);
        Assert.All(_log.Entries, entry =>
        {
            Assert.DoesNotContain(TokenMarker, entry.Text);
            Assert.DoesNotContain(SecretMarker, entry.Text);
            Assert.DoesNotContain(AddressMarker, entry.Text);
        });
    }

    private sealed record Sent(Uri? Uri, HttpMethod Method, Dictionary<string, string> Form);

    private sealed class FakeHandler : HttpMessageHandler
    {
        private readonly object _lock = new();
        private Func<CancellationToken, Task<HttpResponseMessage>> _behaviour = _ => Task.FromResult(Json(HttpStatusCode.OK, "{}"));

        public List<Sent> Requests { get; } = [];

        public void Reply(HttpStatusCode status, string body) => _behaviour = _ => Task.FromResult(Json(status, body));

        public void Throw(Exception exception) => _behaviour = _ => throw exception;

        public void Hang() => _behaviour = async cancellation =>
        {
            await Task.Delay(Timeout.Infinite, cancellation);
            return Json(HttpStatusCode.OK, "{}");
        };

        public void Hold(Task release, string body) => _behaviour = async _ =>
        {
            await release;
            return Json(HttpStatusCode.OK, body);
        };

        public async Task WaitForCallsAsync(int count)
        {
            var deadline = DateTime.UtcNow.AddSeconds(10);
            while (DateTime.UtcNow < deadline)
            {
                lock (_lock)
                {
                    if (Requests.Count >= count)
                    {
                        return;
                    }
                }

                await Task.Delay(5);
            }

            throw new TimeoutException($"The fake handler did not see {count} calls.");
        }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var form = new Dictionary<string, string>();
            if (request.Content is not null)
            {
                foreach (var pair in (await request.Content.ReadAsStringAsync(cancellationToken)).Split('&', StringSplitOptions.RemoveEmptyEntries))
                {
                    var parts = pair.Split('=', 2);
                    form[Uri.UnescapeDataString(parts[0])] = Uri.UnescapeDataString(parts[1]);
                }
            }

            lock (_lock)
            {
                Requests.Add(new Sent(request.RequestUri, request.Method, form));
            }

            return await _behaviour(cancellationToken);
        }

        private static HttpResponseMessage Json(HttpStatusCode status, string body) =>
            new(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
    }

    private sealed record Entry(LogLevel Level, string Text);

    private sealed class CapturedLog : ILogger<TurnstileVerifier>
    {
        private readonly object _lock = new();
        private readonly List<Entry> _entries = [];

        public IReadOnlyList<Entry> Entries
        {
            get
            {
                lock (_lock)
                {
                    return [.. _entries];
                }
            }
        }

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            lock (_lock)
            {
                _entries.Add(new Entry(logLevel, formatter(state, exception) + (exception?.ToString() ?? string.Empty)));
            }
        }
    }
}
