namespace Portfolio.Application.Media;

/// <summary>
/// Lets only a few images be decoded at a time (NFR13.2, NFR13.15): the memory of the api is small. A caller that finds
/// no free slot in <see cref="WaitLimit"/> gets null and answers 429. The slot is held only while the image is
/// processed, not while it is written to the store.
/// </summary>
public sealed class ConcurrencyGate(int slots, TimeProvider clock) : IDisposable
{
    public static readonly TimeSpan WaitLimit = TimeSpan.FromSeconds(30);

    private readonly SemaphoreSlim _semaphore = new(slots, slots);

    public int Available => _semaphore.CurrentCount;

    /// <summary>A lease to dispose when done, or null when no slot became free in <paramref name="wait"/>.</summary>
    public async Task<IDisposable?> EnterAsync(TimeSpan wait, CancellationToken cancellationToken)
    {
        using var timeout = new CancellationTokenSource(wait, clock);
        using var linked = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, timeout.Token);
        try
        {
            await _semaphore.WaitAsync(linked.Token);
            return new Lease(_semaphore);
        }
        catch (OperationCanceledException) when (timeout.IsCancellationRequested && !cancellationToken.IsCancellationRequested)
        {
            return null;
        }
    }

    public void Dispose() => _semaphore.Dispose();

    private sealed class Lease(SemaphoreSlim semaphore) : IDisposable
    {
        private int _released;

        public void Dispose()
        {
            if (Interlocked.Exchange(ref _released, 1) == 0)
            {
                semaphore.Release();
            }
        }
    }
}
