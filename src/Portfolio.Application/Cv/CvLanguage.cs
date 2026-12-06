namespace Portfolio.Application.Cv;

/// <summary>The two languages a CV can be made in.</summary>
public enum CvLanguage
{
    En,
    Vi,
}

public static class CvLanguages
{
    public static IReadOnlyList<CvLanguage> All { get; } = [CvLanguage.En, CvLanguage.Vi];

    public static string Code(CvLanguage language) => language == CvLanguage.Vi ? "vi" : "en";

    /// <summary>Exactly <c>vi</c> or <c>en</c>; nothing else (not even another case) is a language.</summary>
    public static bool TryParse(string? code, out CvLanguage language)
    {
        switch (code)
        {
            case "vi":
                language = CvLanguage.Vi;
                return true;
            case "en":
                language = CvLanguage.En;
                return true;
            default:
                language = default;
                return false;
        }
    }
}
