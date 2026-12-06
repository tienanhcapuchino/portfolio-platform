using Microsoft.Extensions.Logging;

namespace Portfolio.Application.Cv;

/// <summary>
/// Event <c>CvDownloaded</c> of contract C11 (PS33): a full GET of the PDF was answered. The time
/// is when the response was finished, in UTC.
/// </summary>
public sealed record CvDownloaded(string Language, string? UtmCampaign, DateTimeOffset OccurredAt);

/// <summary>A receiver of the event; later Units (U9) register theirs.</summary>
public interface ICvDownloadedHandler
{
    Task HandleAsync(CvDownloaded downloaded, CancellationToken cancellationToken);
}

public interface ICvDownloadedPublisher
{
    /// <summary>Tells every receiver. A failing receiver is only logged and never reaches the caller.</summary>
    Task PublishAsync(CvDownloaded downloaded, CancellationToken cancellationToken = default);
}

public sealed partial class CvDownloadedPublisher(
    IEnumerable<ICvDownloadedHandler> handlers,
    ILogger<CvDownloadedPublisher> logger) : ICvDownloadedPublisher
{
    public async Task PublishAsync(CvDownloaded downloaded, CancellationToken cancellationToken = default)
    {
        foreach (var handler in handlers)
        {
            try
            {
                await handler.HandleAsync(downloaded, cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                LogHandlerFailed(handler.GetType().Name, exception.GetType().Name);
            }
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "A CvDownloaded receiver {Handler} failed with {ErrorType}")]
    private partial void LogHandlerFailed(string handler, string errorType);
}

/// <summary>The receiver that exists until U9: it only writes a debug record, and counts nothing.</summary>
public sealed partial class LoggingCvDownloadedHandler(ILogger<LoggingCvDownloadedHandler> logger) : ICvDownloadedHandler
{
    public Task HandleAsync(CvDownloaded downloaded, CancellationToken cancellationToken)
    {
        LogDownloaded(downloaded.Language);
        return Task.CompletedTask;
    }

    [LoggerMessage(Level = LogLevel.Debug, Message = "A CV in language {Language} was downloaded; no receiver stores it yet")]
    private partial void LogDownloaded(string language);
}
