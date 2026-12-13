namespace Portfolio.Domain.Content;

/// <summary>One thing wrong with a write: the field (as named in the API), a stable code and, when it applies, the language (BR1.2).</summary>
public sealed record ContentIssue(string Field, string Code, ContentLanguage? Language = null)
{
    public const string TooLong = "too_long";
    public const string MissingField = "missing_field";
    public const string Invalid = "invalid";
    public const string SlugLocked = "slug_locked";
}

/// <summary>The write limits of U6 (BR1.2): they apply when saving, not to what is stored already.</summary>
public static class WriteLimits
{
    public const int Title = 120;
    public const int ProjectSummary = 300;
    public const int Body = 100_000;
}

/// <summary>Small checks shared by the write rules of the content types; each adds to a list instead of throwing.</summary>
public static class ContentChecks
{
    /// <summary>A text that, in each language, may be at most <paramref name="max"/> characters.</summary>
    public static void Length(List<ContentIssue> issues, string field, LocalizedText? text, int max)
    {
        if (text?.Vi?.Length > max)
        {
            issues.Add(new ContentIssue(field, ContentIssue.TooLong, ContentLanguage.Vi));
        }

        if (text?.En?.Length > max)
        {
            issues.Add(new ContentIssue(field, ContentIssue.TooLong, ContentLanguage.En));
        }
    }

    /// <summary>A text that must have both languages (Q4 = B) and fit the limit.</summary>
    public static void BothLanguages(List<ContentIssue> issues, string field, LocalizedText? text, int max)
    {
        if (text?.Vi is null)
        {
            issues.Add(new ContentIssue(field, ContentIssue.MissingField, ContentLanguage.Vi));
        }

        if (text?.En is null)
        {
            issues.Add(new ContentIssue(field, ContentIssue.MissingField, ContentLanguage.En));
        }

        Length(issues, field, text, max);
    }

    /// <summary>Runs a rule of the model that throws and turns its complaint into an issue.</summary>
    public static void Guard(List<ContentIssue> issues, Action rule)
    {
        try
        {
            rule();
        }
        catch (ContentValidationException exception)
        {
            issues.Add(new ContentIssue(exception.Field, ContentIssue.Invalid));
        }
    }
}
