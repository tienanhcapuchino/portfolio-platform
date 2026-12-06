namespace Portfolio.Application.Cv;

/// <summary>The <c>utm_campaign</c> of a CV download (PS34).</summary>
public static class UtmCampaign
{
    public const string ParameterName = "utm_campaign";

    public const int MaxLength = 64;

    /// <summary>
    /// Trimmed and lower cased; valid when it is only lower case ASCII letters, digits and single
    /// hyphens inside the text, at most 64 characters. A text that is not valid, or absent, is null
    /// (the group "unknown").
    /// </summary>
    public static string? Normalize(string? value)
    {
        var text = value?.Trim();
        if (string.IsNullOrEmpty(text) || text.Length > MaxLength)
        {
            return null;
        }

        var result = new char[text.Length];
        for (var index = 0; index < text.Length; index++)
        {
            var character = text[index];
            if (character is >= 'A' and <= 'Z')
            {
                character = (char)(character + ('a' - 'A'));
            }

            var isWordCharacter = character is (>= 'a' and <= 'z') or (>= '0' and <= '9');
            if (!isWordCharacter && character != '-')
            {
                return null;
            }

            result[index] = character;
        }

        var normalized = new string(result);
        return normalized[0] == '-' || normalized[^1] == '-' || normalized.Contains("--", StringComparison.Ordinal)
            ? null
            : normalized;
    }
}
