namespace Portfolio.Application.Content;

/// <summary>
/// A public read did not finish within its deadline. It is a server error (500), never an empty
/// answer, and it carries no detail that could name the database host.
/// </summary>
public sealed class ContentReadTimeoutException : Exception
{
    public ContentReadTimeoutException()
        : base("The content read did not finish within its deadline.")
    {
    }

    public ContentReadTimeoutException(string message)
        : base(message)
    {
    }

    public ContentReadTimeoutException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
