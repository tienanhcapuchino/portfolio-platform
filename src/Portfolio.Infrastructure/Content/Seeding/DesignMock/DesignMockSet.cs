using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Portfolio.Domain.Content;

namespace Portfolio.Infrastructure.Content.Seeding.DesignMock;

/// <summary>An image of the mock: the media id is the file name of the prototype, so a second run finds the same asset.</summary>
public sealed record DesignMockImage(Guid Id, string FileName, string AltVi, string AltEn, string Owner);

/// <summary>The records of the design mock (U15, v7) read from <c>mock/seed-v7.json</c>, as domain objects, and the settings that go with them.</summary>
public sealed record DesignMockSet(
    ProfileDraft Profile,
    string PublicThemeId,
    LocalizedText ClosingTitle,
    LocalizedText ClosingText,
    IReadOnlyList<Experience> Experiences,
    IReadOnlyList<Skill> Skills,
    IReadOnlyList<Project> Projects,
    IReadOnlyList<DesignMockImage> Images,
    IReadOnlyDictionary<string, Guid> ProjectCovers);

/// <summary>
/// Reads the mock of the redesign. It changes no text: the numbers and the no-break spaces of the file stay as they are (the site formats
/// the numbers by language). The seed is development data and never reaches a real database (<c>seed-design-mock</c> refuses to run
/// elsewhere).
/// </summary>
public static class DesignMockReader
{
    private static readonly string[] HeadingsEn = ["Problem", "Key decisions", "What I did", "Results"];
    private static readonly string[] HeadingsVi = ["Bài toán", "Quyết định chính", "Phần tôi làm", "Kết quả"];

    public static DesignMockSet Read(string json, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(json);
        using var document = JsonDocument.Parse(json);
        var root = document.RootElement;
        var images = new List<DesignMockImage>();

        var profileElement = root.GetProperty("profile");
        var fullName = profileElement.GetProperty("fullName").GetString()!;
        var avatar = Str(profileElement, "avatarMedia");
        if (avatar is not null)
        {
            images.Add(new DesignMockImage(IdOfFile(avatar), avatar, fullName, fullName, "profile"));
        }

        var profile = new ProfileDraft(new LocalizedText(fullName, fullName))
        {
            Headline = Text(profileElement, "headline"),
            Summary = Text(profileElement, "summaryHtml"),
            Statement = Text(profileElement, "statement"),
            AvatarMediaId = avatar is null ? null : IdOfFile(avatar),
            Links = Links(profileElement.GetProperty("links")),
            Hobbies = profileElement.GetProperty("hobbies").EnumerateArray()
                .Select((hobby, index) => new ProfileHobby(hobby.GetProperty("icon").GetString()!, Text(hobby, "text")!, index))
                .ToList(),
            Showcase = new ProfileShowcase
            {
                HeroRoleLine = Text(profileElement, "heroRoleLine")!,
                AvailabilityLine = Text(profileElement, "availabilityLine")!,
                CvNameLines = profileElement.GetProperty("cvNameLines").EnumerateArray().Select(line => line.GetString()!).ToList(),
                RouteMap = root.GetProperty("routeMap").EnumerateArray().Select(Bar).ToList(),
            },
        };

        var settings = root.GetProperty("siteSettings");
        var experiences = Experiences(root);
        var skills = root.GetProperty("skills").EnumerateArray()
            .SelectMany((group, groupIndex) => group.GetProperty("items").EnumerateArray()
                .Select((item, index) => (item.GetString()!, group.GetProperty("group").GetString()!, groupIndex * 100 + index)))
            .Select(tuple => Skill.Create(FixedId("skill:" + tuple.Item2 + ":" + tuple.Item1), new SkillDraft(new LocalizedText(tuple.Item1, tuple.Item1), new LocalizedText(tuple.Item2, tuple.Item2), tuple.Item3)))
            .ToList();

        var covers = new Dictionary<string, Guid>(StringComparer.Ordinal);
        var projects = root.GetProperty("projects").EnumerateArray()
            .Select(element => Project(element, now, images, covers))
            .ToList();

        return new DesignMockSet(
            profile,
            settings.GetProperty("publicThemeId").GetString()!,
            Text(settings, "endTitle")!,
            Text(settings, "endText")!,
            experiences,
            skills,
            projects,
            images,
            covers);
    }

