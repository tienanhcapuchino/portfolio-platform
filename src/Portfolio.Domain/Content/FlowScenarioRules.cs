using System.Text.Json;
using System.Text.RegularExpressions;

namespace Portfolio.Domain.Content;

/// <summary>
/// The rules of a flow scenario (U15, ADR-0045, v7): the renderer, the scene and the ids of blocks and lines come from the closed list of
/// <c>contracts/flow/renderers.json</c>, the counts and lengths are its limits, and every text is plain text. The web app runs the same
/// list on the way out, so a scenario that gets past the API is also one the site can draw.
/// </summary>
public static partial class FlowScenarioRules
{
    private const string ResourceName = "Portfolio.Flow.renderers.json";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private static readonly Lazy<RendererList> List = new(Load);

    /// <summary>The codes of the renderers, in the order of the shared file.</summary>
    public static IReadOnlyList<string> Renderers => List.Value.Renderers.Keys.ToList();

    /// <summary>The scenes of a renderer; empty when the renderer has one picture only or is not known.</summary>
    public static IReadOnlyList<string> ScenesOf(string renderer) =>
        List.Value.Renderers.TryGetValue(renderer, out var rule) ? rule.Scenes.Keys.ToList() : [];

    /// <summary>The ids of the blocks and lines of a scene; empty when the scene is not known.</summary>
    public static IReadOnlyList<string> BlocksOf(string renderer, string scene) =>
        List.Value.Renderers.TryGetValue(renderer, out var rule) && rule.Scenes.TryGetValue(scene, out var found) ? found.Blocks : [];

    public static FlowLimits Limits => List.Value.Limits;

    // The address of another project of the site.
    [GeneratedRegex("^/projects/[a-z0-9]+(?:-[a-z0-9]+)*$")]
    private static partial Regex ProjectPath();

    /// <summary>Every rule of a scenario. The field names are the paths of the API, for example <c>flowScenario.steps[2].run</c>.</summary>
    public static List<ContentIssue> Validate(FlowScenario? scenario)
    {
        var issues = new List<ContentIssue>();
        if (scenario is null)
        {
            return issues;
        }

        var limits = Limits;
        if (scenario.Version != FlowScenario.CurrentVersion)
        {
            issues.Add(new ContentIssue("flowScenario.version", ContentIssue.Invalid));
        }

        if (!List.Value.Renderers.TryGetValue(scenario.Renderer ?? string.Empty, out var rule))
        {
            issues.Add(new ContentIssue("flowScenario.renderer", ContentIssue.Invalid));
            return issues;
        }

        SceneRule? scene = null;
        if (rule.Scenes.Count == 0)
        {
            if (!string.IsNullOrEmpty(scenario.Scene))
            {
                issues.Add(new ContentIssue("flowScenario.scene", ContentIssue.Invalid));
            }
        }
        else if (string.IsNullOrEmpty(scenario.Scene) || !rule.Scenes.TryGetValue(scenario.Scene, out scene))
        {
            issues.Add(new ContentIssue("flowScenario.scene", ContentIssue.Invalid));
            return issues;
        }

        var blocks = scene is null ? new HashSet<string>() : new HashSet<string>(scene.Blocks, StringComparer.Ordinal);
        Text(issues, "flowScenario.title", scenario.Title, limits.TitleMaxLength);
        Text(issues, "flowScenario.note", scenario.Note, limits.NoteMaxLength);
        Text(issues, "flowScenario.staticCaption", scenario.StaticCaption, limits.StaticCaptionMaxLength);

        var steps = scenario.Steps ?? [];
        if (steps.Count == 0)
        {
            issues.Add(new ContentIssue("flowScenario.steps", ContentIssue.MissingField));
        }

        if (steps.Count > limits.MaxSteps)
        {
            issues.Add(new ContentIssue("flowScenario.steps", ContentIssue.TooLong));
        }

        for (var index = 0; index < steps.Count; index++)
        {
            if (steps[index] is null)
            {
                issues.Add(new ContentIssue($"flowScenario.steps[{index}]", ContentIssue.Invalid));
                continue;
            }

            CheckStep(issues, $"flowScenario.steps[{index}]", steps[index], rule, blocks, limits);
        }

        CheckHold(issues, scenario, scene, blocks, steps.Count, limits);
        CheckBeforeAfter(issues, scenario, limits);
        return issues;
    }

