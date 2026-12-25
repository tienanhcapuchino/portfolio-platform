namespace Portfolio.Domain.Content;

/// <summary>
/// The script of the flow simulation of a project (U15, ADR-0045, v7): which picture to draw, the steps (which blocks light up, which
/// lines a dot runs along, the text and the log lines of each step), an optional switch that makes the flow stop, and the before/after
/// figures. Only data: the drawing is fixed in the web app and the script names its blocks by the ids of the closed list in
/// <c>contracts/flow/renderers.json</c>. Every text is plain text, never Markdown or HTML. The shape is the JSON of the API (camel case),
/// so the types have only plain properties.
/// </summary>
public sealed record FlowScenario
{
    public const int CurrentVersion = 1;

    public int Version { get; init; }

    /// <summary>One code of the closed list in <c>contracts/flow/renderers.json</c>.</summary>
    public string Renderer { get; init; } = string.Empty;

    /// <summary>The picture of the <c>systems</c> renderer (<c>factory</c>, <c>nvr</c> or <c>lanes</c>); empty for the others.</summary>
    public string? Scene { get; init; }

    public LocalizedText Title { get; init; } = LocalizedText.Empty;

    /// <summary>A line under the picture, for example "Every line between two systems is a REST API call."</summary>
    public LocalizedText Note { get; init; } = LocalizedText.Empty;

    public IReadOnlyList<FlowStep> Steps { get; init; } = [];

    /// <summary>The switch that makes the flow stop at a step; null when the project has none.</summary>
    public FlowHold? Hold { get; init; }

    public IReadOnlyList<FlowBeforeAfter> BeforeAfter { get; init; } = [];

    /// <summary>What a visitor reads when the simulation cannot be drawn; the site shows it with the still picture.</summary>
    public LocalizedText StaticCaption { get; init; } = LocalizedText.Empty;

    /// <summary>
    /// The scenario as a visitor of one language may see it: a language that is not public is empty in every text, so a draft language
    /// never leaves through the public API (the same rule as every other bilingual field).
    /// </summary>
    public FlowScenario ForLanguages(bool vietnamese, bool english)
    {
        LocalizedText Pick(LocalizedText text) => new(vietnamese ? text.Vi : null, english ? text.En : null);
        var clean = Normalized();
        return clean with
        {
            Title = Pick(clean.Title),
            Note = Pick(clean.Note),
            Steps = clean.Steps
                .Select(step => step with
                {
                    Title = Pick(step.Title),
                    Text = Pick(step.Text),
                    Button = Pick(step.Button),
                    Link = step.Link is null ? null : step.Link with { Label = Pick(step.Link.Label) },
                })
                .ToList(),
            Hold = clean.Hold is null
                ? null
                : clean.Hold with
                {
                    Label = Pick(clean.Hold.Label),
                    Title = Pick(clean.Hold.Title),
                    Text = Pick(clean.Hold.Text),
                    BackTitle = Pick(clean.Hold.BackTitle),
                    BackText = Pick(clean.Hold.BackText),
                },
            BeforeAfter = clean.BeforeAfter
                .Select(item => item with { Label = Pick(item.Label), Before = Pick(item.Before), After = Pick(item.After) })
                .ToList(),
            StaticCaption = Pick(clean.StaticCaption),
        };
    }

    /// <summary>
    /// The same script with no null anywhere: JSON can put null in a property the type says is never null, and a script from the
    /// database or the API must not crash the code that reads it. A null item of a list is dropped (the rules refuse it before a save).
    /// </summary>
    public FlowScenario Normalized()
    {
        static LocalizedText L(LocalizedText? text) => text ?? LocalizedText.Empty;
        static List<T> Items<T>(IEnumerable<T>? items) => (items ?? []).Where(item => item is not null).ToList();
        static List<IReadOnlyList<string>> Groups(IEnumerable<IReadOnlyList<string>?>? groups) =>
            Items(groups).Select(group => (IReadOnlyList<string>)Items(group).Where(id => id is not null).ToList()).ToList();
        static List<FlowLogLine> Lines(IEnumerable<FlowLogLine>? lines) =>
            Items(lines).Select(line => line with { Source = line.Source ?? string.Empty, Message = line.Message ?? string.Empty }).ToList();

        return this with
        {
            Renderer = Renderer ?? string.Empty,
            Title = L(Title),
            Note = L(Note),
            Steps = Items(Steps)
                .Select(step => step with
                {
                    On = Items(step.On).Where(id => id is not null).ToList(),
                    Run = Groups(step.Run),
                    Title = L(step.Title),
                    Text = L(step.Text),
                    Button = L(step.Button),
                    Log = Lines(step.Log),
                    Link = step.Link is null ? null : step.Link with { Href = step.Link.Href ?? string.Empty, Label = L(step.Link.Label) },
                })
                .ToList(),
            Hold = Hold is null
                ? null
                : Hold with
                {
                    Cls = Hold.Cls ?? string.Empty,
                    Label = L(Hold.Label),
                    Title = L(Hold.Title),
                    Text = L(Hold.Text),
                    Off = Items(Hold.Off),
                    Bad = Items(Hold.Bad),
                    On = Items(Hold.On),
                    Run = Groups(Hold.Run),
                    Log = Lines(Hold.Log),
                    More = Lines(Hold.More),
                    BackTitle = L(Hold.BackTitle),
                    BackText = L(Hold.BackText),
                    BackLog = Lines(Hold.BackLog),
                },
            BeforeAfter = Items(BeforeAfter).Select(item => item with { Label = L(item.Label), Before = L(item.Before), After = L(item.After) }).ToList(),
            StaticCaption = L(StaticCaption),
        };
    }
}

