using System.Net;
using System.Runtime.CompilerServices;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Media;

namespace Portfolio.Infrastructure.Media;

/// <summary>
/// The object store of the library through <c>AWSSDK.S3</c>, used only as an S3 client against RustFS in the same
/// Compose network (no AWS service). Every call has a 10 second limit; a read is tried again twice with a growing wait and a
/// write once (NFR13.6). The bucket is made in the background and again on the first upload if it is missing. A failure
/// is logged by type and status only: a key, a secret or the text of the error never reaches the log (NFR6.7).
/// </summary>
public sealed partial class MediaStore : IMediaStore, IDisposable
{
    public static readonly TimeSpan CallLimit = TimeSpan.FromSeconds(10);

    private static readonly TimeSpan[] ReadWaits = [TimeSpan.FromMilliseconds(200), TimeSpan.FromMilliseconds(600)];
    private static readonly TimeSpan[] WriteWaits = [TimeSpan.FromMilliseconds(300)];

    private readonly IAmazonS3 _client;
    private readonly string _bucket;
    private readonly TimeProvider _clock;
    private readonly MediaStoreHealth _health;
    private readonly ILogger<MediaStore> _logger;
    private readonly SemaphoreSlim _bucketLock = new(1, 1);
    private volatile bool _bucketReady;

    public MediaStore(MediaSettings settings, TimeProvider clock, MediaStoreHealth health, ILogger<MediaStore> logger)
        : this(CreateClient(settings), settings.Bucket, clock, health, logger)
    {
    }

    public MediaStore(IAmazonS3 client, string bucket, TimeProvider clock, MediaStoreHealth health, ILogger<MediaStore> logger)
    {
        _client = client;
        _bucket = bucket;
        _clock = clock;
        _health = health;
        _logger = logger;
    }

    public async Task PutAsync(string key, ReadOnlyMemory<byte> content, CancellationToken cancellationToken)
    {
        await EnsureBucketAsync(cancellationToken);
        await RunAsync(
            "put",
            WriteWaits,
            async token =>
            {
                using var stream = new MemoryStream(content.ToArray(), writable: false);
                await _client.PutObjectAsync(
                    new PutObjectRequest
                    {
                        BucketName = _bucket,
                        Key = key,
                        InputStream = stream,
                        ContentType = Portfolio.Domain.Media.MediaAsset.WebpContentType,
                        UseChunkEncoding = false,
                    },
                    token);
                return true;
            },
            cancellationToken);
    }

    public async Task<StoredFile?> GetAsync(string key, CancellationToken cancellationToken)
    {
        try
        {
            return await RunAsync(
                "get",
                ReadWaits,
                async token =>
                {
                    var response = await _client.GetObjectAsync(_bucket, key, token);
                    return new StoredFile(response.ResponseStream, response.ContentLength, response);
                },
                cancellationToken);
        }
        catch (NotFoundException)
        {
            return null;
        }
    }

    public Task DeleteAsync(string key, CancellationToken cancellationToken) =>
        RunAsync(
            "delete",
            WriteWaits,
            async token =>
            {
                await _client.DeleteObjectAsync(_bucket, key, token);
                return true;
            },
            cancellationToken);

    public async IAsyncEnumerable<StoredObject> ListAsync([EnumeratorCancellation] CancellationToken cancellationToken)
    {
        string? continuation = null;
        do
        {
            var token = continuation;
            var page = await RunAsync(
                "list",
                ReadWaits,
                call => _client.ListObjectsV2Async(
                    new ListObjectsV2Request { BucketName = _bucket, ContinuationToken = token, MaxKeys = 1000 },
                    call),
                cancellationToken);
            foreach (var item in page.S3Objects ?? [])
            {
                if (item.Key is { } key)
                {
                    yield return new StoredObject(key, new DateTimeOffset(DateTime.SpecifyKind(item.LastModified ?? DateTime.UtcNow, DateTimeKind.Utc)));
                }
            }

            continuation = page.IsTruncated == true ? page.NextContinuationToken : null;
        }
        while (continuation is not null);
    }

    public async Task EnsureBucketAsync(CancellationToken cancellationToken)
    {
        if (_bucketReady)
        {
            return;
        }

        await _bucketLock.WaitAsync(cancellationToken);
        try
        {
            if (_bucketReady)
            {
                return;
            }

            await RunAsync(
                "bucket",
                ReadWaits,
                async token =>
                {
                    try
                    {
                        await _client.PutBucketAsync(new PutBucketRequest { BucketName = _bucket }, token);
                    }
                    catch (AmazonS3Exception exception) when (exception.ErrorCode is "BucketAlreadyOwnedByYou" or "BucketAlreadyExists")
                    {
                        // Made earlier: that is the state this call wants.
                    }

                    return true;
                },
                cancellationToken);
            _bucketReady = true;
        }
        finally
        {
            _bucketLock.Release();
        }
    }

    public void Dispose()
    {
        _client.Dispose();
        _bucketLock.Dispose();
    }

    private static AmazonS3Client CreateClient(MediaSettings settings) =>
        new(
            new BasicAWSCredentials(settings.AccessKey, settings.SecretKey),
            new AmazonS3Config
            {
                ServiceURL = settings.Endpoint,
                ForcePathStyle = true,
                AuthenticationRegion = "us-east-1",
                Timeout = CallLimit,
                // The retries are ours, so the total wait of an upload stays known (performance design).
                MaxErrorRetry = 0,
                // RustFS does not need the extra checksum trailers newer SDKs add by default.
                RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
                ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
            });

    private async Task<T> RunAsync<T>(
        string operation,
        TimeSpan[] waits,
        Func<CancellationToken, Task<T>> call,
        CancellationToken cancellationToken)
    {
        for (var attempt = 0; ; attempt++)
        {
            using var limit = new CancellationTokenSource(CallLimit, _clock);
            using var linked = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, limit.Token);
            try
            {
                return await call(linked.Token);
            }
            catch (AmazonS3Exception exception) when (exception.StatusCode == HttpStatusCode.NotFound
                && exception.ErrorCode is "NoSuchKey" or "NotFound")
            {
                throw new NotFoundException();
            }
            catch (Exception exception) when (exception is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                var retryable = IsRetryable(exception);
                if (retryable && attempt < waits.Length)
                {
                    await Task.Delay(waits[attempt], _clock, cancellationToken);
                    continue;
                }

                _health.RecordFailure();
                LogStoreFailed(operation, exception.GetType().Name, StatusOf(exception));
                throw new MediaStoreException(exception);
            }
        }
    }

    private static bool IsRetryable(Exception exception) => exception switch
    {
        AmazonS3Exception s3 => (int)s3.StatusCode >= 500 || s3.StatusCode == 0,
        AmazonServiceException service => (int)service.StatusCode >= 500,
        _ => true,
    };

    private static int StatusOf(Exception exception) => exception is AmazonServiceException service ? (int)service.StatusCode : 0;

    [LoggerMessage(Level = LogLevel.Warning, Message = "The media store failed on {Operation}: {ErrorType} {Status}")]
    private partial void LogStoreFailed(string operation, string errorType, int status);

    private sealed class NotFoundException : Exception;
}
