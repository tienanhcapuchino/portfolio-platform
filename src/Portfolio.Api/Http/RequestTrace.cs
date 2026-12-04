using System.Diagnostics;

namespace Portfolio.Api.Http;

/// <summary>The correlation id of a request: the W3C trace id, also adopted from the caller.</summary>
public static class RequestTrace
{
    public static string IdOf(HttpContext context) =>
        Activity.Current?.TraceId.ToString() ?? context.TraceIdentifier;
}