/// <summary>A point of the picture, in its own units (the picture is 640 wide and 250 high).</summary>
public sealed record FlowPoint
{
    public int X { get; init; }

    public int Y { get; init; }
}

public sealed record FlowStep
{
    /// <summary>The blocks that light up in this step (ids of the scene); empty for a renderer without a scene.</summary>
    public IReadOnlyList<string> On { get; init; } = [];

    /// <summary>
    /// The dots that run in this step: groups run one after the other, the lines of a group at the same time, and a leading minus
    /// runs a line backwards. Each is an id of a line of the scene.
    /// </summary>
    public IReadOnlyList<IReadOnlyList<string>> Run { get; init; } = [];

    /// <summary>Where the token stands, for the renderers that draw one token (<c>envelope</c>, <c>pc-grid</c>, <c>two-tanks</c>).</summary>
    public FlowPoint? Position { get; init; }

    public LocalizedText Title { get; init; } = LocalizedText.Empty;

    public LocalizedText Text { get; init; } = LocalizedText.Empty;

    /// <summary>The label of the button that goes on from this step, for the renderer that has its own stepper (<c>cabinet-stepper</c>).</summary>
    public LocalizedText Button { get; init; } = LocalizedText.Empty;

    public IReadOnlyList<FlowLogLine> Log { get; init; } = [];

    /// <summary>A link to another project of the site, shown under the text of the step.</summary>
    public FlowLink? Link { get; init; }
}

public sealed record FlowLink
{
    /// <summary>An address inside the site: <c>/projects/{slug}</c>.</summary>
    public string Href { get; init; } = string.Empty;

    public LocalizedText Label { get; init; } = LocalizedText.Empty;
}

/// <summary>A line of the log panel. The codes in it are examples, not real data.</summary>
public sealed record FlowLogLine
{
    public string Source { get; init; } = string.Empty;

    public string Message { get; init; } = string.Empty;

    /// <summary>One of <c>ok</c>, <c>err</c>, or empty for a neutral line.</summary>
    public string? Status { get; init; }

    /// <summary>The milliseconds added to the clock of the log before this line.</summary>
    public int? Ms { get; init; }
}

/// <summary>
/// The switch that makes the flow stop: from the step <see cref="Before"/> on, a failed part holds the event, and going on only
/// raises the number of waiting events until the switch is turned off. The ids are those of the scene.
/// </summary>
public sealed record FlowHold
{
    /// <summary>The kind of failure, from the closed list (<c>no-stock</c>, <c>db-down</c>): it decides how the stopped picture is drawn.</summary>
    public string Cls { get; init; } = string.Empty;

    /// <summary>The step at which the flow stops, counted from 1.</summary>
    public int Before { get; init; }

    /// <summary>The picture counts the events that wait.</summary>
    public bool Count { get; init; }

    /// <summary>The label of the switch.</summary>
    public LocalizedText Label { get; init; } = LocalizedText.Empty;

    /// <summary>The title and the text of the stopped step; <c>{n}</c> is the number of waiting events.</summary>
    public LocalizedText Title { get; init; } = LocalizedText.Empty;

    public LocalizedText Text { get; init; } = LocalizedText.Empty;

    /// <summary>The blocks that are broken from the moment the switch is on.</summary>
    public IReadOnlyList<string> Off { get; init; } = [];

    /// <summary>The blocks and lines drawn red when the flow has stopped.</summary>
    public IReadOnlyList<string> Bad { get; init; } = [];

    /// <summary>The blocks that stay lit when the flow has stopped.</summary>
    public IReadOnlyList<string> On { get; init; } = [];

    public IReadOnlyList<IReadOnlyList<string>> Run { get; init; } = [];

    /// <summary>The log lines of the stopped step, those of a further press while it is stopped (<c>{e}</c> is an event code, <c>{n}</c> the count).</summary>
    public IReadOnlyList<FlowLogLine> Log { get; init; } = [];

    public IReadOnlyList<FlowLogLine> More { get; init; } = [];

    /// <summary>The title and the text shown when the switch is turned off again, and its log lines.</summary>
    public LocalizedText BackTitle { get; init; } = LocalizedText.Empty;

    public LocalizedText BackText { get; init; } = LocalizedText.Empty;

    public IReadOnlyList<FlowLogLine> BackLog { get; init; } = [];
}

public sealed record FlowBeforeAfter
{
    public LocalizedText Label { get; init; } = LocalizedText.Empty;

    public LocalizedText Before { get; init; } = LocalizedText.Empty;

    public LocalizedText After { get; init; } = LocalizedText.Empty;
}
