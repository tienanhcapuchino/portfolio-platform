namespace Portfolio.Application.Content;

/// <summary>
/// The optional <c>lang</c> query parameter of the project list (BR2.3): absent, or exactly one
/// value that is <c>vi</c> or <c>en</c>. At this stage it filters nothing and changes no response.
/// </summary>
public static class LanguageParameter
{
    public const string Name = "lang";

    public static bool IsValid(IReadOnlyCollection<string?> values)
    {
        ArgumentNullException.ThrowIfNull(values);
        if (values.Count == 0)
        {
            return true;
        }

        return values.Count == 1 && values.Single() is "vi" or "en";
    }
}
