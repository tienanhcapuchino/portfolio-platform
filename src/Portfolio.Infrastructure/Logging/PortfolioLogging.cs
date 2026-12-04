using Serilog;
using Serilog.Events;
using Serilog.Formatting.Compact;

namespace Portfolio.Infrastructure.Logging;

/// <summary>
/// Structured logging shared by api and migrator: compact JSON on the console and, when
/// configured, a bounded background queue to Seq. A Seq outage never blocks the caller; when the
/// queue is full, events for Seq are dropped while the console keeps every event.
/// </summary>
public static class PortfolioLogging
{
    public static readonly TimeSpan SeqTimeout = TimeSpan.FromSeconds(5);

    public const int SeqQueueLimit = 10_000;

    public static LoggerConfiguration ConfigurePortfolioLogging(
        this LoggerConfiguration configuration,
        string service,
        string? seqUrl,
        string? seqApiKey)
    {
        configuration
            .MinimumLevel.Information()
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .MinimumLevel.Override("Microsoft.Hosting.Lifetime", LogEventLevel.Information)
            .MinimumLevel.Override("System", LogEventLevel.Warning)
            .Enrich.FromLogContext()
            .Enrich.WithProperty("service", service)
            .WriteTo.Console(new RenderedCompactJsonFormatter());

        if (!string.IsNullOrWhiteSpace(seqUrl))
        {
            configuration.WriteTo.Seq(
                seqUrl,
                apiKey: string.IsNullOrWhiteSpace(seqApiKey) ? null : seqApiKey,
                messageHandler: new TimeoutHandler(SeqTimeout, new SocketsHttpHandler()),
                queueSizeLimit: SeqQueueLimit);
        }

        return configuration;
    }
}
