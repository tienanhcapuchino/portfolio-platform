using Portfolio.Domain.Content;

namespace Portfolio.Infrastructure.Content.Seeding;

/// <summary>
/// The owner's real content, taken from the CV of 09/12/2026. Unlike <see cref="SampleContent"/>
/// nothing here is marked as a sample. Keys are fixed (slugs and fixed identifiers) so a second run
/// finds the records and creates nothing; a record that exists, also one in the trash, is never
/// overwritten, so edits made later in the admin survive a re-run. Figures are only the ones the CV
/// states. The Vietnamese text is a translation of the English CV.
/// </summary>
public static class CvContent
{
    private const ushort ExperienceKey = 0x0e21;
    private const ushort SkillKey = 0x0e22;

    public static SeedSet Build(DateTimeOffset now) =>
        new(Profile(), Experiences(), Skills(), Projects(now), [], []);

    private static LocalizedText T(string vi, string en) => new(vi, en);

    private static Guid FixedId(ushort key, int index) =>
        Guid.Parse($"5a3b1e00-0000-7000-8000-{key:x4}{index:x8}");

    private static Profile Profile() =>
        Domain.Content.Profile.Create(new ProfileDraft(new LocalizedText("Nguyễn Hữu Tiến Anh", "Nguyen Huu Tien Anh"))
        {
            Headline = T("Lập trình viên Back-end (.NET / C#)", "Back-end Developer (.NET / C#)"),
            Summary = T(
                "Tôi là lập trình viên Back-end C#, luôn muốn đào sâu về thiết kế hệ thống, hệ thống phân tán và kiến trúc trên nền tảng đám mây. "
                + "Tôi viết code sạch, hiệu quả, dễ mở rộng và không ngừng học công nghệ cùng thực hành tốt mới. "
                + "Mục tiêu dài hạn là trở thành technical leader: dẫn dắt đổi mới, kèm cặp đồng đội và đóng góp vào sự phát triển của cả sản phẩm lẫn tổ chức.",
                "I am a C# back-end developer who wants to deepen my expertise in system design, distributed systems and cloud-based architectures. "
                + "I write clean, efficient and scalable code and keep learning new technologies and best practices. "
                + "My long-term goal is to become a technical leader who drives innovation, mentors team members and contributes to the growth of both the product and the organization."),
            Links =
            [
                new ProfileLink(ProfileLinkKind.Email, "Email", "mailto:tienanh27092001@gmail.com", 0),
                new ProfileLink(ProfileLinkKind.Linkedin, "LinkedIn", "https://www.linkedin.com/in/tienanh2709", 1),
                new ProfileLink(ProfileLinkKind.Github, "GitHub", "https://github.com/tienanhcapuchino", 2),
            ],
        });

