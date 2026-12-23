using System.Text.Json;
using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.PublicSiteV2;

/// <summary>The rules of the flow simulation script (U15 AC10, ADR-0045, v7): the closed list, the limits and plain text.</summary>
[Trait("Unit", "u15-public-site-v2")]
public sealed class FlowScenarioRulesTests
{
    private static LocalizedText T(string vi, string en) => new(vi, en);

    private static FlowScenario Valid() => new()
    {
        Version = 1,
        Renderer = "systems",
        Scene = "nvr",
        Title = T("Luồng", "Flow"),
        Note = T("Ghi chú", "Note"),
        Steps =
        [
            new FlowStep
            {
                On = ["gw", "rec"],
                Run = [["sub"], ["-sub"]],
                Title = T("Nhận", "Receive"),
                Text = T("Nhận sự kiện.", "Receives the event."),
                Log = [new FlowLogLine { Source = "gateway", Message = "event evt-1", Status = "ok", Ms = 12 }],
                Link = new FlowLink { Href = "/projects/smart-cabinet", Label = T("Xem", "See") },
            },
            new FlowStep { On = ["p", "db"], Run = [["p-db"]], Title = T("Lưu", "Save"), Text = T("Lưu.", "Saves.") },
        ],
        Hold = new FlowHold
        {
            Cls = "db-down",
            Before = 2,
            Count = true,
            Label = T("CSDL sập", "Database down"),
            Title = T("Sập", "Down"),
            Text = T("{n} đang chờ", "{n} waiting"),
            Off = ["db"],
            Bad = ["db", "p", "p-db"],
            On = ["q"],
            Run = [["q-p"], ["-q-p"]],
            Log = [new FlowLogLine { Source = "processor", Message = "save failed", Status = "err", Ms = 30 }],
            More = [new FlowLogLine { Source = "rabbitmq", Message = "evt-{e} waits, {n} queued" }],
            BackTitle = T("Chạy lại", "Back"),
            BackText = T("Đã lưu", "Saved"),
            BackLog = [new FlowLogLine { Source = "processor", Message = "saved: {n}", Status = "ok", Ms = 40 }],
        },
        BeforeAfter = [new FlowBeforeAfter { Label = T("Mất", "Lost"), Before = T("5", "5"), After = T("0", "0") }],
        StaticCaption = T("Hình tĩnh.", "Static picture."),
    };

    private static string[] Fields(FlowScenario? scenario) =>
        FlowScenarioRules.Validate(scenario).Select(issue => $"{issue.Field}:{issue.Code}").ToArray();

    [Fact]
    public void A_scenario_that_follows_the_list_is_valid_and_no_scenario_is_valid()
    {
        Assert.Empty(FlowScenarioRules.Validate(Valid()));
        Assert.Empty(FlowScenarioRules.Validate(null));
    }

    [Fact]
    public void The_list_has_the_five_renderers_of_prototype_v7_and_the_three_scenes_of_systems()
    {
        Assert.Equal(["envelope", "systems", "pc-grid", "cabinet-stepper", "two-tanks"], FlowScenarioRules.Renderers);
        Assert.Equal(["factory", "nvr", "lanes"], FlowScenarioRules.ScenesOf("systems"));
        Assert.Empty(FlowScenarioRules.ScenesOf("envelope"));
        Assert.Contains("erp-wms", FlowScenarioRules.BlocksOf("systems", "factory"));
        Assert.DoesNotContain("erp-wms", FlowScenarioRules.BlocksOf("systems", "nvr"));
    }

    [Fact]
    public void The_old_renderers_are_refused_and_nothing_else_is_judged()
    {
        foreach (var old in new[] { "camera-db", "conveyor", "lanes", "nothing" })
        {
            Assert.Equal(["flowScenario.renderer:invalid"], Fields(Valid() with { Renderer = old, Steps = [] }));
        }
    }

    [Fact]
    public void Another_version_is_refused()
    {
        Assert.Contains("flowScenario.version:invalid", Fields(Valid() with { Version = 2 }));
    }