    private static void CheckStep(List<ContentIssue> issues, string field, FlowStep step, RendererRule rule, HashSet<string> blocks, FlowLimits limits)
    {
        if ((step.Title ?? LocalizedText.Empty).IsEmpty)
        {
            issues.Add(new ContentIssue($"{field}.title", ContentIssue.MissingField));
        }

        Text(issues, $"{field}.title", step.Title, limits.StepTitleMaxLength);
        Text(issues, $"{field}.text", step.Text, limits.StepTextMaxLength);
        if (rule.Buttons)
        {
            Text(issues, $"{field}.button", step.Button, limits.ButtonMaxLength);
        }
        else if (!(step.Button ?? LocalizedText.Empty).IsEmpty)
        {
            issues.Add(new ContentIssue($"{field}.button", ContentIssue.Invalid));
        }

        var on = step.On ?? [];
        if (on.Count > limits.MaxOn)
        {
            issues.Add(new ContentIssue($"{field}.on", ContentIssue.TooLong));
        }

        if (on.Any(id => !blocks.Contains(id ?? string.Empty)))
        {
            issues.Add(new ContentIssue($"{field}.on", ContentIssue.Invalid));
        }

        CheckRun(issues, $"{field}.run", step.Run, blocks, limits);

        if (rule.Positions)
        {
            if (step.Position is null || step.Position.X < 0 || step.Position.X > limits.PositionMax || step.Position.Y < 0 || step.Position.Y > limits.PositionMax)
            {
                issues.Add(new ContentIssue($"{field}.position", step.Position is null ? ContentIssue.MissingField : ContentIssue.Invalid));
            }
        }
        else if (step.Position is not null)
        {
            issues.Add(new ContentIssue($"{field}.position", ContentIssue.Invalid));
        }

        CheckLog(issues, $"{field}.log", step.Log, limits);

        if (step.Link is not null)
        {
            if (!ProjectPath().IsMatch(step.Link.Href ?? string.Empty))
            {
                issues.Add(new ContentIssue($"{field}.link.href", ContentIssue.Invalid));
            }

            Text(issues, $"{field}.link.label", step.Link.Label, limits.LinkLabelMaxLength);
        }
    }

    // A group of dots: the ids are lines of the scene, and a leading minus is a line run backwards.
    private static void CheckRun(List<ContentIssue> issues, string field, IReadOnlyList<IReadOnlyList<string>>? run, HashSet<string> blocks, FlowLimits limits)
    {
        var groups = run ?? [];
        if (groups.Count > limits.MaxRunGroups)
        {
            issues.Add(new ContentIssue(field, ContentIssue.TooLong));
        }

        foreach (var group in groups)
        {
            if (group is null || group.Count == 0 || group.Count > limits.MaxRunPerGroup
                || group.Any(id => id is null || !blocks.Contains(id.TrimStart('-'))))
            {
                issues.Add(new ContentIssue(field, group is not null && group.Count > limits.MaxRunPerGroup ? ContentIssue.TooLong : ContentIssue.Invalid));
                return;
            }
        }
    }

    private static void CheckLog(List<ContentIssue> issues, string field, IReadOnlyList<FlowLogLine>? log, FlowLimits limits)
    {
        var lines = log ?? [];
        if (lines.Count > limits.MaxLogLinesPerStep)
        {
            issues.Add(new ContentIssue(field, ContentIssue.TooLong));
        }

        for (var index = 0; index < lines.Count; index++)
        {
            var line = lines[index];
            var path = $"{field}[{index}]";
            if (line is null)
            {
                issues.Add(new ContentIssue(path, ContentIssue.Invalid));
                continue;
            }

            if (string.IsNullOrWhiteSpace(line.Source))
            {
                issues.Add(new ContentIssue($"{path}.source", ContentIssue.MissingField));
            }
            else if (line.Source.Length > limits.LogSourceMaxLength || ContainsControl(line.Source))
            {
                issues.Add(new ContentIssue($"{path}.source", line.Source.Length > limits.LogSourceMaxLength ? ContentIssue.TooLong : ContentIssue.Invalid));
            }

            if (string.IsNullOrWhiteSpace(line.Message))
            {
                issues.Add(new ContentIssue($"{path}.message", ContentIssue.MissingField));
            }
            else if (line.Message.Length > limits.LogMessageMaxLength || ContainsControl(line.Message))
            {
                issues.Add(new ContentIssue($"{path}.message", line.Message.Length > limits.LogMessageMaxLength ? ContentIssue.TooLong : ContentIssue.Invalid));
            }

            if (!string.IsNullOrEmpty(line.Status) && !List.Value.LogStatuses.Contains(line.Status))
            {
                issues.Add(new ContentIssue($"{path}.status", ContentIssue.Invalid));
            }

            if (line.Ms < 0 || line.Ms > limits.LogMaxMs)
            {
                issues.Add(new ContentIssue($"{path}.ms", ContentIssue.Invalid));
            }
        }
    }

