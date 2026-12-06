using QuestPDF.Drawing;
using QuestPDF.Infrastructure;

namespace Portfolio.Infrastructure.Cv;

/// <summary>
/// Registers the font of the CV once. The files are in the "fonts" folder next to the assemblies
/// (also inside the Docker image), so the PDF never depends on the fonts of the system and the
/// image can stay read only. The font has the Vietnamese letters with all their marks; to change
/// it, put the files of another font in <c>Cv/Fonts</c> and change <see cref="Family"/>.
/// </summary>
public static class CvFonts
{
    /// <summary>The family name of the registered files.</summary>
    public const string Family = "Geist";

    private static readonly object Gate = new();
    private static bool _registered;

    public static string DefaultDirectory => Path.Combine(AppContext.BaseDirectory, "fonts");

    public static void EnsureRegistered(string? directory = null)
    {
        lock (Gate)
        {
            if (_registered)
            {
                return;
            }

            var folder = directory ?? DefaultDirectory;
            var files = Directory.Exists(folder) ? Directory.GetFiles(folder, "*.ttf") : [];
            if (files.Length == 0)
            {
                throw new InvalidOperationException("The font files of the CV are missing from " + folder);
            }

            // The Community license of QuestPDF is free for a person and for an organisation that
            // earns less than one million US dollars a year (checked in the NFR design, Q5).
            QuestPDF.Settings.License = LicenseType.Community;
            QuestPDF.Settings.UseSystemFonts = false;
            foreach (var file in files)
            {
                using var stream = File.OpenRead(file);
                FontManager.RegisterFontFromStream(stream);
            }

            _registered = true;
        }
    }
}