    private static List<Experience> Experiences() =>
    [
        Experience.Create(
            FixedId(ExperienceKey, 1),
            new ExperienceDraft(
                ExperienceKind.Work,
                new LocalizedText("AvePoint", "AvePoint"),
                T("Lập trình viên phần mềm", "Software Developer"),
                new DateOnly(2022, 8, 1),
                0)
            {
                EndMonth = new DateOnly(2026, 3, 1),
                Description = T(
                    "Phát triển back-end cho các hệ thống học trực tuyến (LMS) và nền tảng đào tạo doanh nghiệp theo kiến trúc microservices.",
                    "Back-end development of learning management systems (LMS) and corporate learning platforms on a microservices architecture."),
                Achievements =
                [
                    T("Tham gia phát triển khoảng năm dự án LMS, mỗi dự án phục vụ hơn 20.000 học viên.",
                        "Took part in about five LMS projects, each serving over 20,000 students."),
                    T("Thiết kế và vận hành 1 nền tảng microservices chạy production, phục vụ hơn 3.000 người dùng đồng thời và hơn 10 tenant.",
                        "Architected and operated 1 production-grade microservice platform serving 3,000+ concurrent users and 10+ tenants."),
                    T("Triển khai lưu trữ, cache, nhắn tin và cơ sở dữ liệu trên đám mây (Azure Storage, Redis, RabbitMQ, PostgreSQL) để tăng độ tin cậy, giữ toàn vẹn dữ liệu và xử lý bất đồng bộ chịu lỗi.",
                        "Implemented cloud-native storage, caching, messaging and database solutions (Azure Storage, Redis, RabbitMQ, PostgreSQL) for reliability, data integrity and fault-tolerant asynchronous processing."),
                    T("Tự động hóa pipeline CI/CD (GitLab CI), giảm khoảng 60% thời gian phát hành.",
                        "Automated CI/CD pipelines (GitLab CI), reducing release time by about 60%."),
                ],
            }),
        Experience.Create(
            FixedId(ExperienceKey, 2),
            new ExperienceDraft(
                ExperienceKind.Work,
                T("Freelance", "Freelance"),
                T("Lập trình viên Back-end", "Back-end Developer"),
                new DateOnly(2024, 6, 1),
                1)
            {
                EndMonth = new DateOnly(2026, 3, 1),
                Description = T(
                    "Nhận làm phần mềm thuê, chịu trách nhiệm trọn vẹn từ phân tích yêu cầu đến triển khai. Hệ thống đang chạy thật tại Sân bay Quốc tế Nội Bài.",
                    "Outsourced software delivery with full ownership from requirements analysis to deployment. The system is live in production at Noi Bai International Airport."),
                Achievements =
                [
                    T("Cùng một đồng đội xây dựng hệ thống tủ thông minh (Smart Cabinet) cho mượn tài sản và kiểm soát truy cập bằng RFID.",
                        "Co-developed the Smart Cabinet system for asset lending and RFID access control in a team of two."),
                    T("Triển khai production phiên bản 1 tháng 10/2025 tại Sân bay Quốc tế Nội Bài, phát hành phiên bản 2 tháng 3/2026.",
                        "Led the production deployment of version 1 in October 2025 at Noi Bai International Airport and released version 2 in March 2026."),
                ],
            }),
        Experience.Create(
            FixedId(ExperienceKey, 3),
            new ExperienceDraft(
                ExperienceKind.Education,
                T("Đại học FPT", "FPT University"),
                T("Cử nhân Kỹ thuật phần mềm", "Bachelor's degree, Software Engineering"),
                new DateOnly(2019, 9, 1),
                2)
            {
                EndMonth = new DateOnly(2023, 6, 1),
            }),
    ];

    private static List<Skill> Skills()
    {
        var groups = new (string Vi, string En, string[] Names)[]
        {
            ("Ngôn ngữ lập trình", "Programming languages", ["C#", "SQL", "JavaScript", "TypeScript"]),
            ("Framework", "Frameworks", ["ASP.NET Core", "React"]),
            ("ORM", "ORM", ["Entity Framework Core"]),
            ("Kiến trúc", "Architecture", ["Microservices", "CQRS", "Clean Architecture"]),
            ("Nhắn tin và giao tiếp dịch vụ", "Messaging and service communication", ["RabbitMQ", "MQTT", "gRPC", "REST"]),
            ("Dữ liệu", "Data", ["PostgreSQL", "Redis"]),
            ("DevOps và đám mây", "DevOps and cloud", ["Docker", "Kubernetes", "GitLab CI", "Azure Storage", "Azure Key Vault"]),
        };

        var skills = new List<Skill>();
        foreach (var group in groups)
        {
            foreach (var name in group.Names)
            {
                var order = skills.Count;
                skills.Add(Skill.Create(
                    FixedId(SkillKey, order + 1),
                    new SkillDraft(new LocalizedText(name, name), T(group.Vi, group.En), order)));
            }
        }

        skills.Add(Skill.Create(
            FixedId(SkillKey, skills.Count + 1),
            new SkillDraft(
                T("Tiếng Anh (làm việc tốt)", "English (good working proficiency)"),
                T("Ngoại ngữ", "Spoken languages"),
                skills.Count)));
        return skills;
    }