    private static void CheckHold(List<ContentIssue> issues, FlowScenario scenario, SceneRule? scene, HashSet<string> blocks, int stepCount, FlowLimits limits)
    {
        var hold = scenario.Hold;
        if (hold is null)
        {
            return;
        }

        if (scene is null || !scene.Hold)
        {
            issues.Add(new ContentIssue("flowScenario.hold", ContentIssue.Invalid));
            return;
        }

        const string field = "flowScenario.hold";
        if (!List.Value.HoldClasses.Contains(hold.Cls ?? string.Empty))
        {
            issues.Add(new ContentIssue($"{field}.cls", ContentIssue.Invalid));
        }

        if (hold.Before < 1 || hold.Before > stepCount)
        {
            issues.Add(new ContentIssue($"{field}.before", ContentIssue.Invalid));
        }

        if ((hold.Label ?? LocalizedText.Empty).IsEmpty)
        {
            issues.Add(new ContentIssue($"{field}.label", ContentIssue.MissingField));
        }

        Text(issues, $"{field}.label", hold.Label, limits.HoldLabelMaxLength);
        Text(issues, $"{field}.title", hold.Title, limits.StepTitleMaxLength);
        Text(issues, $"{field}.text", hold.Text, limits.HoldTextMaxLength);
        Text(issues, $"{field}.backTitle", hold.BackTitle, limits.StepTitleMaxLength);
        Text(issues, $"{field}.backText", hold.BackText, limits.HoldTextMaxLength);
        foreach (var (name, ids) in new[] { ("off", hold.Off), ("bad", hold.Bad), ("on", hold.On) })
        {
            if ((ids ?? []).Any(id => id is null || !blocks.Contains(id.TrimStart('-'))))
            {
                issues.Add(new ContentIssue($"{field}.{name}", ContentIssue.Invalid));
            }
        }

        CheckRun(issues, $"{field}.run", hold.Run, blocks, limits);
        CheckLog(issues, $"{field}.log", hold.Log, limits);
        CheckLog(issues, $"{field}.more", hold.More, limits);
        CheckLog(issues, $"{field}.backLog", hold.BackLog, limits);
    }

    private static void CheckBeforeAfter(List<ContentIssue> issues, FlowScenario scenario, FlowLimits limits)
    {
        var rows = scenario.BeforeAfter ?? [];
        if (rows.Count > limits.MaxBeforeAfter)
        {
            issues.Add(new ContentIssue("flowScenario.beforeAfter", ContentIssue.TooLong));
        }

        for (var index = 0; index < rows.Count; index++)
        {
            var field = $"flowScenario.beforeAfter[{index}]";
            if (rows[index] is null)
            {
                issues.Add(new ContentIssue(field, ContentIssue.Invalid));
                continue;
            }

            Text(issues, $"{field}.label", rows[index].Label, limits.BeforeAfterLabelMaxLength);
            Text(issues, $"{field}.before", rows[index].Before, limits.BeforeAfterValueMaxLength);
            Text(issues, $"{field}.after", rows[index].After, limits.BeforeAfterValueMaxLength);
        }
    }

    // A text of the script: within its limit and without control characters (a line break too), as the one line it is drawn as.
    private static void Text(List<ContentIssue> issues, string field, LocalizedText? text, int max)
    {
        ContentChecks.Length(issues, field, text, max);
        if (text is not null && ((text.Vi?.Any(char.IsControl) ?? false) || (text.En?.Any(char.IsControl) ?? false)))
        {
            issues.Add(new ContentIssue(field, ContentIssue.Invalid));
        }
    }

    // A line break or any other control character has no place in a one line text.
    private static bool ContainsControl(string value) => value.Any(char.IsControl);

    private static RendererList Load()
    {
        using var stream = typeof(FlowScenarioRules).Assembly.GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException("The flow renderer list is not embedded in the assembly.");
        return JsonSerializer.Deserialize<RendererList>(stream, JsonOptions)
            ?? throw new InvalidOperationException("The flow renderer list is empty.");
    }

    private sealed record RendererList(
        FlowLimits Limits,
        IReadOnlyList<string> LogStatuses,
        IReadOnlyList<string> HoldClasses,
        Dictionary<string, RendererRule> Renderers);

    private sealed record RendererRule(bool Positions, bool Buttons, Dictionary<string, SceneRule> Scenes);

    private sealed record SceneRule(bool Hold, IReadOnlyList<string> Blocks);
}

/// <summary>The counts and lengths of a scenario, from <c>contracts/flow/renderers.json</c>.</summary>
public sealed record FlowLimits(
    int MaxSteps,
    int MaxLogLinesPerStep,
    int MaxRunGroups,
    int MaxRunPerGroup,
    int MaxOn,
    int MaxBeforeAfter,
    int PositionMax,
    int TitleMaxLength,
    int NoteMaxLength,
    int StepTitleMaxLength,
    int StepTextMaxLength,
    int ButtonMaxLength,
    int LogMessageMaxLength,
    int LogSourceMaxLength,
    int HoldLabelMaxLength,
    int HoldTextMaxLength,
    int LinkLabelMaxLength,
    int BeforeAfterLabelMaxLength,
    int BeforeAfterValueMaxLength,
    int StaticCaptionMaxLength,
    int LogMaxMs);
