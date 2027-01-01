using Microsoft.Extensions.Logging;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Errors;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>The colour sets of the CV in the admin (U12): list, add, change and remove.</summary>
public sealed partial class CvPaletteService(ICvPaletteRepository repository, ILogger<CvPaletteService> logger)
{
    public async Task<CvPaletteList> ListAsync(CancellationToken cancellationToken)
    {
        var builtins = CvPalette.Builtins.Select(item => new CvPaletteItem(item.Id, item.Name, item.Colors, 1, true, item.Template));
        var stored = await repository.ListAsync(cancellationToken);
        return new CvPaletteList([.. builtins, .. stored.Select(Item)]);
    }

    public async Task<WriteResult<CvPaletteItem>> CreateAsync(CvPaletteInput input, CancellationToken cancellationToken)
    {
        var name = Name(input);
        await using var scope = await repository.OpenAsync(cancellationToken);
        var errors = Check(name, input.Colors, scope.Palettes, except: null);
        if (errors.Count > 0)
        {
            return new WriteResult<CvPaletteItem>(WriteStatus.Invalid, Errors: errors);
        }

        var palette = CvPalette.Create(name, input.Colors);
        scope.Add(palette);
        await scope.CommitAsync(cancellationToken);
        LogWritten("create", palette.Id, palette.Version);
        return new WriteResult<CvPaletteItem>(WriteStatus.Created, Item(palette));
    }

    public async Task<WriteResult<CvPaletteItem>> UpdateAsync(Guid id, int expectedVersion, CvPaletteInput input, CancellationToken cancellationToken)
    {
        if (IsBuiltin(id))
        {
            return Builtin();
        }

        var name = Name(input);
        await using var scope = await repository.OpenAsync(cancellationToken);
        var palette = scope.Palettes.FirstOrDefault(item => item.Id == id);
        if (palette is null)
        {
            return new WriteResult<CvPaletteItem>(WriteStatus.NotFound);
        }

        if (palette.Version != expectedVersion)
        {
            return new WriteResult<CvPaletteItem>(WriteStatus.VersionConflict, Current: Item(palette));
        }

        var errors = Check(name, input.Colors, scope.Palettes, except: id);
        if (errors.Count > 0)
        {
            return new WriteResult<CvPaletteItem>(WriteStatus.Invalid, Errors: errors);
        }

        palette.Change(name, input.Colors);
        await scope.CommitAsync(cancellationToken);
        LogWritten("update", palette.Id, palette.Version);
        return new WriteResult<CvPaletteItem>(WriteStatus.Ok, Item(palette));
    }

    public async Task<WriteResult<CvPaletteItem>> DeleteAsync(Guid id, int expectedVersion, CancellationToken cancellationToken)
    {
        if (IsBuiltin(id))
        {
            return Builtin();
        }

        await using var scope = await repository.OpenAsync(cancellationToken);
        var palette = scope.Palettes.FirstOrDefault(item => item.Id == id);
        if (palette is null)
        {
            return new WriteResult<CvPaletteItem>(WriteStatus.NotFound);
        }

        if (palette.Version != expectedVersion)
        {
            return new WriteResult<CvPaletteItem>(WriteStatus.VersionConflict, Current: Item(palette));
        }

        scope.Remove(palette);
        await scope.CommitAsync(cancellationToken);
        LogWritten("delete", palette.Id, palette.Version);
        return new WriteResult<CvPaletteItem>(WriteStatus.Deleted);
    }

    private static bool IsBuiltin(Guid id) => CvPalette.Builtins.Any(item => item.Id == id);

    private static WriteResult<CvPaletteItem> Builtin() =>
        new(WriteStatus.Invalid, Errors: [new FieldError("id", "builtin")]);

    private static string Name(CvPaletteInput input) => input.Name?.Trim() ?? string.Empty;

    private static List<FieldError> Check(string name, CvColors colors, IReadOnlyList<CvPalette> stored, Guid? except)
    {
        var errors = CvPalette.Validate(name, colors).Select(issue => new FieldError(issue.Field, issue.Code)).ToList();
        var taken = CvPalette.Builtins.Select(item => item.Name)
            .Concat(stored.Where(item => item.Id != except).Select(item => item.Name))
            .Contains(name, StringComparer.OrdinalIgnoreCase);
        if (taken)
        {
            errors.Add(new FieldError("name", "taken"));
        }

        return errors;
    }

    private static CvPaletteItem Item(CvPalette palette) =>
        new(palette.Id, palette.Name, palette.Colors, palette.Version, false, null);

    [LoggerMessage(Level = LogLevel.Information, Message = "CV colour set {Action}: {PaletteId}, version {Version}")]
    private partial void LogWritten(string action, Guid paletteId, int version);
}
