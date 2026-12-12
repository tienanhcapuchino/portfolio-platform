using DotNet.Testcontainers.Builders;
using DotNet.Testcontainers.Containers;
using Portfolio.Application.Media;

namespace Portfolio.IntegrationTests.Support;

/// <summary>
/// A real RustFS 1.0.7 object store in a container, the same pinned image the Compose file runs (u5-media). The keys are made
/// for each run and are not secrets: they exist only inside this container.
/// </summary>
public sealed class RustFsFixture : IAsyncLifetime
{
    public const string Image =
        "rustfs/rustfs:1.0.7@sha256:69bd3c4d8d79b74723bfd68c9fbd9085155d4d4b44a5a136d87502f3075cc68c";

    private const int S3Port = 9000;

    private readonly IContainer _container;

    public RustFsFixture()
    {
        AccessKey = "ak" + PostgresFixture.NewPassword();
        SecretKey = "sk" + PostgresFixture.NewPassword();
        _container = new ContainerBuilder(Image)
            .WithPortBinding(S3Port, true)
            .WithEnvironment("RUSTFS_ACCESS_KEY", AccessKey)
            .WithEnvironment("RUSTFS_SECRET_KEY", SecretKey)
            .WithEnvironment("RUSTFS_CONSOLE_ENABLE", "false")
            .WithWaitStrategy(Wait.ForUnixContainer().UntilHttpRequestIsSucceeded(request => request.ForPort(S3Port).ForPath("/health")))
            .Build();
    }

    public string AccessKey { get; }

    public string SecretKey { get; }

    public string Endpoint => $"http://{_container.Hostname}:{_container.GetMappedPublicPort(S3Port)}";

    public async Task InitializeAsync() => await _container.StartAsync();

    public async Task DisposeAsync() => await _container.DisposeAsync();

    /// <summary>Settings for a store of its own: a new bucket for every test keeps the tests apart.</summary>
    public MediaSettings NewSettings(string? bucket = null, int slots = 1) =>
        new(
            true,
            Endpoint,
            bucket ?? NewBucketName(),
            AccessKey,
            SecretKey,
            slots,
            MediaSettings.DefaultQuotaBytes,
            MediaSettings.DefaultMaxPixels,
            true);

    public static string NewBucketName() => "t" + Guid.NewGuid().ToString("N")[..20];

    /// <summary>Settings that point to a port nobody listens on, to test what the library does when the store is down.</summary>
    public static MediaSettings Unreachable() =>
        new(true, "http://127.0.0.1:1", NewBucketName(), "unused-access", "unused-secret-key", 1, MediaSettings.DefaultQuotaBytes, MediaSettings.DefaultMaxPixels, true);
}

/// <summary>PostgreSQL and RustFS together, for the tests of the media library that need both.</summary>
public sealed class MediaFixture : PostgresFixture
{
    public RustFsFixture RustFs { get; } = new();

    public override async Task InitializeAsync()
    {
        await Task.WhenAll(base.InitializeAsync(), RustFs.InitializeAsync());
    }

    public override async Task DisposeAsync()
    {
        await RustFs.DisposeAsync();
        await base.DisposeAsync();
    }
}

[CollectionDefinition(Name)]
public sealed class MediaCollection : ICollectionFixture<MediaFixture>
{
    public const string Name = "media";
}
