using Microsoft.Extensions.Logging;

namespace Portfolio.Application.Revalidation;

/// <summary>Default until U3: records the request at debug level and reports success.</summary>
public sealed partial class NoOpRevalidationNotifier(ILogger<NoOpRevalidationNotifier> logger) : IRevalidationNotifier
{
    public Task NotifyAsync(RevalidationRequest request, CancellationToken cancellationToken = default)
    {
        LogIgnored(request.Tags.Count, request.Paths.Count);
        return Task.CompletedTask;
    }

    [LoggerMessage(Level = LogLevel.Debug, Message = "Revalidation requested for {TagCount} tags and {PathCount} paths; no web notifier is attached")]
    private partial void LogIgnored(int tagCount, int pathCount);
}
