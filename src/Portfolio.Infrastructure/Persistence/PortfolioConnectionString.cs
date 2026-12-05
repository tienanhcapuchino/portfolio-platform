using Npgsql;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>
/// Applies the pool and timeout limits of the design on top of the configured connection string,
/// so a value in the environment can never raise them.
/// </summary>
public static class PortfolioConnectionString
{
    public const string EnvironmentVariable = "ConnectionStrings__Portfolio";
    public const int ApiMaxPoolSize = 20;
    public const int MigratorMaxPoolSize = 2;
    public const int OpenTimeoutSeconds = 3;
    public const int CommandTimeoutSeconds = 10;

    /// <summary>
    /// How long a cancelled command waits for the server to answer the cancel request. The Npgsql
    /// default of 2 seconds would let a read that hit its deadline outlast the 2 seconds the web
    /// waits for the api; the migrator keeps the default.
    /// </summary>
    public const int ApiCancellationTimeoutMilliseconds = 200;

    /// <summary>The connection string of the api: <see cref="Build"/> plus the short cancel wait.</summary>
    public static string BuildForApi(string configured)
    {
        var builder = new NpgsqlConnectionStringBuilder(Build(configured, ApiMaxPoolSize))
        {
            CancellationTimeout = ApiCancellationTimeoutMilliseconds,
        };
        return builder.ConnectionString;
    }

    public static string Build(string configured, int maxPoolSize)
    {
        NpgsqlConnectionStringBuilder builder;
        try
        {
            builder = new NpgsqlConnectionStringBuilder(configured);
        }
        catch (Exception exception) when (exception is ArgumentException or FormatException or KeyNotFoundException)
        {
            // The original message can echo parts of the value, which may hold the password.
            throw new InvalidOperationException($"{EnvironmentVariable} is not a valid PostgreSQL connection string.");
        }

        builder.MaxPoolSize = maxPoolSize;
        builder.MinPoolSize = 0;
        builder.Timeout = OpenTimeoutSeconds;
        builder.CommandTimeout = CommandTimeoutSeconds;
        builder.IncludeErrorDetail = false;
        // Sign in is scram-sha-256. Probing for GSS encryption needs a Kerberos library the images
        // do not carry and writes unstructured lines to the container log.
        builder.GssEncryptionMode = GssEncryptionMode.Disable;
        return builder.ConnectionString;
    }
}
