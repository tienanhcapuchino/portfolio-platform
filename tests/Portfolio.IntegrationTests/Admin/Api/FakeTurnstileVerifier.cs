using Portfolio.Application.Admin;

namespace Portfolio.IntegrationTests.Admin.Api;

/// <summary>
/// The bot check of the API tests: no call to Cloudflare. It passes every token unless <see cref="Next"/> says
/// otherwise, and it keeps what it was asked, so a test can see that a step did or did not reach the check.
/// </summary>
public sealed class FakeTurnstileVerifier : ITurnstileVerifier
{
    private readonly object _lock = new();
    private readonly List<(string? Token, string? RemoteIp)> _calls = [];

    /// <summary>The answer of every call from now on.</summary>
    public TurnstileResult Next { get; set; } = TurnstileResult.Passed;

    public IReadOnlyList<(string? Token, string? RemoteIp)> Calls
    {
        get
        {
            lock (_lock)
            {
                return [.. _calls];
            }
        }
    }

    public Task<TurnstileResult> VerifyAsync(string? token, string? remoteIp, CancellationToken cancellationToken)
    {
        lock (_lock)
        {
            _calls.Add((token, remoteIp));
        }

        return Task.FromResult(Next);
    }

    public Task<TurnstileResult> VerifyForHostAsync(string? token, string? remoteIp, string? expectedHostname, CancellationToken cancellationToken) =>
        VerifyAsync(token, remoteIp, cancellationToken);
}