    /// <summary>The prototype script (arrays of [en, vi], log tuples, <c>#/projects/x</c> links) as the scenario of the API.</summary>
    public static FlowScenario Flow(JsonElement flow)
    {
        FlowScenario scenario = new()
        {
            Version = FlowScenario.CurrentVersion,
            Renderer = flow.GetProperty("renderer").GetString()!,
            Scene = Str(flow, "scene"),
            Title = Pair(flow, "t"),
            Note = Pair(flow, "note"),
            Steps = flow.GetProperty("steps").EnumerateArray().Select(Step).ToList(),
        };
        if (flow.TryGetProperty("hold", out var hold))
        {
            scenario = scenario with
            {
                Hold = new FlowHold
                {
                    Cls = hold.GetProperty("cls").GetString()!,
                    Before = hold.GetProperty("before").GetInt32(),
                    Count = hold.TryGetProperty("count", out var count) && count.GetBoolean(),
                    Label = Pair(hold, "label"),
                    Title = LangPair(hold, "en", "vi", 0),
                    Text = LangPair(hold, "en", "vi", 1),
                    Off = Strings(hold, "off"),
                    Bad = Strings(hold, "bad"),
                    On = Strings(hold, "on"),
                    Run = Groups(hold, "run"),
                    Log = Log(hold, "log"),
                    More = Log(hold, "more"),
                    BackTitle = LangPair(hold, "backEn", "backVi", 0),
                    BackText = LangPair(hold, "backEn", "backVi", 1),
                    BackLog = Log(hold, "backLog"),
                },
            };
        }

        return scenario;
    }

    private static FlowStep Step(JsonElement step) => new()
    {
        On = Strings(step, "on"),
        Run = Groups(step, "run"),
        Position = step.TryGetProperty("p", out var point) ? new FlowPoint { X = point[0].GetInt32(), Y = point[1].GetInt32() } : null,
        Title = LangPair(step, "en", "vi", 0),
        Text = LangPair(step, "en", "vi", 1),
        Button = step.TryGetProperty("btn", out var button) ? new LocalizedText(button[1].GetString(), button[0].GetString()) : LocalizedText.Empty,
        Log = Log(step, "log"),
        Link = step.TryGetProperty("link", out var link)
            ? new FlowLink { Href = link[0].GetString()!.Replace("#/", "/", StringComparison.Ordinal), Label = new LocalizedText(link[2].GetString(), link[1].GetString()) }
            : null,
    };

    // The prototype keeps the English pair under "en" and the Vietnamese pair under "vi"; item 0 is the title, item 1 the text.
    private static LocalizedText LangPair(JsonElement element, string en, string vi, int item) =>
        new(element.TryGetProperty(vi, out var v) ? v[item].GetString() : null, element.TryGetProperty(en, out var e) ? e[item].GetString() : null);

    // A text of two items: [en, vi].
    private static LocalizedText Pair(JsonElement element, string name) =>
        element.TryGetProperty(name, out var pair) ? new LocalizedText(pair[1].GetString(), pair[0].GetString()) : LocalizedText.Empty;

    private static List<string> Strings(JsonElement element, string name) =>
        element.TryGetProperty(name, out var list) ? list.EnumerateArray().Select(item => item.GetString()!).ToList() : [];

    private static List<IReadOnlyList<string>> Groups(JsonElement element, string name) =>
        element.TryGetProperty(name, out var list)
            ? list.EnumerateArray().Select(group => (IReadOnlyList<string>)group.EnumerateArray().Select(item => item.GetString()!).ToList()).ToList()
            : [];

    private static List<FlowLogLine> Log(JsonElement element, string name) =>
        element.TryGetProperty(name, out var list)
            ? list.EnumerateArray().Select(line => new FlowLogLine
            {
                Source = line[0].GetString()!,
                Message = line[1].GetString()!,
                Status = string.IsNullOrEmpty(line[2].GetString()) ? null : line[2].GetString(),
                Ms = line[3].GetInt32(),
            }).ToList()
            : [];

