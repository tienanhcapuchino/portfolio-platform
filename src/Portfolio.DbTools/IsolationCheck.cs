using Npgsql;

namespace Portfolio.DbTools;

public enum AttemptOutcome
{
    RejectedByAuthenticationRule,
    Connected,
    Inconclusive,
}

public sealed record DatabaseAttempt(string Database, AttemptOutcome Outcome, string Detail);

public sealed record IsolationReport(bool BaselineSucceeded, string BaselineDetail, IReadOnlyList<DatabaseAttempt> Attempts)
{
    public bool Passed =>
        BaselineSucceeded && Attempts.All(attempt => attempt.Outcome == AttemptOutcome.RejectedByAuthenticationRule);
}

/// <summary>
/// Proves that the portfolio login cannot reach any other database of the instance. It signs in
/// to its own database, lists the databases accepting connections, then only tries to sign in to
/// each other one: no query is run there and an unexpected connection is closed at once. Only a
/// rejection by an authentication rule counts; success and inconclusive errors both fail.
/// </summary>
public static class IsolationCheck
{
    // invalid_authorization_specification: pg_hba.conf has a reject line or no matching line.
    private const string RejectedByRule = "28000";

    private const string ListDatabases =
        "SELECT datname FROM pg_catalog.pg_database WHERE datallowconn AND datname <> current_database() ORDER BY datname";

    public static async Task<IsolationReport> RunAsync(string connectionString, CancellationToken cancellationToken)
    {
        var baseline = new NpgsqlConnectionStringBuilder(connectionString) { Pooling = false };
        List<string> others;
        try
        {
            others = await ListOtherDatabasesAsync(baseline.ConnectionString, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            return new IsolationReport(false, Describe(exception), []);
        }

        var attempts = new List<DatabaseAttempt>();
        foreach (var database in others)
        {
            attempts.Add(await TryConnectAsync(baseline.ConnectionString, database, cancellationToken));
        }

        return new IsolationReport(true, "signed in to the portfolio database", attempts);
    }

    private static async Task<List<string>> ListOtherDatabasesAsync(string connectionString, CancellationToken cancellationToken)
    {
        await using var connection = new NpgsqlConnection(connectionString);
        await connection.OpenAsync(cancellationToken);
        await using var command = new NpgsqlCommand(ListDatabases, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);

        var names = new List<string>();
        while (await reader.ReadAsync(cancellationToken))
        {
            names.Add(reader.GetString(0));
        }

        return names;
    }

    private static async Task<DatabaseAttempt> TryConnectAsync(
        string connectionString,
        string database,
        CancellationToken cancellationToken)
    {
        var target = new NpgsqlConnectionStringBuilder(connectionString) { Database = database };
        try
        {
            await using var connection = new NpgsqlConnection(target.ConnectionString);
            await connection.OpenAsync(cancellationToken);
            return new DatabaseAttempt(database, AttemptOutcome.Connected, "the login succeeded");
        }
        catch (PostgresException exception) when (exception.SqlState == RejectedByRule)
        {
            return new DatabaseAttempt(database, AttemptOutcome.RejectedByAuthenticationRule, RejectedByRule);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            return new DatabaseAttempt(database, AttemptOutcome.Inconclusive, Describe(exception));
        }
    }

    private static string Describe(Exception exception) =>
        exception is PostgresException postgres ? $"SQLSTATE {postgres.SqlState}" : exception.GetType().Name;
}
