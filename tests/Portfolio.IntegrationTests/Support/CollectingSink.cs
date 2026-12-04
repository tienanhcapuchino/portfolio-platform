using System.Collections.Concurrent;
using Serilog.Core;
using Serilog.Events;

namespace Portfolio.IntegrationTests.Support;

/// <summary>Keeps every log event in memory so tests can inspect it.</summary>
public sealed class CollectingSink : ILogEventSink
{
    private readonly ConcurrentQueue<LogEvent> _events = new();

    public IReadOnlyList<LogEvent> Events => [.. _events];

    public string AllText => string.Join(
        '\n',
        _events.Select(e => e.RenderMessage() + " " + string.Join(' ', e.Properties.Select(p => $"{p.Key}={p.Value}")) + " " + e.Exception));

    public void Emit(LogEvent logEvent) => _events.Enqueue(logEvent);
}
