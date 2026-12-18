using Portfolio.Application.Branding;
using Portfolio.Application.Media;
using Portfolio.Domain.Branding;

namespace Portfolio.UnitTests.Branding.Application;

/// <summary>A branding repository in memory: the one record, the images of the library and the name in the profile.</summary>
internal sealed class FakeBrandingRepository : IBrandingRepository
{
    public SiteSettings? Stored { get; set; }

    public Dictionary<Guid, MediaDimensions> Library { get; } = [];

    public string? ProfileNameVi { get; set; }

    public string? ProfileNameEn { get; set; }

    public int ProfileReads { get; private set; }

    public int Commits { get; private set; }

    public bool MissingAtCommit { get; set; }

    public List<(IReadOnlyCollection<Guid> Logos, Guid? Favicon)> Usages { get; } = [];

    public MediaDimensions AddImage(int width, int height, string altVi = "", string altEn = "")
    {
        var id = Guid.CreateVersion7();
        var image = new MediaDimensions(id, $"/media/{id}", width, height, altVi, altEn);
        Library[id] = image;
        return image;
    }

    public Task<SiteSettings?> GetAsync(CancellationToken cancellationToken) => Task.FromResult(Stored);

    public Task<IBrandingScope> OpenAsync(CancellationToken cancellationToken) => Task.FromResult<IBrandingScope>(new Scope(this));

    public Task<IReadOnlyList<MediaDimensions>> GetDimensionsAsync(IReadOnlyCollection<Guid> mediaIds, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<MediaDimensions>>(mediaIds.Where(Library.ContainsKey).Select(id => Library[id]).ToList());

    public Task<string?> GetProfileNameAsync(string lang, CancellationToken cancellationToken)
    {
        ProfileReads++;
        return Task.FromResult(lang == "vi" ? ProfileNameVi : ProfileNameEn);
    }

    private sealed class Scope(FakeBrandingRepository owner) : IBrandingScope
    {
        public SiteSettings? Entity { get; private set; } = owner.Stored;

        public void Add(SiteSettings settings) => Entity = settings;

        public Task SetImageUsagesAsync(IReadOnlyCollection<Guid> logoMediaIds, Guid? faviconMediaId, CancellationToken cancellationToken)
        {
            owner.Usages.Add((logoMediaIds, faviconMediaId));
            return Task.CompletedTask;
        }

        public Task CommitAsync(CancellationToken cancellationToken)
        {
            if (owner.MissingAtCommit)
            {
                // The image is gone now, as a delete between the check and the write would leave it.
                foreach (var id in owner.Library.Keys.ToList())
                {
                    owner.Library.Remove(id);
                }

                throw new BrandingMediaMissingException();
            }

            owner.Stored = Entity;
            owner.Commits++;
            return Task.CompletedTask;
        }

        public ValueTask DisposeAsync() => ValueTask.CompletedTask;
    }
}
