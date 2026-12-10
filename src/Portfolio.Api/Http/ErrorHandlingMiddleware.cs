using Portfolio.Application.Admin.TwoFactor;

namespace Portfolio.Api.Http;

/// <summary>
/// Single error handler: every 4xx or 5xx the framework or an exception produces leaves as one
/// problem document. Exception details only reach the log. Endpoints that write their own body
/// (health, endpoint specific problems) are left alone.
/// </summary>
public sealed partial class ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> logger)
{
    private const int ClientClosedRequest = 499;

    public async Task InvokeAsync(HttpContext context)
    {
        if (context.Request.Path.StartsWithSegments("/api/admin"))
        {
            // Whatever answers under the admin path, an error produced here included, is never cached (BR4.3).
            context.Response.OnStarting(() =>
            {
                context.Response.Headers.CacheControl = "no-store";
                return Task.CompletedTask;
            });
        }

        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // The caller is gone; there is nobody to answer.
            if (!context.Response.HasStarted)
            {
                context.Response.StatusCode = ClientClosedRequest;
            }

            return;
        }
        catch (BadHttpRequestException exception) when (!context.Response.HasStarted)
        {
            LogRejectedRequest(exception.StatusCode);
            context.Response.Clear();
            await ProblemWriter.WriteAsync(context, exception.StatusCode);
            return;
        }
        catch (Exception exception)
        {
            if (exception is SecretProtectionException)
            {
                // A stored TOTP key that cannot be read: a system error with no data and no stack (BR17.3, NFR2.4).
                LogSecretFailure();
            }
            else if (DatabaseFailure.TryDescribe(exception, out var errorType, out var sqlState))
            {
                // Only the type and SQLSTATE: the message of a provider error can name the database host.
                LogDatabaseFailure(errorType, sqlState);
            }
            else
            {
                LogUnhandled(exception);
            }

            if (context.Response.HasStarted)
            {
                context.Abort();
                return;
            }

            context.Response.Clear();
            await ProblemWriter.WriteAsync(context, StatusCodes.Status500InternalServerError);
            return;
        }

        var response = context.Response;
        if (!response.HasStarted
            && response.StatusCode >= StatusCodes.Status400BadRequest
            && response.ContentLength is null
            && string.IsNullOrEmpty(response.ContentType))
        {
            await ProblemWriter.WriteAsync(context, response.StatusCode);
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The server rejected a malformed request with status {Status}")]
    private partial void LogRejectedRequest(int status);

    [LoggerMessage(Level = LogLevel.Error, Message = "A database operation failed while processing a request: {ErrorType} {SqlState}")]
    private partial void LogDatabaseFailure(string errorType, string sqlState);

    [LoggerMessage(Level = LogLevel.Error, Message = "A stored admin secret could not be decrypted; check AdminAuth__EncryptionKey or run reset-admin-2fa")]
    private partial void LogSecretFailure();

    [LoggerMessage(Level = LogLevel.Error, Message = "Unhandled exception while processing a request")]
    private partial void LogUnhandled(Exception exception);
}
