using Portfolio.Application.Media;
using Portfolio.Domain.Branding;

namespace Portfolio.Application.Branding;

/// <summary>
/// One save in one transaction. The branding row is locked when the scope opens, so two saves run one after the other and the version
/// check is exact, also for the first save, when there is no row yet (BR21.1). Nothing is stored until <see cref="CommitAsync"/>;
/// disposing the scope without it undoes everything.
/// </summary>
public interface IBrandingScope : IAsyncDisposable
{
    /// <summary>The locked settings, or null before the first save.</summary>
    SiteSettings? Entity { get; }

    /// <summary>Adds the record of the first save.</summary>
    void Add(SiteSettings settings);

    /// <summary>
    /// Replaces the usage rows of role <c>logo</c> and of role <c>favicon</c> of the settings, and no others (BR22.5), in this
    /// transaction. Throws <see cref="BrandingMediaMissingException"/> when an image is gone at this moment (BR22.6).
    /// </summary>
    Task SetImageUsagesAsync(IReadOnlyCollection<Guid> logoMediaIds, Guid? faviconMediaId, CancellationToken cancellationToken);

    /// <summary>Stores the change and ends the transaction. Throws <see cref="BrandingMediaMissingException"/> when an image is gone (BR22.6).</summary>
    Task CommitAsync(CancellationToken cancellationToken);
}

/// <summary>An image of a setting was deleted between the check and the write (BR22.6): the save is a 422, not a server error.</summary>
public sealed class BrandingMediaMissingException() : Exception("An image of the branding settings is no longer in the library.");

/// <summary>The branding record and what the use cases around it read (contract C9b for the images).</summary>
public interface IBrandingRepository
{
    /// <summary>The settings as saved, read only; null before the first save.</summary>
    Task<SiteSettings?> GetAsync(CancellationToken cancellationToken);

    /// <summary>Starts the transaction of a save and locks the row (or the place of the first row).</summary>
    Task<IBrandingScope> OpenAsync(CancellationToken cancellationToken);

    /// <summary>The public path, size and alt texts of the images given; an image that is not in the library is not in the result.</summary>
    Task<IReadOnlyList<MediaDimensions>> GetDimensionsAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken);

    /// <summary>
    /// The full name in the profile in the language, or null when there is no profile or the name of that language is empty (BR21.4).
    /// </summary>
    Task<string?> GetProfileNameAsync(string lang, CancellationToken cancellationToken);
}