    // The order of the projects of the prototype (its list `P`): the pager of a case study and the list of the API follow it.
    private static readonly string[] PrototypeOrder =
    [
        "factory-order-integration-server",
        "nvr-camera-alert-platform",
        "pc-quality-check-platform",
        "portfolio-platform",
        "smart-cabinet",
        "nhg-learning-management-cluster",
        "curricula-corporate-learning",
    ];

    private static Project Project(JsonElement element, DateTimeOffset now, List<DesignMockImage> images, Dictionary<string, Guid> covers)
    {
        var slug = element.GetProperty("slug").GetString()!;
        var title = Text(element, "title")!;
        var since = ParseMonth(element.GetProperty("since").GetString()!);
        var metrics = element.GetProperty("metrics").EnumerateArray()
            .Select((metric, order) => new ProjectMetric(Text(metric, "label")!, metric.GetProperty("value").GetString()!, order))
            .ToList();
        var end = metrics
            .Where(metric => metric.Label.En == "Duration")
            .Select(metric => EndOfDuration(metric.Value))
            .FirstOrDefault();

        var cover = Str(element, "coverMedia");
        if (cover is not null)
        {
            var id = IdOfFile(cover);
            images.Add(new DesignMockImage(id, cover, title.Vi ?? string.Empty, title.En ?? string.Empty, "project:" + slug));
            covers[slug] = id;
        }

        var figure = Str(element, "caseFigure");
        return Domain.Content.Project.Create(new ProjectDraft(slug, PublicationState.Published(now.AddDays(-Array.IndexOf(PrototypeOrder, slug) - 1)))
        {
            Title = title,
            Summary = Text(element, "summary"),
            Body = Body(element),
            Metrics = metrics,
            Tags = element.GetProperty("tags").EnumerateArray().Select((tag, order) => new Tag(tag.GetString()!, order)).ToList(),
            Featured = element.GetProperty("featured").GetBoolean(),
            // The prototype links the source of this site under the case study.
            RepositoryUrl = slug == "portfolio-platform" ? "https://github.com/tienanhcapuchino/portfolio-platform" : null,
            CoverMediaId = cover is null ? null : IdOfFile(cover),
            CaseTitle = Text(element, "caseTitle"),
            CaseLead = Text(element, "caseLead"),
            Place = Text(element, "place"),
            StartMonth = since,
            EndMonth = end,
            FlowScenario = element.TryGetProperty("flowScenario", out var flow) && flow.ValueKind == JsonValueKind.Object ? Flow(flow) : null,
            Showcase = new ProjectShowcase
            {
                // The prototype writes one short name, the same in both languages.
                ShortName = new LocalizedText(Str(element, "shortName") ?? title.En, Str(element, "shortName") ?? title.En),
                Status = element.GetProperty("status").GetString()!,
                Picture = Str(element, "kind"),
                FeaturedOrder = element.TryGetProperty("featuredOrder", out var featured) && featured.ValueKind == JsonValueKind.Number ? featured.GetInt32() : null,
                HomeCaseOrder = element.TryGetProperty("homeCaseOrder", out var home) && home.ValueKind == JsonValueKind.Number ? home.GetInt32() : null,
                OneLiner = Text(element, "oneLiner") ?? LocalizedText.Empty,
                CaseFigure = figure,
                Proof = element.TryGetProperty("proofBand", out var proof) && proof.ValueKind == JsonValueKind.Object
                    ? new ProofBand { Order = proof.GetProperty("order").GetInt32(), Value = proof.GetProperty("value").GetString()!, Label = Text(proof, "label")!, Name = Text(proof, "name")! }
                    : null,
                Board = element.TryGetProperty("departureBoard", out var board) && board.ValueKind == JsonValueKind.Object
                    ? new DepartureBoard { Title = board.GetProperty("title").GetString()!, Where = board.GetProperty("where").GetString()! }
                    : null,
            },
        });
    }

