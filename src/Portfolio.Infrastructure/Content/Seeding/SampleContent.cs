using System.Globalization;
using System.Text;
using Portfolio.Domain.Contact;
using Portfolio.Domain.Content;

namespace Portfolio.Infrastructure.Content.Seeding;

/// <summary>
/// The sample data of BR6.3 and the large set used to measure reads. Every text says it is a
/// sample. Keys are fixed (slugs starting with <c>sample-</c> apart from <c>privacy</c>, and fixed
/// identifiers) so a second run finds them and creates nothing.
/// </summary>
public static class SampleContent
{
    private const ushort ExperienceKey = 0x0e01;
    private const ushort SkillKey = 0x0e02;
    private const ushort ScaleExperienceKey = 0x0e11;
    private const ushort ScaleSkillKey = 0x0e12;

    public const int ScaleProjects = 50;
    public const int ScalePosts = 200;
    public const int ScaleExperiences = 50;
    public const int ScaleSkills = 200;

    public const int SampleMessageCount = 23;
    public const int SampleUnreadCount = 5;

    /// <summary>The cases BR6.3 lists, for U3 and the tests.</summary>
    public static SeedSet Standard(DateTimeOffset now)
    {
        var projects = new List<Project>
        {
            Project.Create(Full("sample-full", now.AddDays(-30), featured: true)),
            Project.Create(Full("sample-english-only", now.AddDays(-20), featured: false) with
            {
                Title = new LocalizedText(null, "Sample English only project"),
                Summary = new LocalizedText(null, "A sample project that only has English text."),
                Body = new LocalizedText(null, "This is sample content in English only."),
                ProductionSystem = new ProductionSystemBlock(
                    new LocalizedText(null, "Sample scale"),
                    new LocalizedText(null, "Sample architecture"),
                    new LocalizedText(null, "Sample trade-offs"),
                    new LocalizedText(null, "Sample measured results")),
                Metrics = [new ProjectMetric(new LocalizedText(null, "Sample figure"), "1", 0)],
            }),
            Project.Create(Full("sample-vietnamese-only", now.AddDays(-25), featured: false) with
            {
                Title = new LocalizedText("Dự án mẫu chỉ có tiếng Việt", null),
                Summary = new LocalizedText("Một dự án mẫu chỉ có nội dung tiếng Việt.", null),
                Body = new LocalizedText("Đây là nội dung mẫu chỉ có tiếng Việt.", null),
                ProductionSystem = new ProductionSystemBlock(
                    new LocalizedText("Quy mô mẫu", null),
                    new LocalizedText("Kiến trúc mẫu", null),
                    new LocalizedText("Đánh đổi mẫu", null),
                    new LocalizedText("Kết quả đo mẫu", null)),
                Metrics = [new ProjectMetric(new LocalizedText("Số liệu mẫu", null), "1", 0)],
            }),
            Project.Create(Full("sample-sparse-system", now.AddDays(-15), featured: false) with
            {
                ProductionSystem = new ProductionSystemBlock(
                    new LocalizedText("Quy mô mẫu", "Sample scale"),
                    null,
                    null,
                    null),
                Metrics = [],
                RepositoryUrl = null,
                DemoUrl = null,
            }),
            Project.Create(Full("sample-scheduled-past", now.AddDays(-2), featured: false) with
            {
                State = PublicationState.Scheduled(now.AddDays(-2)),
            }),
            Project.Create(Full("sample-scheduled-far", now.AddDays(-2), featured: false) with
            {
                State = PublicationState.Scheduled(now.AddYears(10)),
            }),
            Project.Create(Full("sample-draft", now.AddDays(-2), featured: false) with
            {
                State = PublicationState.Draft,
            }),
            Trashed(Project.Create(Full("sample-trashed", now.AddDays(-40), featured: false)), now),
        };

        var posts = new List<Post>
        {
            Post.Create(FullPost("sample-post-full", PublicationState.Published(now.AddDays(-10)))),
            Post.Create(FullPost("sample-post-english-only", PublicationState.Published(now.AddDays(-12))) with
            {
                Title = new LocalizedText(null, "Sample English only post"),
                Excerpt = new LocalizedText(null, "A sample post that only has English text."),
                Body = new LocalizedText(null, "This is sample content in English only."),
            }),
            Post.Create(FullPost("sample-post-scheduled-past", PublicationState.Scheduled(now.AddDays(-1)))),
            Post.Create(FullPost("sample-post-scheduled-far", PublicationState.Scheduled(now.AddYears(10)))),
            Post.Create(FullPost("sample-post-draft", PublicationState.Draft)),
            Trashed(Post.Create(FullPost("sample-post-trashed", PublicationState.Published(now.AddDays(-20)))), now),
        };

        var pages = new List<SitePage>
        {
            SitePage.Create(Privacy(now)),
            SitePage.Create(new SitePageDraft("sample-draft-page", PublicationState.Draft)
            {
                Title = new LocalizedText("Trang nháp (mẫu)", "Draft page (sample)"),
                Body = new LocalizedText("Nội dung nháp mẫu.", "Sample draft content."),
            }),
        };

        var experiences = new List<Experience>
        {
            Experience.Create(
                FixedId(ExperienceKey, 1),
                new ExperienceDraft(
                    ExperienceKind.Work,
                    new LocalizedText("Công ty mẫu A", "Sample Company A"),
                    new LocalizedText("Kỹ sư backend (mẫu)", "Backend engineer (sample)"),
                    new DateOnly(2022, 3, 1),
                    0)
                {
                    Description = new LocalizedText("Vị trí mẫu đang làm.", "A sample current position."),
                    Achievements =
                    [
                        new LocalizedText("Thành tích mẫu thứ nhất", "First sample achievement"),
                        new LocalizedText("Thành tích mẫu thứ hai", "Second sample achievement"),
                    ],
                }),
            Experience.Create(
                FixedId(ExperienceKey, 2),
                new ExperienceDraft(
                    ExperienceKind.Work,
                    new LocalizedText("Công ty mẫu B", "Sample Company B"),
                    new LocalizedText("Lập trình viên (mẫu)", "Developer (sample)"),
                    new DateOnly(2018, 7, 1),
                    1)
                {
                    EndMonth = new DateOnly(2022, 2, 1),
                    Description = new LocalizedText("Vị trí mẫu đã nghỉ.", "A sample past position."),
                }),
            Experience.Create(
                FixedId(ExperienceKey, 3),
                new ExperienceDraft(
                    ExperienceKind.Education,
                    new LocalizedText("Trường đại học mẫu", "Sample University"),
                    new LocalizedText("Cử nhân (mẫu)", "Bachelor (sample)"),
                    new DateOnly(2014, 9, 1),
                    2)
                {
                    EndMonth = new DateOnly(2018, 6, 1),
                }),
        };

        var skills = new List<Skill>
        {
            Skill.Create(FixedId(SkillKey, 1), new SkillDraft(new LocalizedText("C# (mẫu)", "C# (sample)"), new LocalizedText("Ngôn ngữ", "Languages"), 0)),
            Skill.Create(FixedId(SkillKey, 2), new SkillDraft(new LocalizedText("SQL (mẫu)", "SQL (sample)"), new LocalizedText("Ngôn ngữ", "Languages"), 1)),
            Skill.Create(FixedId(SkillKey, 3), new SkillDraft(new LocalizedText("PostgreSQL (mẫu)", "PostgreSQL (sample)"), new LocalizedText("Dữ liệu", "Data"), 2)),
            Skill.Create(FixedId(SkillKey, 4), new SkillDraft(new LocalizedText("Docker (mẫu)", "Docker (sample)"), new LocalizedText("Hạ tầng", "Infrastructure"), 3)),
        };

        return new SeedSet(SampleProfile(), experiences, skills, projects, posts, pages)
        {
            Messages = Messages(now),
        };
    }

