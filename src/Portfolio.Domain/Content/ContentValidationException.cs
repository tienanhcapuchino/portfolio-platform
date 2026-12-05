namespace Portfolio.Domain.Content;

/// <summary>A content item that breaks a rule of the model. Nothing of the item is stored.</summary>
public sealed class ContentValidationException(string field, string reason)
    : Exception($"{field}: {reason}")
{
    /// <summary>The offending field, named as in the model (for example <c>repositoryUrl</c>).</summary>
    public string Field { get; } = field;
}
