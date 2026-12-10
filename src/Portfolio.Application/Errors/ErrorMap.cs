using System.Globalization;

namespace Portfolio.Application.Errors;

/// <summary>Maps errors produced by the web framework to a code (table in the functional design).</summary>
public static class ErrorMap
{
    public static string CodeForFrameworkStatus(int status) => status switch
    {
        400 => ErrorCodes.BadRequest,
        401 => ErrorCodes.Unauthenticated,
        403 => ErrorCodes.Forbidden,
        404 => ErrorCodes.NotFound,
        405 => ErrorCodes.MethodNotAllowed,
        413 => ErrorCodes.RequestTooLarge,
        423 => ErrorCodes.AccountLocked,
        415 => ErrorCodes.UnsupportedMediaType,
        429 => ErrorCodes.RateLimited,
        >= 400 and < 500 => ErrorCodes.BadRequest,
        _ => ErrorCodes.InternalError,
    };

    /// <summary>A short English summary, never meant to be shown to a visitor.</summary>
    public static string TitleFor(string code)
    {
        var words = code.Replace('_', ' ');
        return char.ToUpper(words[0], CultureInfo.InvariantCulture) + words[1..];
    }
}