    [Fact]
    public void The_systems_renderer_needs_a_known_scene_and_the_others_have_none()
    {
        Assert.Equal(["flowScenario.scene:invalid"], Fields(Valid() with { Scene = null }));
        Assert.Equal(["flowScenario.scene:invalid"], Fields(Valid() with { Scene = "moon" }));
        var envelope = new FlowScenario
        {
            Version = 1,
            Renderer = "envelope",
            Steps = [new FlowStep { Position = new FlowPoint { X = 55, Y = 70 }, Title = T("a", "a") }],
        };
        Assert.Empty(FlowScenarioRules.Validate(envelope));
        Assert.Equal(["flowScenario.scene:invalid"], Fields(envelope with { Scene = "nvr" }));
    }

    [Fact]
    public void A_block_or_line_of_another_scene_is_refused_with_the_id_of_the_list_only()
    {
        var step = Valid().Steps[0];
        Assert.Contains("flowScenario.steps[0].on:invalid", Fields(Valid() with { Steps = [step with { On = ["erp"] }] }));
        Assert.Contains("flowScenario.steps[0].run:invalid", Fields(Valid() with { Steps = [step with { Run = [["erp-wms"]] }] }));
        Assert.Contains("flowScenario.steps[0].run:invalid", Fields(Valid() with { Steps = [step with { Run = [[]] }] }));
        // A leading minus runs a line backwards; the line is still one of the scene.
        Assert.Empty(FlowScenarioRules.Validate(Valid() with { Steps = [step with { Run = [["-gw-q"]] }, Valid().Steps[1]] }));
    }

    [Fact]
    public void A_scenario_needs_a_step_and_at_most_ten()
    {
        Assert.Contains("flowScenario.steps:missing_field", Fields(Valid() with { Steps = [], Hold = null }));
        Assert.Contains("flowScenario.steps:too_long", Fields(Valid() with { Steps = Enumerable.Repeat(Valid().Steps[1], 11).ToList(), Hold = null }));
        Assert.DoesNotContain("flowScenario.steps:too_long", Fields(Valid() with { Steps = Enumerable.Repeat(Valid().Steps[1], 10).ToList(), Hold = null }));
    }

    [Fact]
    public void A_step_has_a_title_and_at_most_three_log_lines()
    {
        var step = Valid().Steps[0];
        Assert.Contains("flowScenario.steps[0].title:missing_field", Fields(Valid() with { Steps = [step with { Title = LocalizedText.Empty }] }));
        var four = Enumerable.Repeat(step.Log[0], 4).ToList();
        Assert.Contains("flowScenario.steps[0].log:too_long", Fields(Valid() with { Steps = [step with { Log = four }] }));
    }

    [Theory]
    [InlineData("", "ok", 1, "flowScenario.steps[0].log[0].source:missing_field")]
    [InlineData("gateway", "loud", 1, "flowScenario.steps[0].log[0].status:invalid")]
    [InlineData("gateway", "warn", 1, "flowScenario.steps[0].log[0].status:invalid")]
    [InlineData("gateway", "ok", -1, "flowScenario.steps[0].log[0].ms:invalid")]
    [InlineData("gateway", "ok", 600001, "flowScenario.steps[0].log[0].ms:invalid")]
    [InlineData("gateway", null, 0, null)]
    [InlineData("gateway", "err", 1200, null)]
    public void A_log_line_names_a_source_a_known_status_and_a_sane_time(string source, string? status, int? ms, string? problem)
    {
        var line = new FlowLogLine { Source = source, Message = "m", Status = status, Ms = ms };
        var fields = Fields(Valid() with { Steps = [Valid().Steps[0] with { Log = [line] }, Valid().Steps[1]] });
        if (problem is null)
        {
            Assert.Empty(fields);
        }
        else
        {
            Assert.Contains(problem, fields);
        }
    }

    [Fact]
    public void A_log_message_is_one_line_of_plain_text_within_its_limit()
    {
        FlowScenario With(string message) => Valid() with { Steps = [Valid().Steps[0] with { Log = [new FlowLogLine { Source = "s", Message = message }] }, Valid().Steps[1]] };
        Assert.Contains("flowScenario.steps[0].log[0].message:too_long", Fields(With(new string('x', 121))));
        Assert.Contains("flowScenario.steps[0].log[0].message:invalid", Fields(With("a\nb")));
        Assert.Contains("flowScenario.steps[0].log[0].message:missing_field", Fields(With(" ")));
        Assert.Empty(Fields(With("<b>not markup</b> 200 { inStock: false }")));
    }

