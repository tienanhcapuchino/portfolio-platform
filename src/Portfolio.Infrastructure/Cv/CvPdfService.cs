using System.Collections.Concurrent;
using System.Text;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Cv;

namespace Portfolio.Infrastructure.Cv;

/// <summary>
/// Makes the CV PDF (PS31, PD4). One PDF per language is kept, with the fingerprint of the data
/// it was made from: a request whose data has the same fingerprint gets it, a different one makes a
/// new one that replaces it, so memory never grows with the number of downloads. Requests that
/// arrive while a PDF is being made wait for the same work. The renderer does not obey a
/// cancellation token, so it runs on its own thread, behind one gate for the whole process, and
/// the callers wait at most <see cref="GenerationTimeout"/>. A failure or a timeout is not kept.
/// The service is a singleton and holds no database access: the caller passes the data.
/// </summary>
public sealed partial class CvPdfService : ICvPdfService
{
    public static readonly TimeSpan GenerationTimeout = TimeSpan.FromSeconds(10);

    private readonly ICvPdfRenderer _renderer;
    private readonly ILogger<CvPdfService> _logger;
    private readonly TimeSpan _timeout;
    private readonly ConcurrentDictionary<CvLanguage, Entry> _entries = new();
    private readonly SemaphoreSlim _gate = new(1, 1);

    public CvPdfService(ICvPdfRenderer renderer, ILogger<CvPdfService> logger, TimeSpan? timeout = null)
    {
        _renderer = renderer;
        _logger = logger;
        _timeout = timeout ?? GenerationTimeout;
    }

    /// <summary>How many PDFs are kept (at most one per language).</summary>
    public int CachedCount => _entries.Count;

    public async Task<CvPdfDocument> GetAsync(CvData data, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(data);
        var language = data.Language;
        var fingerprint = CvContentFingerprint.Compute(data);
        var entry = _entries.AddOrUpdate(
            language,
            _ => NewEntry(data, fingerprint),
            (_, existing) => existing.Fingerprint == fingerprint ? existing : NewEntry(data, fingerprint));

        try
        {
            // The caller may stop waiting; the work is shared and goes on.
            return await entry.Work.Value.WaitAsync(cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception exception)
        {
            _entries.TryRemove(new KeyValuePair<CvLanguage, Entry>(language, entry));
            LogGenerationFailed(CvLanguages.Code(language), exception.GetType().Name);
            throw;
        }
    }

    public async Task<CvPdfDocument?> TryRenderAsync(CvData data, TimeSpan gateWait, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(data);
        if (!await _gate.WaitAsync(gateWait, cancellationToken))
        {
            return null;
        }

        // Without the token: once started, the work must run to its end to give the gate back.
        var work = Task.Run(() =>
        {
            try
            {
                return new CvPdfDocument(CvContentFingerprint.Compute(data), _renderer.Render(data), FileNameFor(data));
            }
            finally
            {
                _gate.Release();
            }
        });
        return await work.WaitAsync(_timeout, cancellationToken);
    }

    /// <summary>A file name of lower case letters, digits and hyphens, without accents: <c>nguyen-tien-anh-cv-vi.pdf</c>.</summary>
    public static string FileNameFor(CvData data)
    {
        ArgumentNullException.ThrowIfNull(data);
        var name = new StringBuilder();
        foreach (var character in data.FullName.ToLowerInvariant())
        {
            var plain = Unaccent(character);
            if (plain is (>= 'a' and <= 'z') or (>= '0' and <= '9'))
            {
                name.Append(plain);
            }
            else if (name.Length > 0 && name[^1] != '-')
            {
                name.Append('-');
            }
        }

        var slug = name.ToString().Trim('-');
        return $"{(slug.Length == 0 ? "cv" : slug)}-cv-{CvLanguages.Code(data.Language)}.pdf";
    }

    private Entry NewEntry(CvData data, string fingerprint) =>
        new(fingerprint, new Lazy<Task<CvPdfDocument>>(() => Generate(data, fingerprint)));

    private Task<CvPdfDocument> Generate(CvData data, string fingerprint) =>
        Task.Run(async () =>
        {
            await _gate.WaitAsync();
            try
            {
                return new CvPdfDocument(fingerprint, _renderer.Render(data), FileNameFor(data));
            }
            finally
            {
                _gate.Release();
            }
        }).WaitAsync(_timeout);

    private static char Unaccent(char character)
    {
        const string From = "àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ";
        const string To = "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd";
        var index = From.IndexOf(character, StringComparison.Ordinal);
        return index >= 0 ? To[index] : character;
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "The CV in language {Language} could not be made: {ErrorType}")]
    private partial void LogGenerationFailed(string language, string errorType);

    private sealed record Entry(string Fingerprint, Lazy<Task<CvPdfDocument>> Work);
}
