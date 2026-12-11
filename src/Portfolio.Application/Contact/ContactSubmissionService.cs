using Portfolio.Application.Admin;
using Portfolio.Application.Errors;
using Portfolio.Domain.Contact;

namespace Portfolio.Application.Contact;

/// <summary>What became of a submission; each value is one fixed <c>outcome</c> word of the request log (NFR1.6).</summary>
public enum ContactResultKind
{
    Stored,
    Honeypot,
    RateLimited,
    ValidationFailed,
    TurnstileRejected,
    TurnstileUnavailable,
    TurnstileCapacity,
    StorageUnavailable,
}

/// <summary>The result of a submission. It carries no value of the submission, so it can be logged as it is.</summary>
public sealed record ContactResult(ContactResultKind Kind, int RetryAfterSeconds = 0, IReadOnlyList<FieldError>? Errors = null)
{
    /// <summary>The fixed word of the request log for this result.</summary>
    public string Outcome => Kind switch
    {
        ContactResultKind.Stored => "stored",
        ContactResultKind.Honeypot => "honeypot",
        ContactResultKind.RateLimited => "rate_limited",
        ContactResultKind.ValidationFailed => "validation_failed",
        ContactResultKind.TurnstileRejected => "turnstile_rejected",
        ContactResultKind.TurnstileUnavailable => "turnstile_unavailable",
        ContactResultKind.TurnstileCapacity => "turnstile_capacity",
        _ => "storage_unavailable",
    };
}

/// <summary>
/// The steps of the contact form after the gate of the endpoint (cleared flag, body size, JSON, trusted address),
/// in the fixed order of BR2.4: the counter, the honeypot, the field rules, the bot check, the storage. A step
/// that refuses stops the others; a refusal before the bot check never calls Cloudflare or touches the database
/// (NFR5.2).
/// </summary>
public sealed class ContactSubmissionService(
    ContactRateLimiter limiter,
    ContactTurnstileGate gate,
    ITurnstileVerifier verifier,
    IContactMessageStore store,
    ContactSettings settings,
    TimeProvider clock)
{
    public async Task<ContactResult> SubmitAsync(ContactSubmission submission, ContactClient client, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(submission);
        ArgumentNullException.ThrowIfNull(client);

        // Every request that reaches this point is counted, whatever happens next (BR2.2).
        var decision = limiter.TryAcquire(client.RateKey);
        if (!decision.Permitted)
        {
            return new ContactResult(ContactResultKind.RateLimited, decision.RetryAfterSeconds);
        }

        // The honeypot answers like a success and keeps nothing, even when the other fields are wrong (BR3.1).
        if (!string.IsNullOrWhiteSpace(submission.Website))
        {
            return new ContactResult(ContactResultKind.Honeypot);
        }

        var validation = ContactRequestValidator.Validate(submission);
        if (!validation.IsValid)
        {
            return new ContactResult(ContactResultKind.ValidationFailed, Errors: validation.Errors);
        }

        var request = validation.Request!;
        var verdict = await VerifyAsync(request.TurnstileToken, cancellationToken);
        switch (verdict)
        {
            case TurnstileResult.Passed:
                break;
            case TurnstileResult.Rejected:
                return new ContactResult(ContactResultKind.TurnstileRejected);
            case TurnstileResult.Capacity:
                // The fault is the server's, so the sender's request is given back (BR2.2, NFR5.5).
                limiter.Refund(client.RateKey, decision.Generation);
                return new ContactResult(ContactResultKind.TurnstileCapacity);
            default:
                return new ContactResult(ContactResultKind.TurnstileUnavailable);
        }

        return await StoreAsync(request, client, cancellationToken);
    }

    /// <summary>
    /// The bot check behind the form's own gate. The address of the sender is not sent to Cloudflare (BR5.1):
    /// <c>remoteIp</c> is null. The place of the gate is given back on every path.
    /// </summary>
    private async Task<TurnstileResult> VerifyAsync(string token, CancellationToken cancellationToken)
    {
        using var place = gate.TryEnter();
        if (place is null)
        {
            return TurnstileResult.Capacity;
        }

        return await verifier.VerifyForHostAsync(token, null, settings.ExpectedHostname, cancellationToken);
    }

    private async Task<ContactResult> StoreAsync(ValidContactRequest request, ContactClient client, CancellationToken cancellationToken)
    {
        var hashed = IpHasher.Create(client.Address);
        var message = ContactMessage.Create(request.Name, request.Email, request.Body, hashed.Hash, hashed.Salt, clock.GetUtcNow());
        try
        {
            await store.AddAsync(message, cancellationToken);
        }
        catch (ContactStorageException)
        {
            return new ContactResult(ContactResultKind.StorageUnavailable);
        }

        return new ContactResult(ContactResultKind.Stored);
    }
}