    [Fact]
    public void A_link_goes_to_a_project_of_the_site_only()
    {
        FlowScenario With(string href) => Valid() with { Steps = [Valid().Steps[0] with { Link = new FlowLink { Href = href, Label = T("a", "a") } }, Valid().Steps[1]] };
        Assert.Empty(Fields(With("/projects/nvr-camera-alert-platform")));
        foreach (var bad in new[] { "https://evil.example/x", "//evil.example", "/projects/", "/projects/../admin", "javascript:alert(1)", "/blog/x" })
        {
            Assert.Contains("flowScenario.steps[0].link.href:invalid", Fields(With(bad)));
        }
    }

    [Fact]
    public void Positions_belong_to_the_renderers_that_draw_one_token_and_stay_inside_the_picture()
    {
        var tanks = new FlowScenario
        {
            Version = 1,
            Renderer = "two-tanks",
            Steps = [new FlowStep { Position = new FlowPoint { X = 84, Y = 60 }, Title = T("a", "a") }],
        };
        Assert.Empty(FlowScenarioRules.Validate(tanks));
        Assert.Contains("flowScenario.steps[0].position:missing_field", Fields(tanks with { Steps = [new FlowStep { Title = T("a", "a") }] }));
        Assert.Contains("flowScenario.steps[0].position:invalid", Fields(tanks with { Steps = [tanks.Steps[0] with { Position = new FlowPoint { X = -1, Y = 0 } }] }));
        Assert.Contains("flowScenario.steps[0].position:invalid", Fields(Valid() with { Steps = [Valid().Steps[0] with { Position = new FlowPoint { X = 1, Y = 1 } }] }));
    }

    [Fact]
    public void Only_the_cabinet_stepper_has_a_button_per_step()
    {
        var cabinet = new FlowScenario
        {
            Version = 1,
            Renderer = "cabinet-stepper",
            Steps = [new FlowStep { Title = T("a", "a"), Button = T("Chạm thẻ", "Tap the card") }],
        };
        Assert.Empty(FlowScenarioRules.Validate(cabinet));
        Assert.Contains("flowScenario.steps[0].button:invalid", Fields(Valid() with { Steps = [Valid().Steps[0] with { Button = T("a", "a") }] }));
    }

    [Fact]
    public void A_hold_comes_from_a_scene_that_has_one_and_follows_the_closed_list()
    {
        Assert.Empty(Fields(Valid()));
        Assert.Contains("flowScenario.hold:invalid", Fields(Valid() with { Scene = "lanes", Steps = [new FlowStep { Title = T("a", "a") }] }));
        Assert.Contains("flowScenario.hold.cls:invalid", Fields(Valid() with { Hold = Valid().Hold! with { Cls = "boom" } }));
        Assert.Contains("flowScenario.hold.before:invalid", Fields(Valid() with { Hold = Valid().Hold! with { Before = 3 } }));
        Assert.Contains("flowScenario.hold.before:invalid", Fields(Valid() with { Hold = Valid().Hold! with { Before = 0 } }));
        Assert.Contains("flowScenario.hold.bad:invalid", Fields(Valid() with { Hold = Valid().Hold! with { Bad = ["erp"] } }));
        Assert.Contains("flowScenario.hold.label:missing_field", Fields(Valid() with { Hold = Valid().Hold! with { Label = LocalizedText.Empty } }));
        Assert.Contains("flowScenario.hold.more[0].message:too_long", Fields(Valid() with { Hold = Valid().Hold! with { More = [new FlowLogLine { Source = "s", Message = new string('x', 121) }] } }));
    }

    [Fact]
    public void The_counts_and_the_lengths_of_the_other_parts_are_limited()
    {
        var long81 = new string('x', 81);
        Assert.Contains("flowScenario.title:too_long", Fields(Valid() with { Title = T(long81, "t") }));
        Assert.Contains("flowScenario.note:too_long", Fields(Valid() with { Note = T(new string('x', 121), "t") }));
        Assert.Contains("flowScenario.staticCaption:too_long", Fields(Valid() with { StaticCaption = T(new string('x', 301), "t") }));
        Assert.Contains("flowScenario.beforeAfter:too_long", Fields(Valid() with { BeforeAfter = Enumerable.Repeat(Valid().BeforeAfter[0], 7).ToList() }));
        Assert.Contains("flowScenario.steps[0].text:too_long", Fields(Valid() with { Steps = [Valid().Steps[0] with { Text = T(new string('x', 301), "t") }, Valid().Steps[1]] }));
    }

