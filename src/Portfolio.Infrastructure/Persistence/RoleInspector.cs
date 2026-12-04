using Npgsql;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>
/// The portfolio role must be unprivileged: none of the powerful attributes and no membership in
/// another role. Both the migrator and readiness refuse to work with any other role.
/// </summary>
public static class RoleInspector
{
    private const string Query =
        """
        SELECT r.rolsuper, r.rolcreatedb, r.rolcreaterole, r.rolreplication, r.rolbypassrls,
               EXISTS (SELECT 1 FROM pg_catalog.pg_auth_members m WHERE m.member = r.oid)
        FROM pg_catalog.pg_roles r
        WHERE r.rolname = current_user
        """;

    private static readonly string[] Violations =
        ["SUPERUSER", "CREATEDB", "CREATEROLE", "REPLICATION", "BYPASSRLS", "MEMBER_OF_ANOTHER_ROLE"];

    public static async Task<IReadOnlyList<string>> FindViolationsAsync(
        NpgsqlConnection connection,
        CancellationToken cancellationToken)
    {
        await using var command = new NpgsqlCommand(Query, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
        {
            throw new InvalidOperationException("The current database role was not found in pg_roles.");
        }

        return Violations.Where((_, column) => reader.GetBoolean(column)).ToList();
    }
}
