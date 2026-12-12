using System.Runtime.CompilerServices;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Media;

namespace Portfolio.Infrastructure.Media;

public static class MediaRegistration
{
    /// <summary>
    /// The media library (U5): settings, the store and the processing gate (one each per process), the records, the use cases and
    /// the usage registrar (one per request), and the background services. Without a configured store the store is
    /// <see cref="UnavailableMediaStore"/>, so uploads answer 503 and everything else still works (NFR13.6).
    /// </summary>
    public static IServiceCollection AddPortfolioMedia(this IServiceCollection services, MediaSettings settings)
    {
        ArgumentNullException.ThrowIfNull(settings);

        services.AddSingleton(settings);
        services.AddSingleton(provider => new MediaStoreHealth(provider.GetRequiredService<TimeProvider>()));
        services.AddSingleton<IMediaStore>(provider => settings.Enabled
            ? new MediaStore(
                settings,
                // Network time limits and retry waits run on the real clock, not on the test clock of the host.
                TimeProvider.System,
                provider.GetRequiredService<MediaStoreHealth>(),
                provider.GetRequiredService<ILogger<MediaStore>>())
            : new UnavailableMediaStore());
        services.AddSingleton<IImageProcessor>(_ => new ImageProcessor(settings));
        services.AddSingleton(provider => new ConcurrencyGate(settings.MaxConcurrentProcessing, provider.GetRequiredService<TimeProvider>()));
        services.AddScoped<IMediaRepository, MediaRepository>();
        services.AddScoped<IProjectCoverRepository, ProjectCoverRepository>();
        services.AddScoped<IMediaUsageRegistrar, MediaUsageRegistrar>();
        services.AddScoped<MediaService>();
        services.AddScoped<ProjectCoverService>();
        services.AddScoped<OrphanSweeper>();
        if (settings.Enabled)
        {
            services.AddHostedService<MediaBucketInitializer>();
            services.AddHostedService<MediaMetricsReporter>();
            if (settings.OrphanCleanupEnabled)
            {
                services.AddHostedService<OrphanCleaner>();
            }
        }

        return services;
    }

    /// <summary>The store of a host that has none configured: every call fails like a store that is down.</summary>
    private sealed class UnavailableMediaStore : IMediaStore
    {
        public Task PutAsync(string key, ReadOnlyMemory<byte> content, CancellationToken cancellationToken) => throw new MediaStoreException();

        public Task<StoredFile?> GetAsync(string key, CancellationToken cancellationToken) => throw new MediaStoreException();

        public Task DeleteAsync(string key, CancellationToken cancellationToken) => throw new MediaStoreException();

        public async IAsyncEnumerable<StoredObject> ListAsync([EnumeratorCancellation] CancellationToken cancellationToken)
        {
            await Task.CompletedTask;
            throw new MediaStoreException();
#pragma warning disable CS0162
            yield break;
#pragma warning restore CS0162
        }

        public Task EnsureBucketAsync(CancellationToken cancellationToken) => throw new MediaStoreException();
    }
}