    [Fact]
    public void A_language_that_is_not_public_is_empty_in_every_text_of_the_public_copy()
    {
        var english = Valid().ForLanguages(vietnamese: false, english: true);

        Assert.Null(english.Title.Vi);
        Assert.Equal("Flow", english.Title.En);
        Assert.Null(english.Note.Vi);
        Assert.All(english.Steps, step => Assert.True(step.Title.Vi is null && step.Text.Vi is null));
        Assert.Null(english.Steps[0].Link!.Label.Vi);
        Assert.True(english.Hold!.Label.Vi is null && english.Hold.Text.Vi is null && english.Hold.BackText.Vi is null);
        Assert.All(english.BeforeAfter, row => Assert.True(row.Label.Vi is null && row.Before.Vi is null && row.After.Vi is null));
        Assert.Null(english.StaticCaption.Vi);
        // The codes are the same in every language.
        Assert.Equal(Valid().Steps[0].Log, english.Steps[0].Log);
        Assert.Equal(Valid().Hold!.Log, english.Hold.Log);
        Assert.Equal("systems", english.Renderer);
        Assert.Equal("nvr", english.Scene);
    }

    [Fact]
    public void The_scenario_is_stored_as_json_and_read_back_the_same()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var scenario = Valid();

        var json = JsonSerializer.Serialize(scenario, options);
        var back = JsonSerializer.Deserialize<FlowScenario>(json, options)!;

        Assert.Contains("\"renderer\":\"systems\"", json, StringComparison.Ordinal);
        Assert.Contains("\"scene\":\"nvr\"", json, StringComparison.Ordinal);
        Assert.Contains("\"hold\"", json, StringComparison.Ordinal);
        Assert.Equal(JsonSerializer.Serialize(scenario, options), JsonSerializer.Serialize(back, options));
        Assert.Empty(FlowScenarioRules.Validate(back));
    }

    [Fact]
    public void A_json_with_missing_parts_reads_as_empty_lists_not_as_a_crash()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var scenario = JsonSerializer.Deserialize<FlowScenario>("""{"version":1,"renderer":"systems","scene":"lanes"}""", options)!;

        Assert.Empty(scenario.Steps);
        Assert.Null(scenario.Hold);
        Assert.Equal(["flowScenario.steps:missing_field"], Fields(scenario));
        _ = scenario.ForLanguages(true, true);
    }

    [Fact]
    public void A_null_item_in_any_list_is_an_issue_not_a_crash()
    {
        var scenario = Valid() with { Steps = [null!, Valid().Steps[1]], BeforeAfter = [null!] };

        var fields = Fields(scenario);

        Assert.Contains("flowScenario.steps[0]:invalid", fields);
        Assert.Contains("flowScenario.beforeAfter[0]:invalid", fields);
    }

    [Fact]
    public void A_scenario_with_nulls_where_the_type_says_never_is_read_without_a_crash_in_every_language()
    {
        var broken = Valid() with
        {
            Title = null!,
            Note = null!,
            StaticCaption = null!,
            Steps = [Valid().Steps[0] with { On = null!, Run = [null!, ["gw", null!]], Log = [new FlowLogLine { Source = null!, Message = null! }], Title = null!, Link = new FlowLink { Href = null!, Label = null! } }],
            Hold = Valid().Hold! with { Off = null!, Log = null!, Label = null! },
        };

        foreach (var (vi, en) in new[] { (true, true), (true, false), (false, true), (false, false) })
        {
            var copy = broken.ForLanguages(vi, en);
            Assert.NotNull(copy.Steps[0].Log);
            Assert.NotNull(copy.Hold!.Off);
        }
    }

    [Fact]
    public void A_text_of_the_script_has_no_line_break_or_other_control_character()
    {
        Assert.Contains("flowScenario.steps[0].title:invalid", Fields(Valid() with { Steps = [Valid().Steps[0] with { Title = T("a\nb", "a") }, Valid().Steps[1]] }));
        Assert.Contains("flowScenario.hold.text:invalid", Fields(Valid() with { Hold = Valid().Hold! with { Text = T("a", "a\tb") } }));
    }
}
