using Microsoft.Extensions.Logging;
using Portfolio.Application.Admin;
using Portfolio.Application.Contact;
using Portfolio.Domain.Contact;

namespace Portfolio.UnitTests.Contact;

/// <summary>A store that keeps what it is given in memory and can be told to fail.</summary>
internal sealed class FakeContactStore : IContactMessageStore
{
    private readonly Lock _lock = new();
    private readonly List<ContactMessage> _added = [];

    public Exception? AddFailure { get; set; }

    public IReadOnlyList<ContactMessage> Added
    {
        get
        {
            lock (_lock)
            {
                return [.. _added];
            }
        }
    }

    public Task AddAsync(ContactMessage message, CancellationToken cancellationToken)
    {
        if (AddFailure is not null)
        {
            throw AddFailure;
        }

        lock (_lock)
        {
            _added.Add(message);
        }

        return Task.CompletedTask;
    }

    /// <summary>What the purge calls: the test sets <see cref="Delete"/> to decide each answer.</summary>
    public Func<DateTimeOffset, int, CancellationToken, Task<int>> Delete { get; set; } = (_, _, _) => Task.FromResult(0);

    public Task<int> DeleteReceivedBeforeAsync(DateTimeOffset cutoff, int batchSize, CancellationToken cancellationToken) =>
        Delete(cutoff, batchSize, cancellationToken);
}

/// <summary>A bot check that answers what it is told and keeps what it was asked.</summary>
internal sealed class FakeContactVerifier : ITurnstileVerifier
{
    private readonly Lock _lock = new();
    private readonly List<(string? Token, string? RemoteIp)> _calls = [];

    public TurnstileResult Next { get; set; } = TurnstileResult.Passed;

    /// <summary>When set, a call waits for it before it answers (to keep gate places taken).</summary>
    public Task? Hold { get; set; }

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

    public async Task<TurnstileResult> VerifyAsync(string? token, string? remoteIp, CancellationToken cancellationToken)
    {
        lock (_lock)
        {
            _calls.Add((token, remoteIp));
        }

        if (Hold is not null)
        {
            await Hold;
        }

        return Next;
    }

    /// <summary>The host name the last call of the form asked to be compared.</summary>
    public string? ExpectedHostname { get; private set; }

    public Task<TurnstileResult> VerifyForHostAsync(string? token, string? remoteIp, string? expectedHostname, CancellationToken cancellationToken)
    {
        ExpectedHostname = expectedHostname;
        return VerifyAsync(token, remoteIp, cancellationToken);
    }
}

internal sealed record LogEntry(LogLevel Level, string Text);

/// <summary>Keeps every log line, with its structured values rendered, so a test can search it.</summary>
internal sealed class CapturedLog<T> : ILogger<T>
{
    private readonly Lock _lock = new();
    private readonly List<LogEntry> _entries = [];

    public IReadOnlyList<LogEntry> Entries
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
            _entries.Add(new LogEntry(logLevel, formatter(state, exception) + (exception?.ToString() ?? string.Empty)));
        }
    }
}
