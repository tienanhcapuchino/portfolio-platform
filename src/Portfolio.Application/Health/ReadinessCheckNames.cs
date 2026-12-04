namespace Portfolio.Application.Health;

public static class ReadinessCheckNames
{
    public const string Database = "database";
    public const string Role = "role";
    public const string Migrations = "migrations";

    public static IReadOnlyList<string> All { get; } = [Database, Role, Migrations];
}
