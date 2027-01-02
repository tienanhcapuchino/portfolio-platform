using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>One write in one transaction; two writes run one after the other, also when there is no row yet.</summary>
public interface ICvLayoutScope : IAsyncDisposable
{
    /// <summary>The locked record, or null before the first save.</summary>
    CvLayoutRecord? Record { get; }

    void Add(CvLayoutRecord record);

    Task CommitAsync(CancellationToken cancellationToken);
}

public interface ICvLayoutRepository
{
    /// <summary>The record of a language, read only; null before the first save.</summary>
    Task<CvLayoutRecord?> GetAsync(CvLanguage language, CancellationToken cancellationToken);

    /// <summary>What the public PDF follows: the published layout, or the default when there is none that can be used.</summary>
    Task<CvLayout> GetPublishedAsync(CvLanguage language, CancellationToken cancellationToken);

    Task<ICvLayoutScope> OpenAsync(CvLanguage language, CancellationToken cancellationToken);
}