    // "How I work" of this site: two decisions with a before and a now. The site reads "~~before~~ **now**" as the figures of a part.
    private static string HowIWork(string language) => language == "en"
        ? "## How I work\n\n"
          + "### With AI, and with the final say\n\n~~33 stages~~ **1 work file**\n\n"
          + "I build this site with Claude Code. It plans and writes code and tests. I choose the architecture, approve each plan, run the verification and review every change.\n\n"
          + "The first process had 33 stages. I measured it: one small feature took 68 record files and three days. Now each feature gets one work file.\n\n"
          + "### A decision I changed\n\n~~Up to 24 hours~~ **60 minutes**\n\n"
          + "My first login design locked the account for longer and longer, up to 24 hours. It was strong against guessing. It also meant that someone else could lock me out for a day.\n\n"
          + "The lock is now a fixed 60 minutes after 5 failed tries, and both versions are in the decision log."
        : "## Cách tôi làm việc\n\n"
          + "### Làm cùng AI, quyết định cuối là của tôi\n\n~~33 bước~~ **1 file công việc**\n\n"
          + "Tôi xây trang này cùng Claude Code. Nó lập kế hoạch, viết code và test. Tôi chọn kiến trúc, duyệt từng kế hoạch, chạy kiểm tra và xem lại mọi thay đổi.\n\n"
          + "Quy trình đầu tiên có 33 bước. Tôi đo thử: một tính năng nhỏ ra 68 file ghi chép và mất ba ngày. Giờ mỗi tính năng chỉ một file công việc.\n\n"
          + "### Một quyết định tôi đã đổi\n\n~~Tới 24 giờ~~ **60 phút**\n\n"
          + "Thiết kế đăng nhập đầu tiên khóa tài khoản lâu dần, tới 24 giờ. Đoán mật khẩu thì khó thật, nhưng người khác cũng khóa được tôi cả ngày.\n\n"
          + "Giờ khóa cố định 60 phút sau 5 lần sai, và cả hai phiên bản đều nằm trong nhật ký quyết định.";

    // The case study as the Markdown the site reads: one "##" heading per part, a "###" per decision, a list for the rest.
    private static LocalizedText Body(JsonElement element)
    {
        string Build(string language, string[] headings)
        {
            var parts = new List<string>();
            if (Str(element, "problem", language) is { } problem)
            {
                parts.Add($"## {headings[0]}\n\n{problem}");
            }

            if (Str(element, "slug") == "portfolio-platform")
            {
                parts.Add(HowIWork(language));
            }

            if (element.GetProperty("decisions").EnumerateArray().ToList() is { Count: > 0 } decisions)
            {
                parts.Add($"## {headings[1]}\n\n" + string.Join("\n\n", decisions.Select(d => $"### {d.GetProperty("title").GetProperty(language).GetString()}\n\n{d.GetProperty("text").GetProperty(language).GetString()}")));
            }

            if (element.GetProperty("whatIDid").EnumerateArray().ToList() is { Count: > 0 } did)
            {
                parts.Add($"## {headings[2]}\n\n" + string.Join("\n", did.Select(item => "- " + item.GetProperty(language).GetString())));
            }

            if (element.GetProperty("results").EnumerateArray().ToList() is { Count: > 0 } results)
            {
                parts.Add($"## {headings[3]}\n\n" + string.Join("\n", results.Select(item => "- " + item.GetProperty(language).GetString())));
            }

            if (parts.Count == 0 && Str(element, "summary", language) is { } summary)
            {
                // A project with no sections of its own (the prototype shows only its simulation) still needs a body to be public.
                parts.Add(summary);
            }

            return string.Join("\n\n", parts);
        }

        var en = Build("en", HeadingsEn);
        var vi = Build("vi", HeadingsVi);
        return new LocalizedText(vi.Length == 0 ? null : vi, en.Length == 0 ? null : en);
    }