    /// <summary>
    /// More than one page of the owner's inbox, one message an hour backwards: the newest five are unread, and
    /// the newest holds text that looks like HTML, which the admin must show as plain text. The addresses are in
    /// the reserved example.com domain.
    /// </summary>
    private static List<SampleMessage> Messages(DateTimeOffset now) =>
        Enumerable.Range(1, SampleMessageCount)
            .Select(index => new SampleMessage(
                ContactMessage.Create(
                    $"Sample sender {index:00}",
                    $"sample-sender-{index:00}@example.com",
                    index == 1
                        ? "This is a sample message with <img src=x onerror=alert(1)> and <b>tags</b>.\n\nIts second paragraph is here. https://example.com"
                        : $"This is sample message {index:00}, not a real message.",
                    new string('0', ContactMessage.IpHashLength),
                    new byte[ContactMessage.IpSaltBytes],
                    now.AddHours(-index)),
                Read: index > SampleUnreadCount))
            .ToList();

    /// <summary>
    /// The set the read measurement uses (NFR9.10): published items in both languages with bodies
    /// of about 10,000 characters, titles of about 100, summaries of 500, five tags per item and
    /// three metrics per project.
    /// </summary>
    public static SeedSet Scale(DateTimeOffset now)
    {
        var projects = Enumerable.Range(1, ScaleProjects)
            .Select(index => Project.Create(
                new ProjectDraft($"sample-scale-project-{index:000}", PublicationState.Published(now.AddHours(-index)))
                {
                    Title = Pair(Title(index, "Dự án quy mô mẫu", "Sample scale project")),
                    Summary = Pair(Summary("Tóm tắt mẫu", "Sample summary")),
                    Body = Pair(Body("Nội dung mẫu", "Sample content")),
                    ProductionSystem = new ProductionSystemBlock(
                        Pair(Summary("Quy mô mẫu", "Sample scale")),
                        Pair(Summary("Kiến trúc mẫu", "Sample architecture")),
                        Pair(Summary("Đánh đổi mẫu", "Sample trade-offs")),
                        Pair(Summary("Kết quả đo mẫu", "Sample measured results"))),
                    Metrics = Enumerable.Range(0, 3)
                        .Select(order => new ProjectMetric(
                            new LocalizedText($"Số liệu mẫu {order + 1}", $"Sample figure {order + 1}"),
                            (index * (order + 1)).ToString(CultureInfo.InvariantCulture),
                            order))
                        .ToList(),
                    Tags = Tags(),
                    Featured = index <= 3,
                    RepositoryUrl = "https://example.com/sample/repository",
                    DemoUrl = "https://example.com/sample/demo",
                }))
            .ToList();

        var posts = Enumerable.Range(1, ScalePosts)
            .Select(index => Post.Create(
                new PostDraft($"sample-scale-post-{index:000}", PublicationState.Published(now.AddHours(-index)))
                {
                    Title = Pair(Title(index, "Bài viết quy mô mẫu", "Sample scale post")),
                    Excerpt = Pair(Summary("Trích đoạn mẫu", "Sample excerpt")),
                    Body = Pair(Body("Nội dung mẫu", "Sample content")),
                    Tags = Tags(),
                }))
            .ToList();

        var experiences = Enumerable.Range(1, ScaleExperiences)
            .Select(index => Experience.Create(
                FixedId(ScaleExperienceKey, index),
                new ExperienceDraft(
                    index % 5 == 0 ? ExperienceKind.Education : ExperienceKind.Work,
                    new LocalizedText($"Tổ chức mẫu {index}", $"Sample organization {index}"),
                    new LocalizedText($"Vai trò mẫu {index}", $"Sample role {index}"),
                    new DateOnly(2000 + (index % 20), 1 + (index % 12), 1),
                    index)
                {
                    Description = Pair(Summary("Mô tả mẫu", "Sample description")),
                    Achievements = [new LocalizedText("Thành tích mẫu", "Sample achievement")],
                }))
            .ToList();

        var skills = Enumerable.Range(1, ScaleSkills)
            .Select(index => Skill.Create(
                FixedId(ScaleSkillKey, index),
                new SkillDraft(
                    new LocalizedText($"Kỹ năng mẫu {index}", $"Sample skill {index}"),
                    new LocalizedText($"Nhóm mẫu {(index % 10) + 1}", $"Sample group {(index % 10) + 1}"),
                    index)))
            .ToList();

        // One page, so that all six endpoints have something to read in the measurement.
        var pages = new List<SitePage> { SitePage.Create(Privacy(now)) };

        return new SeedSet(SampleProfile(), experiences, skills, projects, posts, pages);
    }

