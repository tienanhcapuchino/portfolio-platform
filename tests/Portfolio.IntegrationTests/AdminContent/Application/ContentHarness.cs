using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Content;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Content.Markdown;
using Portfolio.Application.Revalidation;
using Portfolio.Infrastructure.Content.Admin;
using Portfolio.Infrastructure.Media;
using Portfolio.IntegrationTests.Content;

namespace Portfolio.IntegrationTests.AdminContent.Application;

/// <summary>Collects what the services tell the public site (C8u); can be made to fail to prove a failure never undoes a save.</summary>
internal sealed class RecordingNotifier : IRevalidationNotifier
{
    public List<RevalidationRequest> Requests { get; } = [];

    public bool Fail { get; set; }

    public IEnumerable<string> Tags => Requests.SelectMany(request => request.Tags);

    public Task NotifyAsync(RevalidationRequest request, CancellationToken cancellationToken = default)
    {
        Requests.Add(request);
        return Fail ? Task.FromException(new HttpRequestException("down")) : Task.CompletedTask;
    }
}

/// <summary>The services of the admin write side over a real database; each call gets its own context, like a request.</summary>
internal sealed class ContentHarness(ContentDb db)
{
    public RecordingNotifier Notifier { get; } = new();

    public ContentDb Db => db;

    private ContentRefresher Refresher() => new(Notifier, NullLogger<ContentRefresher>.Instance);

    public ProjectAdminService Projects()
    {
        var context = db.NewContext();
        return new ProjectAdminService(
            new ProjectAdminRepository(context, new MediaUsageRegistrar(context)),
            new MarkdownRenderer(),
            Refresher(),
            db.Clock,
            NullLogger<ProjectAdminService>.Instance);
    }

    public SitePageAdminService Pages()
    {
        var context = db.NewContext();
        return new SitePageAdminService(
            new SitePageAdminRepository(context, new MediaUsageRegistrar(context)),
            new MarkdownRenderer(),
            Refresher(),
            db.Clock,
            NullLogger<SitePageAdminService>.Instance);
    }

    public ProfileAdminService Profile()
    {
        var context = db.NewContext();
        return new ProfileAdminService(new ProfileAdminRepository(context, new MediaUsageRegistrar(context)), Refresher(), NullLogger<ProfileAdminService>.Instance);
    }

    public ExperienceAdminService Experiences() =>
        new(new ExperienceAdminRepository(db.NewContext()), Refresher(), NullLogger<ExperienceAdminService>.Instance);

    public SkillAdminService Skills() =>
        new(new SkillAdminRepository(db.NewContext()), Refresher(), NullLogger<SkillAdminService>.Instance);

    public static ProjectRequest ProjectRequest(
        string? slug = "my-project",
        string titleVi = "Tiêu đề",
        string titleEn = "Title",
        string summaryVi = "Tóm tắt",
        string summaryEn = "Summary",
        string bodyVi = "Nội dung",
        string bodyEn = "Body",
        Guid? cover = null) =>
        new(slug, new Localized(titleVi, titleEn), new Localized(summaryVi, summaryEn), new Localized(bodyVi, bodyEn), cover);
}