    private static List<Experience> Experiences(JsonElement root)
    {
        var list = new List<Experience>();
        var order = 0;
        foreach (var item in root.GetProperty("experience").EnumerateArray())
        {
            var role = Text(item, "role")!;
            var org = Text(item, "org")!;
            var when = item.GetProperty("when").GetString()!;
            var dated = when.Length >= 7 && char.IsDigit(when[0]);
            var start = dated ? ParseMonth(when[..7]) : new DateOnly(2024, 6, 1);
            var tail = dated ? when[(when.IndexOf('–', StringComparison.Ordinal) + 1)..].Trim() : string.Empty;
            list.Add(Experience.Create(
                FixedId("experience:" + org.En + ":" + role.En),
                new ExperienceDraft(ExperienceKind.Work, org, role, start, order++)
                {
                    EndMonth = dated && tail.Length >= 7 && char.IsDigit(tail[0]) ? ParseMonth(tail) : null,
                    Description = Text(item, "description"),
                    HideDates = !dated,
                    Achievements = item.GetProperty("bullets").EnumerateArray().Select(bullet => new LocalizedText(bullet.GetProperty("vi").GetString(), bullet.GetProperty("en").GetString())).ToList(),
                }));
        }

        var education = root.GetProperty("education");
        var school = education.GetProperty("school").GetString()!;
        var years = education.GetProperty("when").GetString()!;
        list.Add(Experience.Create(
            FixedId("education:" + school),
            new ExperienceDraft(ExperienceKind.Education, new LocalizedText(school, school), Text(education, "degree")!, ParseMonth(years[..7]), order)
            {
                EndMonth = ParseMonth(years[^7..]),
            }));
        return list;
    }

    private static List<ProfileLink> Links(JsonElement links) =>
    [
        new(ProfileLinkKind.Email, "Email", "mailto:" + links.GetProperty("email").GetString(), 0),
        new(ProfileLinkKind.Github, "GitHub", links.GetProperty("github").GetString()!, 1),
        new(ProfileLinkKind.Linkedin, "LinkedIn", links.GetProperty("linkedin").GetString()!, 2),
    ];

    private static RouteBar Bar(JsonElement bar)
    {
        var from = bar.GetProperty("a");
        var to = bar.GetProperty("b");
        var label = Text(bar, "label") ?? new LocalizedText(bar.GetProperty("vi").GetString(), bar.GetProperty("en").GetString());
        return new RouteBar
        {
            Lane = bar.GetProperty("lane").GetInt32(),
            FromYear = from[0].GetInt32(),
            FromMonth = from[1].GetInt32(),
            ToYear = to[0].GetInt32(),
            ToMonth = to[1].GetInt32(),
            Label = label,
            Kind = bar.GetProperty("kind").GetString()!,
            Now = Flag(bar, "now"),
            Short = Flag(bar, "sh"),
            End = Flag(bar, "end"),
        };
    }

    private static bool Flag(JsonElement element, string name) => element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.True;

    private static string? Str(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

    private static string? Str(JsonElement element, string name, string language) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Object ? value.GetProperty(language).GetString() : null;

    private static LocalizedText? Text(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Object
            ? new LocalizedText(value.TryGetProperty("vi", out var vi) ? vi.GetString() : null, value.TryGetProperty("en", out var en) ? en.GetString() : null)
            : null;

    // "08/2022" or "2022-08".
    private static DateOnly ParseMonth(string text)
    {
        var parts = text.Contains('/', StringComparison.Ordinal) ? text.Split('/') : text.Split('-').Reverse().ToArray();
        return new DateOnly(int.Parse(parts[1], CultureInfo.InvariantCulture), int.Parse(parts[0], CultureInfo.InvariantCulture), 1);
    }

    // "05/2026 – 12/2026" ends in December 2026; "07/2026 – Present" goes on.
    private static DateOnly? EndOfDuration(string value)
    {
        var tail = value[(value.IndexOf('–', StringComparison.Ordinal) + 1)..].Trim();
        return tail.Length >= 7 && char.IsDigit(tail[0]) ? ParseMonth(tail[^7..]) : null;
    }

    /// <summary>The media id of an image of the prototype: the GUID in its file name.</summary>
    private static Guid IdOfFile(string fileName) => Guid.Parse(Path.GetFileNameWithoutExtension(fileName));

    private static Guid FixedId(string key) => new(MD5.HashData(Encoding.UTF8.GetBytes("design-mock:" + key)));
}