    private static SitePageDraft Privacy(DateTimeOffset now) =>
        new("privacy", PublicationState.Published(now.AddDays(-60)))
        {
            Title = new LocalizedText("Chính sách riêng tư (mẫu)", "Privacy policy (sample)"),
            Body = new LocalizedText(
                "Đây là trang mẫu: nội dung chính sách riêng tư thật do chủ site viết sau.",
                "This is a sample page: the real privacy policy is written by the site owner later."),
        };

    private static Profile SampleProfile() =>
        Profile.Create(new ProfileDraft(new LocalizedText("Nguyễn Văn Mẫu", "Sample Person"))
        {
            Headline = new LocalizedText("Kỹ sư backend (hồ sơ mẫu)", "Backend engineer (sample profile)"),
            Statement = new LocalizedText(
                "Câu định vị mẫu: xây hệ thống chạy cùng phần cứng thật.",
                "A sample positioning sentence: building systems that run with real hardware."),
            Hobbies =
            [
                new ProfileHobby("headphones", new LocalizedText("Nghe nhạc khi code (mẫu).", "Listening to music while coding (sample)."), 0),
                new ProfileHobby("bike", new LocalizedText("Đạp xe cuối tuần (mẫu).", "Weekend cycling (sample)."), 1),
            ],
            Summary = new LocalizedText(
                "Đây là hồ sơ mẫu dùng để phát triển và kiểm thử.",
                "This is a sample profile used for development and tests."),
            Links =
            [
                new ProfileLink(ProfileLinkKind.Email, "Email", "mailto:sample@example.com", 0),
                new ProfileLink(ProfileLinkKind.Github, "GitHub", "https://github.com/example", 1),
                new ProfileLink(ProfileLinkKind.Linkedin, null, "https://www.linkedin.com/in/example", 2),
            ],
            // The long form of the line, so the screenshots of the hero and the CV show how it wraps.
            Showcase = new ProfileShowcase { AvailabilityLine = new LocalizedText("Toàn thời gian hoặc freelance · Bắc Ninh, Hà Nội hoặc từ xa", "Full-time or freelance · Bac Ninh, Hanoi or remote") },
        });

