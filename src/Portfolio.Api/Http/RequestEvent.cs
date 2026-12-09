namespace Portfolio.Api.Http;

/// <summary>
/// A short, fixed code an endpoint can attach to the request summary (the <c>EventCode</c> property),
/// so a login, a refusal or a logout can be told apart in the log without logging any body, cookie
/// or header (BR8.1).
/// </summary>
public static class RequestEvent
{
    public const string ItemKey = "portfolio.event-code";

    public const string PropertyName = "EventCode";

    public static void Set(HttpContext context, string code) => context.Items[ItemKey] = code;

    public static string? Of(HttpContext context) =>
        context.Items.TryGetValue(ItemKey, out var value) ? value as string : null;
}
