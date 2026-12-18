using System.Security.Cryptography;
using Npgsql;
using Testcontainers.PostgreSql;

namespace Portfolio.IntegrationTests.Support;

/// <summary>A real PostgreSQL 17 server in a container, shared by the tests of a collection.</summary>
public class PostgresFixture : IAsyncLifetime
{
    public const string Image =
        "postgres:17-alpine@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73";

    public PostgreSqlContainer Container { get; } = new PostgreSqlBuilder(Image)
        .WithPassword(NewPassword())
        // Every test database has its own role and so its own Npgsql pool; idle connections stay
        // until the container ends. The default of 100 runs out part way through the suite.
        .WithCommand("-c", "max_connections=500")
        .Build();

    public string AdminConnectionString => Container.GetConnectionString();

    public static string NewPassword() => Convert.ToHexString(RandomNumberGenerator.GetBytes(16));

    public static string NewName(string prefix) => $"{prefix}_{Guid.NewGuid():N}"[..30];

    public virtual Task InitializeAsync() => Container.StartAsync();

    public virtual async Task DisposeAsync() => await Container.DisposeAsync();

    public async Task ExecuteAsAdminAsync(string sql, string database = "postgres")
    {
        var builder = new NpgsqlConnectionStringBuilder(AdminConnectionString) { Database = database, Pooling = false };
        await using var connection = new NpgsqlConnection(builder.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    /// <summary>
    /// Creates a database owned by a fresh login role shaped like the production "portfolio" role.
    /// <paramref name="roleOptions"/> adds attributes to provoke a violation.
    /// </summary>
    public async Task<TestDatabase> CreateDatabaseAsync(string roleOptions = "")
    {
        var role = NewName("role");
        var database = NewName("db");
        var password = NewPassword();

        await ExecuteAsAdminAsync(
            $"CREATE ROLE {role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '{password}'");
        if (roleOptions.Length > 0)
        {
            await ExecuteAsAdminAsync($"ALTER ROLE {role} {roleOptions}");
        }

        await ExecuteAsAdminAsync($"CREATE DATABASE {database} OWNER {role}");

        var builder = new NpgsqlConnectionStringBuilder(AdminConnectionString)
        {
            Database = database,
            Username = role,
            Password = password,
            // A test is done with its database within seconds. Without this the idle connections of
            // every finished test stay open for the default 5 minutes and, with hundreds of tests,
            // use up max_connections on a slow runner (53300).
            ConnectionIdleLifetime = 3,
            ConnectionPruningInterval = 1,
        };
        return new TestDatabase(database, role, builder.ConnectionString);
    }

    public async Task<T?> ScalarAsync<T>(string database, string sql)
    {
        var builder = new NpgsqlConnectionStringBuilder(AdminConnectionString) { Database = database, Pooling = false };
        await using var connection = new NpgsqlConnection(builder.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        var value = await command.ExecuteScalarAsync();
        return value is null or DBNull ? default : (T)value;
    }
}

public sealed record TestDatabase(string Name, string Role, string ConnectionString);

[CollectionDefinition(Name)]
public sealed class PostgresCollection : ICollectionFixture<PostgresFixture>
{
    public const string Name = "postgres";
}
