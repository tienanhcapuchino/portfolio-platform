using Portfolio.Application.Media;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>A store in memory that can be told to fail.</summary>
internal sealed class FakeMediaStore : IMediaStore
{
    public Dictionary<string, (byte[] Data, DateTimeOffset Modified)> Files { get; } = [];

    public bool FailPut { get; set; }

    public bool FailDelete { get; set; }

    public bool FailGet { get; set; }

    public int DeleteCalls { get; private set; }

    public Task PutAsync(string key, ReadOnlyMemory<byte> content, CancellationToken cancellationToken)
    {
        if (FailPut)
        {
            throw new MediaStoreException();
        }

        Files[key] = (content.ToArray(), DateTimeOffset.UtcNow);
        return Task.CompletedTask;
    }

    public Task<StoredFile?> GetAsync(string key, CancellationToken cancellationToken)
    {
        if (FailGet)
        {
            throw new MediaStoreException();
        }

        return Task.FromResult<StoredFile?>(Files.TryGetValue(key, out var file) ? new StoredFile(new MemoryStream(file.Data), file.Data.Length) : null);
    }

    public Task DeleteAsync(string key, CancellationToken cancellationToken)
    {
        DeleteCalls++;
        if (FailDelete)
        {
            throw new MediaStoreException();
        }

        Files.Remove(key);
        return Task.CompletedTask;
    }

    public async IAsyncEnumerable<StoredObject> ListAsync([System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken cancellationToken)
    {
        await Task.CompletedTask;
        foreach (var (key, file) in Files.ToList())
        {
            yield return new StoredObject(key, file.Modified);
        }
    }

    public Task EnsureBucketAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}

/// <summary>A processor that gives one fixed result or refuses.</summary>
internal sealed class FakeImageProcessor : IImageProcessor
{
    public ImageRejection? Reject { get; set; }

    public int Calls { get; private set; }

    public Action? OnProcess { get; set; }

    public int OutputBytes { get; set; } = 1000;

    public ProcessedImage Process(ReadOnlyMemory<byte> content)
    {
        Calls++;
        OnProcess?.Invoke();
        if (Reject is { } reason)
        {
            throw new ImageRejectedException(reason);
        }

        return new ProcessedImage(new byte[OutputBytes], 640, 480, 640 * 480);
    }
}

/// <summary>A repository in memory with the same rules as the database one (usages block a delete).</summary>
internal sealed class FakeMediaRepository : IMediaRepository
{
    public List<MediaAsset> Assets { get; } = [];

    public HashSet<(Guid Media, Guid Project)> Usages { get; } = [];

    public Exception? AddFailure { get; set; }

    public Task<MediaPage> ListAsync(int page, int pageSize, CancellationToken cancellationToken)
    {
        var items = Assets.OrderByDescending(asset => asset.UploadedAt).Skip((page - 1) * pageSize).Take(pageSize).Select(ItemOf).ToList();
        return Task.FromResult(new MediaPage(items, page, pageSize, Assets.Count));
    }

    public Task<MediaStats> StatsAsync(CancellationToken cancellationToken) =>
        Task.FromResult(new MediaStats(Assets.Count, Assets.Sum(asset => asset.SizeBytes)));

    public Task<MediaItem> AddAsync(MediaAsset asset, CancellationToken cancellationToken)
    {
        if (AddFailure is not null)
        {
            throw AddFailure;
        }

        Assets.Add(asset);
        return Task.FromResult(ItemOf(asset));
    }

    public Task<MediaItem?> FindAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Assets.FirstOrDefault(asset => asset.Id == id) is { } found ? ItemOf(found) : null);

    public Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Assets.Any(asset => asset.Id == id));

    public Task<MediaDeleteResult> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var asset = Assets.FirstOrDefault(item => item.Id == id);
        if (asset is null)
        {
            return Task.FromResult(new MediaDeleteResult(MediaDeleteStatus.NotFound, null, []));
        }

        var used = Usages.Where(usage => usage.Media == id).Select(usage => new MediaUsageItem("project", usage.Project, "Project", false)).ToList();
        if (used.Count > 0)
        {
            return Task.FromResult(new MediaDeleteResult(MediaDeleteStatus.InUse, null, used));
        }

        Assets.Remove(asset);
        return Task.FromResult(new MediaDeleteResult(MediaDeleteStatus.Deleted, asset.StorageKey, []));
    }

    public Task<IReadOnlyList<MediaUsageItem>?> ListUsagesAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<MediaUsageItem>?>(
            Assets.Any(asset => asset.Id == id)
                ? Usages.Where(usage => usage.Media == id).Select(usage => new MediaUsageItem("project", usage.Project, "Project", false)).ToList()
                : null);

    public Task<MediaItem?> UpdateAltAsync(Guid id, string? altVi, string? altEn, CancellationToken cancellationToken)
    {
        var asset = Assets.FirstOrDefault(item => item.Id == id);
        asset?.SetAlt(altVi, altEn);
        return Task.FromResult(asset is null ? null : ItemOf(asset));
    }

    public Task<IReadOnlySet<string>> KnownKeysAsync(IReadOnlyCollection<string> keys, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlySet<string>>(Assets.Select(asset => asset.StorageKey).Where(keys.Contains).ToHashSet());

    private MediaItem ItemOf(MediaAsset asset) =>
        new(asset.Id, asset.FileName, asset.PublicPath, asset.ContentType, asset.SizeBytes, asset.Width, asset.Height, asset.AltVi, asset.AltEn, asset.UploadedAt, Usages.Count(usage => usage.Media == asset.Id), []);
}

internal sealed class FakeCoverRepository : IProjectCoverRepository
{
    public CoverChange Next { get; set; } = new(CoverStatus.Changed, "my-project", null);

    public int SetCalls { get; private set; }

    public int RemoveCalls { get; private set; }

    public Task<IReadOnlyList<ProjectOption>> ListOptionsAsync(CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<ProjectOption>>([new ProjectOption(Guid.CreateVersion7(), "A", null)]);

    public Task<CoverChange> SetCoverAsync(Guid projectId, Guid mediaId, CancellationToken cancellationToken)
    {
        SetCalls++;
        return Task.FromResult(Next);
    }

    public Task<CoverChange> RemoveCoverAsync(Guid projectId, CancellationToken cancellationToken)
    {
        RemoveCalls++;
        return Task.FromResult(Next);
    }
}

internal sealed class RecordingNotifier : IRevalidationNotifier
{
    public List<RevalidationRequest> Requests { get; } = [];

    public Exception? Failure { get; set; }

    public Task NotifyAsync(RevalidationRequest request, CancellationToken cancellationToken = default)
    {
        Requests.Add(request);
        return Failure is null ? Task.CompletedTask : Task.FromException(Failure);
    }
}