    private static List<Project> Projects(DateTimeOffset now) =>
    [
        Project.Create(new ProjectDraft("smart-cabinet", PublicationState.Published(now.AddMinutes(-1)))
        {
            Title = T("Smart Cabinet: tủ thông minh IoT", "Smart Cabinet: an IoT smart locker system"),
            Summary = T(
                "Hệ thống tủ thông minh dùng RFID để quản lý cho mượn tài sản và kiểm soát truy cập, kết nối ứng dụng di động và thiết bị theo thời gian thực. Đang chạy production tại Sân bay Quốc tế Nội Bài.",
                "An IoT smart locker system that manages asset lending and access control through RFID cabinets, connected to a mobile app and devices in real time. Live in production at Noi Bai International Airport."),
            Body = T(
                "## Bối cảnh\n\nHệ thống làm thuê (freelance) cho khách hàng [Etek](https://etek.com.vn), do hai người cùng phát triển, quản lý việc cho mượn tài sản và kiểm soát truy cập qua tủ RFID, tích hợp ứng dụng di động và giao tiếp thiết bị thời gian thực.\n\n"
                + "## Phần tôi làm\n\n- Thiết kế và xây dựng các dịch vụ back-end: vận hành tủ, xác thực người dùng, theo dõi giao dịch và giám sát trạng thái thiết bị.\n"
                + "- Tích hợp MQTT để ứng dụng, máy chủ web và thiết bị tương tác thời gian thực.\n"
                + "- Tự viết MQTT broker riêng cho giao tiếp hai chiều, thời gian thực giữa ứng dụng Android, máy chủ web và thiết bị tủ.\n"
                + "- Quản lý CI/CD, triển khai và cấu hình hạ tầng để giữ production ổn định, dễ bảo trì.\n"
                + "- Triển khai production phiên bản 1 tháng 10/2025 tại Sân bay Quốc tế Nội Bài, phát hành phiên bản 2 tháng 3/2026 mở rộng tính năng và phạm vi vận hành.",
                "## Context\n\nAn outsourced (freelance) system for the customer [Etek](https://etek.com.vn), built by a team of two. It manages asset lending and access control through RFID-enabled cabinets, integrated with a mobile app and real-time device communication.\n\n"
                + "## What I did\n\n- Designed and built the back-end services: cabinet operations, user authentication, transaction tracking and device status monitoring.\n"
                + "- Integrated MQTT so the app, the web server and the hardware talk in real time.\n"
                + "- Designed and developed a custom MQTT broker for real-time, bi-directional communication between the Android app, the web server and the cabinet hardware.\n"
                + "- Managed CI/CD, deployment and infrastructure configuration for production stability and maintainability.\n"
                + "- Led the production deployment of version 1 in October 2025 at Noi Bai International Airport, then released version 2 in March 2026, expanding capabilities and operational coverage."),
            ProductionSystem = new ProductionSystemBlock(
                T("Đang chạy production tại Sân bay Quốc tế Nội Bài, phục vụ quy trình vận hành thực tế.",
                    "Live in production at Noi Bai International Airport, supporting real operational workflows."),
                T("Dịch vụ back-end, MQTT broker tự viết, ứng dụng Android và thiết bị tủ RFID giao tiếp hai chiều thời gian thực.",
                    "Back-end services, a custom MQTT broker, an Android app and RFID cabinet devices communicating in real time in both directions."),
                null,
                null),
            Metrics =
            [
                new ProjectMetric(T("Quy mô nhóm", "Team size"), "2", 0),
                new ProjectMetric(T("Phiên bản 1 lên production", "Version 1 in production"), "10/2025", 1),
                new ProjectMetric(T("Phiên bản 2 phát hành", "Version 2 released"), "03/2026", 2),
            ],
            Tags = [new Tag("C#", 0), new Tag("MQTT", 1), new Tag("IoT", 2), new Tag("RFID", 3), new Tag("CI/CD", 4)],
            Featured = true,
            DemoUrl = "https://etek.com.vn",
        }),
        Project.Create(new ProjectDraft("nhg-learning-management-cluster", PublicationState.Published(now.AddMinutes(-2)))
        {
            Title = T("Hệ thống LMS cho National Healthcare Group (Singapore)", "Learning management system for National Healthcare Group (Singapore)"),
            Summary = T(
                "Hệ thống quản lý học tập cho nhân viên y tế của National Healthcare Group, tích hợp hệ thống bên thứ ba và di chuyển dữ liệu đào tạo từ nền tảng cũ. Thực hiện tại AvePoint Vietnam, 02/2025 - 02/2026.",
                "A learning management system for the medical staff of National Healthcare Group, with third-party integrations and migration of legacy training data. Built at AvePoint Vietnam, Feb 2025 - Feb 2026."),
            Body = T(
                "## Bối cảnh\n\nHệ thống LMS cho [National Healthcare Group](https://www.nhghealth.com.sg) (Singapore) để quản lý chương trình đào tạo của nhân viên y tế, hỗ trợ tích hợp doanh nghiệp với hệ thống bên thứ ba và di chuyển liền mạch dữ liệu đào tạo từ các nền tảng hiện có.\n\n"
                + "## Phần tôi làm\n\n- Phụ trách nhiều module lõi: dẫn dắt thiết kế, cài đặt và tối ưu để dễ mở rộng và bảo trì lâu dài.\n"
                + "- Thiết kế và cài đặt tích hợp bên thứ ba: hợp đồng API, cơ chế xác thực, đồng bộ dữ liệu và xử lý lỗi để các hệ thống giao tiếp tin cậy.\n"
                + "- Dẫn dắt việc di chuyển dữ liệu cũ từ hệ thống hiện có của khách hàng sang nền tảng mới, bảo đảm toàn vẹn, nhất quán và ít gián đoạn vận hành.\n"
                + "- Có quyền review và merge pull request vào nhánh chính, giữ chất lượng code và tính nhất quán kiến trúc trong nhóm 20 người.",
                "## Context\n\nAn LMS for [National Healthcare Group](https://www.nhghealth.com.sg) (Singapore) that manages training programs for medical staff, with enterprise integrations to third-party systems and seamless migration of legacy training data from existing platforms.\n\n"
                + "## What I did\n\n- Owned several core modules: led design, implementation and optimization for scalability and long-term maintainability.\n"
                + "- Designed and implemented third-party integrations: API contracts, authentication, data synchronization and error management for reliable cross-system communication.\n"
                + "- Led the migration of legacy data from the client's existing system to the new platform, keeping data integrity and consistency with minimal operational disruption.\n"
                + "- Had the authority to review and merge pull requests into the main branch, keeping code quality and architectural consistency in a 20-member team."),
            ProductionSystem = new ProductionSystemBlock(
                T("Nhóm 20 người; phục vụ quy trình đào tạo trên nhiều cơ sở y tế.",
                    "A 20-member team; supports training workflows across healthcare institutions."),
                null,
                null,
                null),
            Metrics =
            [
                new ProjectMetric(T("Quy mô nhóm", "Team size"), "20", 0),
                new ProjectMetric(T("Thời gian", "Duration"), "02/2025 - 02/2026", 1),
            ],
            Tags = [new Tag("ASP.NET Core", 0), new Tag("LMS", 1), new Tag("Data migration", 2), new Tag("Integrations", 3)],
            Featured = true,
            DemoUrl = "https://www.nhghealth.com.sg",
        }),
        Project.Create(new ProjectDraft("curricula-corporate-learning", PublicationState.Published(now.AddMinutes(-3)))
        {
            Title = T("Curricula for Corporate Learning (AvePoint)", "Curricula for Corporate Learning (AvePoint)"),
            Summary = T(
                "Nền tảng đào tạo doanh nghiệp trên đám mây: thiết kế, cung cấp và quản lý chương trình đào tạo, kèm phân tích học tập, theo dõi tiến độ và tích hợp công cụ cộng tác. Thực hiện tại AvePoint Vietnam, 09/2022 - 12/2024.",
                "A cloud-based corporate learning platform to design, deliver and manage training programs, with learning analytics, progress tracking and workplace collaboration integrations. Built at AvePoint Vietnam, Sep 2022 - Dec 2024."),
            Body = T(
                "## Bối cảnh\n\n[Curricula for Corporate Learning](https://www.maivenpoint.com/products/curricula-for-corporate-learning) là nền tảng đào tạo doanh nghiệp quy mô lớn, phục vụ khách hàng ở Singapore, Nhật Bản, Việt Nam, Úc, Mỹ và Anh.\n\n"
                + "## Phần tôi làm\n\n- Thiết kế và phát triển REST API có khả năng mở rộng bằng ASP.NET Core trong kiến trúc microservices, hỗ trợ triển khai đa tenant và yêu cầu tính sẵn sàng cao.\n"
                + "- Tích hợp dịch vụ bên ngoài: Microsoft Graph API (Microsoft Teams) và Zoom API cho các tính năng giao tiếp và cộng tác.\n"
                + "- Dùng Azure Storage, Redis Cache, RabbitMQ và PostgreSQL để bảo đảm nhất quán dữ liệu, hiệu năng và xử lý bất đồng bộ tin cậy trong môi trường phân tán.\n"
                + "- Làm việc trong nhóm liên chức năng hơn 50 người, theo thực hành CI/CD để đưa tính năng sẵn sàng production.",
                "## Context\n\n[Curricula for Corporate Learning](https://www.maivenpoint.com/products/curricula-for-corporate-learning) is a large-scale corporate learning platform serving enterprise clients in Singapore, Japan, Vietnam, Australia, the US and the UK.\n\n"
                + "## What I did\n\n- Designed and developed scalable RESTful APIs with ASP.NET Core in a microservices architecture, supporting multi-tenant deployments and high-availability requirements.\n"
                + "- Integrated external services: Microsoft Graph API (Microsoft Teams) and Zoom API for communication and collaboration features.\n"
                + "- Used Azure Storage, Redis Cache, RabbitMQ and PostgreSQL for data consistency, performance and reliable asynchronous processing in a distributed environment.\n"
                + "- Worked in a cross-functional team of 50+ members following CI/CD best practices to deliver production-ready features."),
            ProductionSystem = new ProductionSystemBlock(
                T("Khách hàng doanh nghiệp ở 6 quốc gia; nhóm liên chức năng hơn 50 người.",
                    "Enterprise clients in 6 countries; a cross-functional team of 50+ members."),
                T("Microservices trên ASP.NET Core, đa tenant; Azure Storage, Redis, RabbitMQ và PostgreSQL.",
                    "ASP.NET Core microservices, multi-tenant; Azure Storage, Redis, RabbitMQ and PostgreSQL."),
                null,
                null),
            Metrics =
            [
                new ProjectMetric(T("Quốc gia có khách hàng", "Client countries"), "6", 0),
                new ProjectMetric(T("Quy mô nhóm", "Team size"), "50+", 1),
                new ProjectMetric(T("Thời gian", "Duration"), "09/2022 - 12/2024", 2),
            ],
            Tags = [new Tag("ASP.NET Core", 0), new Tag("Microservices", 1), new Tag("Multi-tenant", 2), new Tag("RabbitMQ", 3), new Tag("PostgreSQL", 4)],
            Featured = true,
            DemoUrl = "https://www.maivenpoint.com/products/curricula-for-corporate-learning",
        }),
    ];
}
