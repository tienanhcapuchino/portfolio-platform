using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.IntegrationTests.Content;

namespace Portfolio.IntegrationTests.Media;

/// <summary>Small builders of media rows for the integration tests of u5-media.</summary>
internal static class MediaData
{
    public static MediaAsset Asset(DateTimeOffset? uploadedAt = null, string fileName = "photo.jpg", Guid? id = null) =>
        MediaAsset.Create(id ?? Guid.CreateVersion7(), fileName, 1234, 640, 480, uploadedAt ?? ContentDb.Start);

    public static Project NewProject(string slug) => Project.Create(ContentDb.ProjectDraft(slug));
}
