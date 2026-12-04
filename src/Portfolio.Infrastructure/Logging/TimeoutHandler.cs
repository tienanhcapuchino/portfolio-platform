namespace Portfolio.Infrastructure.Logging;

/// <summary>Bounds every call that ships logs to Seq.</summary>
public sealed class TimeoutHandler(TimeSpan timeout, HttpMessageHandler inner) : DelegatingHandler(inner)
{
    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request,
        CancellationToken cancellationToken)
    {
        using var bounded = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        bounded.CancelAfter(timeout);
        return await base.SendAsync(request, bounded.Token);
    }
}