    private static ProjectDraft Full(string slug, DateTimeOffset publishedAt, bool featured) =>
        new(slug, PublicationState.Published(publishedAt))
        {
            Title = new LocalizedText("Dự án mẫu đầy đủ", "Sample full project"),
            Summary = new LocalizedText("Một dự án mẫu có đủ hai ngôn ngữ.", "A sample project with both languages."),
            Body = new LocalizedText(
                "## Bối cảnh\n\nĐây là nội dung mẫu, không phải dự án thật.",
                "## Context\n\nThis is sample content, not a real project."),
            ProductionSystem = new ProductionSystemBlock(
                new LocalizedText("Quy mô mẫu", "Sample scale"),
                new LocalizedText("Kiến trúc mẫu", "Sample architecture"),
                new LocalizedText("Đánh đổi mẫu", "Sample trade-offs"),
                new LocalizedText("Kết quả đo mẫu", "Sample measured results")),
            Metrics =
            [
                new ProjectMetric(new LocalizedText("Người dùng mẫu", "Sample users"), "1,200", 0),
                new ProjectMetric(new LocalizedText("Độ trễ p95 mẫu", "Sample p95 latency"), "120 ms", 1),
            ],
            Tags = [new Tag("sample", 0), new Tag("dotnet", 1)],
            Featured = featured,
            RepositoryUrl = "https://example.com/sample/repository",
            DemoUrl = "https://example.com/sample/demo",
            CaseTitle = new LocalizedText("Làm sao để dự án mẫu không mất sự kiện", "How the sample project loses no event"),
            CaseLead = new LocalizedText(
                "Một câu mẫu mô tả bài toán và cách giải. Đây không phải dự án thật.",
                "A sample sentence about the problem and the way it was solved. This is not a real project."),
            Place = new LocalizedText("Công ty mẫu", "Sample Co."),
            StartMonth = new DateOnly(2025, 1, 1),
            EndMonth = new DateOnly(2025, 12, 1),
            FlowScenario = SampleFlow(),
        };

