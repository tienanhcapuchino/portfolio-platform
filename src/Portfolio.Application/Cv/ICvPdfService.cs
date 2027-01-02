namespace Portfolio.Application.Cv;

/// <summary>A made CV: the fingerprint of its data, the PDF and the suggested file name (PS31).</summary>
public sealed record CvPdfDocument(string Fingerprint, byte[] Content, string FileName);

/// <summary>
/// Gives the PDF of a CV. The caller reads the data and decides with <see cref="CvAvailability"/>
/// whether there is a CV at all; this keeps what was made for the same data. A failure or a
/// timeout is an exception.
/// </summary>
public interface ICvPdfService
{
    Task<CvPdfDocument> GetAsync(CvData data, CancellationToken cancellationToken);

    /// <summary>
    /// Makes a PDF that is not kept, for a preview; null when the renderer stays busy for <paramref name="gateWait"/>, so a
    /// preview never queues behind the downloads.
    /// </summary>
    Task<CvPdfDocument?> TryRenderAsync(CvData data, TimeSpan gateWait, CancellationToken cancellationToken);
}
