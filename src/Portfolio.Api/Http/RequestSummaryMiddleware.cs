using System.Diagnostics;
using Serilog.Context;

namespace Portfolio.Api.Http;

/// <summary>
/// Writes one summary record per request from an allow list of fields: method, path without the
/// query string, status, duration and trace id, plus the fixed event code an endpoint sets (see
/// <see cref="RequestEvent"/>). Headers, bodies and addresses are never logged. Every record written while the request runs carries the same trace id.
/// </summary>
public sealed partial class RequestSummaryMiddleware(RequestDelegate next, ILogger<RequestSummaryMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var started = Stopwatch.GetTimestamp();
        using (LogContext.PushProperty("traceId", RequestTrace.IdOf(context)))
        {
            try
            {
                await next(context);
            }
            finally
            {
                var status = context.Response.StatusCode;

                // An endpoint may name what happened with a fixed code; nothing else is added.
                var eventCode = RequestEvent.Of(context);
                using (eventCode is null ? null : LogContext.PushProperty(RequestEvent.PropertyName, eventCode))
                {
                    LogSummary(
                        status >= StatusCodes.Status400BadRequest ? LogLevel.Warning : LogLevel.Information,
                        context.Request.Method,
                        context.Request.PathBase.Add(context.Request.Path).Value ?? "/",
                        status,
                        Math.Round(Stopwatch.GetElapsedTime(started).TotalMilliseconds, 3));
                }
            }
        }
    }

    [LoggerMessage(Message = "HTTP {Method} {Path} responded {Status} in {ElapsedMs} ms")]
    private partial void LogSummary(LogLevel level, string method, string path, int status, double elapsedMs);
}
