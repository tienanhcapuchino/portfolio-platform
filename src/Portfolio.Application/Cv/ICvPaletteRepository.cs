using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>One write in one transaction; writes to the sets run one after the other, so a name cannot be taken twice.</summary>
public interface ICvPaletteScope : IAsyncDisposable
{
    IReadOnlyList<CvPalette> Palettes { get; }

    void Add(CvPalette palette);

    void Remove(CvPalette palette);

    Task CommitAsync(CancellationToken cancellationToken);
}

public interface ICvPaletteRepository
{
    /// <summary>The stored sets, oldest first, read only.</summary>
    Task<IReadOnlyList<CvPalette>> ListAsync(CancellationToken cancellationToken);

    Task<ICvPaletteScope> OpenAsync(CancellationToken cancellationToken);
}
