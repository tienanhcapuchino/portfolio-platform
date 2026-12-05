using System.Data.Common;
using Npgsql;
using Portfolio.Application.Content;

namespace Portfolio.Api.Http;

/// <summary>Recognises a failure of the database, including a read that ran out of time.</summary>
public static class DatabaseFailure
{
    /// <summary>
    /// The type of the outermost database related exception and its SQLSTATE ("-" when it has none),
    /// the only facts of such a failure that may be logged.
    /// </summary>
    public static bool TryDescribe(Exception exception, out string errorType, out string sqlState)
    {
        ArgumentNullException.ThrowIfNull(exception);
        errorType = string.Empty;
        sqlState = "-";

        var found = false;
        for (Exception? current = exception; current is not null; current = current.InnerException)
        {
            if (!found && current is DbException or ContentReadTimeoutException)
            {
                found = true;
                errorType = current.GetType().Name;
            }

            if (current is PostgresException { SqlState: { Length: > 0 } state })
            {
                sqlState = state;
                found = true;
                if (errorType.Length == 0)
                {
                    errorType = current.GetType().Name;
                }
            }
        }

        return found;
    }
}