    /// <summary>A sample script of the flow simulation (U15, ADR-0045). Every text and code in it is an example.</summary>
    private static FlowScenario SampleFlow()
    {
        static LocalizedText T(string vi, string en) => new(vi, en);
        return new FlowScenario
        {
            Version = FlowScenario.CurrentVersion,
            Renderer = "envelope",
            Title = T("Luồng sự kiện mẫu", "Sample event flow"),
            Steps =
            [
                new FlowStep
                {
                    Position = new FlowPoint { X = 55, Y = 70 },
                    Title = T("Nhận sự kiện", "Receive the event"),
                    Text = T("Cổng nhận một sự kiện mẫu từ đầu ghi.", "The gateway receives a sample event from the recorder."),
                    Log = [new FlowLogLine { Source = "gateway", Message = "event sample.received evt-0001", Status = "ok", Ms = 12 }],
                },
                new FlowStep
                {
                    Position = new FlowPoint { X = 155, Y = 36 },
                    Title = T("Lưu sự kiện", "Store the event"),
                    Text = T("Sự kiện mẫu được ghi vào cơ sở dữ liệu.", "The sample event is written to the database."),
                    Log = [new FlowLogLine { Source = "postgres", Message = "insert event evt-0001", Status = "ok", Ms = 8 }],
                },
            ],
            BeforeAfter =
            [
                new FlowBeforeAfter { Label = T("Sự kiện mất", "Events lost"), Before = T("vài mỗi tuần", "a few a week"), After = T("0", "0") },
            ],
            StaticCaption = T("Hình mẫu của luồng sự kiện.", "A sample picture of the event flow."),
        };
    }

    private static PostDraft FullPost(string slug, PublicationState state) =>
        new(slug, state)
        {
            Title = new LocalizedText("Bài viết mẫu", "Sample post"),
            Excerpt = new LocalizedText("Một bài viết mẫu có đủ hai ngôn ngữ.", "A sample post with both languages."),
            Body = new LocalizedText(
                "Đây là nội dung mẫu, không phải bài viết thật.",
                "This is sample content, not a real post."),
            Tags = [new Tag("sample", 0)],
        };

    private static T Trashed<T>(T item, DateTimeOffset now)
        where T : PublishableContent, Portfolio.Domain.Common.ISoftDeletable
    {
        item.DeletedAt = now.AddDays(-1);
        return item;
    }

    private static LocalizedText Pair((string Vi, string En) text) => new(text.Vi, text.En);

    private static List<Tag> Tags() =>
        Enumerable.Range(0, 5).Select(order => new Tag($"sample-tag-{order + 1}", order)).ToList();

    // About 100 characters.
    private static (string Vi, string En) Title(int index, string vi, string en) =>
        (Fit($"{vi} {index}: tiêu đề mẫu dài khoảng một trăm ký tự để đo kích thước phản hồi ", 100),
            Fit($"{en} {index}: a sample title of about one hundred characters to measure response size ", 100));

    // Exactly 500 characters.
    private static (string Vi, string En) Summary(string vi, string en) =>
        (Fit($"{vi}: tóm tắt mẫu dùng để đo kích thước phản hồi. ", 500), Fit($"{en}: sample text used to measure response size. ", 500));

    // About 10,000 characters of Markdown.
    private static (string Vi, string En) Body(string vi, string en) =>
        (Fit($"## {vi}\n\nĐoạn văn mẫu tiếng Việt có dấu để đo kích thước phản hồi. ", 10_000),
            Fit($"## {en}\n\nA sample English paragraph used to measure response size. ", 10_000));

    private static string Fit(string seed, int length)
    {
        var builder = new StringBuilder(length + seed.Length);
        while (builder.Length < length)
        {
            builder.Append(seed);
        }

        return builder.ToString(0, length).TrimEnd();
    }

    private static Guid FixedId(ushort key, int index) =>
        Guid.Parse($"5a3b1e00-0000-7000-8000-{key:x4}{index:x8}");
}
