using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Portfolio.IntegrationTests.Content;

/// <summary>Records the SQL commands a context runs and the columns each one returns.</summary>
public sealed class CommandLog : DbCommandInterceptor
{
    private readonly List<string> _commands = [];
    private readonly List<string> _columns = [];

    public int Count => _commands.Count;

    public IReadOnlyList<string> Commands => _commands;

    /// <summary>The names of every column any command returned.</summary>
    public IReadOnlyList<string> Columns => _columns;

    public override ValueTask<DbDataReader> ReaderExecutedAsync(
        DbCommand command,
        CommandExecutedEventData eventData,
        DbDataReader result,
        CancellationToken cancellationToken = default)
    {
        _commands.Add(command.CommandText);
        for (var index = 0; index < result.FieldCount; index++)
        {
            _columns.Add(result.GetName(index));
        }

        return ValueTask.FromResult(result);
    }
}
