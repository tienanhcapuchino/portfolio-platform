using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>A project that can be chosen for the CV of a language.</summary>
public sealed record CvProjectChoice(Guid Id, string Slug, string Title);

/// <summary>The layout of one language for the admin screen, with what the form offers.</summary>
public sealed record CvLayoutState(
    CvLayout Draft,
    int Version,
    CvLayout? Published,
    int PublishedVersion,
    DateTimeOffset? PublishedAt,
    bool CanRestore,
    IReadOnlyList<CvLayout> Presets,
    IReadOnlyList<CvProjectChoice> Projects);

/// <summary>A preview of settings that need not be saved.</summary>
public sealed record CvPreview(byte[] Pdf, int PageCount, string Fingerprint);

/// <summary>The version of what is public that the screen read.</summary>
public sealed record CvPublicationRequest(int PublishedVersion);

/// <summary>A colour set: one of a template (<see cref="Builtin"/>, which cannot be changed) or one the owner keeps.</summary>
public sealed record CvPaletteItem(Guid Id, string Name, CvColors Colors, int Version, bool Builtin, CvTemplate? Template);

public sealed record CvPaletteList(IReadOnlyList<CvPaletteItem> Items);

/// <summary>The name and the colours of a set to add or to change.</summary>
public sealed record CvPaletteInput(string Name, CvColors Colors);
