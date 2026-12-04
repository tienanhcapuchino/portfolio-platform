namespace Portfolio.Application.Revalidation;

/// <summary>Cache tags and paths of public pages that changed.</summary>
public sealed record RevalidationRequest
{
    public RevalidationRequest(IReadOnlyList<string>? tags = null, IReadOnlyList<string>? paths = null)
    {
        Tags = tags ?? [];
        Paths = paths ?? [];
        if (Tags.Count == 0 && Paths.Count == 0)
        {
            throw new ArgumentException("A revalidation request needs at least one tag or path.");
        }
    }

    public IReadOnlyList<string> Tags { get; }

    public IReadOnlyList<string> Paths { get; }
}

/// <summary>
/// In-process side of contract C8, owned by U1. Callers save first and notify afterwards; the
/// notification must never make a save fail. U3 replaces the default with the real call.
/// </summary>
public interface IRevalidationNotifier
{
    Task NotifyAsync(RevalidationRequest request, CancellationToken cancellationToken = default);
}
