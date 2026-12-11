namespace Portfolio.Application.Contact;

/// <summary>
/// The form's own gate on calls to the bot check (NFR5.5, NFR8.4): at most <c>Contact:TurnstileConcurrency</c>
/// calls at once (default 10), smaller than the 20 places the verifier shares with the admin login, so a flood
/// on the form can never take every place from the login. A request that finds no place is refused at once and
/// never waits. A place taken is always given back.
/// </summary>
public sealed class ContactTurnstileGate : IDisposable
{
    private readonly SemaphoreSlim _places;

    public ContactTurnstileGate(int places)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(places, 1);
        _places = new SemaphoreSlim(places, places);
    }

    /// <summary>Takes a place without waiting. Dispose the lease to give it back; null means the gate is full.</summary>
    public Lease? TryEnter() => _places.Wait(0, CancellationToken.None) ? new Lease(_places) : null;

    public void Dispose() => _places.Dispose();

    /// <summary>A place taken; disposing it twice gives it back once.</summary>
    public sealed class Lease(SemaphoreSlim places) : IDisposable
    {
        private int _released;

        public void Dispose()
        {
            if (Interlocked.Exchange(ref _released, 1) == 0)
            {
                places.Release();
            }
        }
    }
}
