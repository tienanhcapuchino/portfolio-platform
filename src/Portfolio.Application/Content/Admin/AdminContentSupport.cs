using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Content.Markdown;
using Portfolio.Application.Errors;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content.Admin;

/// <summary>Small pieces every admin write shares.</summary>
public static partial class AdminContentSupport
{
    public static string Lang(ContentLanguage language) => language == ContentLanguage.Vi ? "vi" : "en";

    public static IReadOnlyList<FieldError> ToErrors(IEnumerable<ContentIssue> issues) =>
        issues.Select(issue => new FieldError(issue.Field, issue.Code, issue.Language is { } language ? Lang(language) : null)).ToList();

    /// <summary>The languages of a publish request; null when the list is empty or names a language the site does not have.</summary>
    public static IReadOnlyList<ContentLanguage>? ParseLanguages(IReadOnlyList<string>? names)
    {
        if (names is not { Count: > 0 })
        {
            return null;
        }

        var languages = new List<ContentLanguage>();
        foreach (var name in names)
        {
            switch (name)
            {
                case "vi":
                    languages.Add(ContentLanguage.Vi);
                    break;
                case "en":
                    languages.Add(ContentLanguage.En);
                    break;
                default:
                    return null;
            }
        }

        return languages.Distinct().ToList();
    }

    /// <summary>
    /// Runs the shared Markdown check on both languages of a text field (BR4.5 to BR4.7): the errors keep their line, column,
    /// language and field, and the ids of the library images in the text are returned for the usage rows.
    /// </summary>
    public static (IReadOnlyList<FieldError> Errors, HashSet<Guid> MediaIds) CheckMarkdown(MarkdownRenderer renderer, string field, LocalizedText text)
    {
        var errors = new List<FieldError>();
        var ids = new HashSet<Guid>();
        foreach (var (language, value) in new[] { (ContentLanguage.Vi, text.Vi), (ContentLanguage.En, text.En) })
        {
            var result = renderer.Render(value);
            errors.AddRange(result.Errors.Select(error => new FieldError(field, error.Code, Lang(language), error.Line, error.Column, error.Component)));
            ids.UnionWith(result.MediaIds);
        }

        return (errors, ids);
    }

    /// <summary>Lower case, no accents, single hyphens, at most 100 characters (BR1.5); empty when nothing is left.</summary>
    private const string Accented = "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ";
    private const string Plain = "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyydAAAAAAAAAAAAAAAAAEEEEEEEEEEEIIIIIOOOOOOOOOOOOOOOOOUUUUUUUUUUUYYYYYD";

    public static string Slugify(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return string.Empty;
        }

        // The runtime runs with invariant globalization, where Unicode normalization does not take accents apart: a table does it.
        var builder = new StringBuilder();
        foreach (var character in text)
        {
            var index = Accented.IndexOf(character);
            builder.Append(index >= 0 ? Plain[index] : character);
        }

        var slug = NotAlphanumeric().Replace(builder.ToString().ToLowerInvariant(), "-").Trim('-');
        return slug.Length > ContentRules.SlugMaxLength ? slug[..ContentRules.SlugMaxLength].Trim('-') : slug;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NotAlphanumeric();
}

/// <summary>
/// Tells the public site what changed after a save (C8u). The save has finished and its answer does not wait for this: a failure is
/// logged (kind and slug only) and never reaches the caller (BR12.2).
/// </summary>
public sealed partial class ContentRefresher(IRevalidationNotifier notifier, ILogger<ContentRefresher> logger)
{
    public async Task RefreshAsync(RevalidationRequest request, string kind)
    {
        try
        {
            await notifier.NotifyAsync(request, CancellationToken.None);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            LogRefreshFailed(kind, exception.GetType().Name);
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "The public site could not be told about a change of {Kind}: {ErrorType}")]
    private partial void LogRefreshFailed(string kind, string errorType);
}
