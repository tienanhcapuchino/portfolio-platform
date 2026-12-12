using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>Setting and removing a cover tells the public site only after a change, and never fails because of it (BR4.3, BR5.3).</summary>
[Trait("Unit", "u5-media")]
public sealed class ProjectCoverServiceTests
{
    private readonly FakeCoverRepository _repository = new();
    private readonly RecordingNotifier _notifier = new();

    private ProjectCoverService Service() => new(_repository, _notifier, NullLogger<ProjectCoverService>.Instance);

    [Fact]
    public async Task A_changed_cover_tells_the_site_with_the_tags_of_the_project()
    {
        var outcome = await Service().SetCoverAsync(Guid.CreateVersion7(), Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(CoverStatus.Changed, outcome.Status);
        var request = Assert.Single(_notifier.Requests);
        Assert.Contains("projects", request.Tags);
        Assert.Contains("project:my-project", request.Tags);
    }

    [Theory]
    [InlineData(CoverStatus.Unchanged)]
    [InlineData(CoverStatus.ProjectNotFound)]
    [InlineData(CoverStatus.ProjectDeleted)]
    [InlineData(CoverStatus.MediaNotFound)]
    public async Task No_change_means_no_call_to_the_site(CoverStatus status)
    {
        _repository.Next = new CoverChange(status, "my-project", null);

        var outcome = await Service().SetCoverAsync(Guid.CreateVersion7(), Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(status, outcome.Status);
        Assert.Empty(_notifier.Requests);
    }

    [Fact]
    public async Task A_failed_call_to_the_site_does_not_undo_the_cover()
    {
        _notifier.Failure = new HttpRequestException("web down");

        var outcome = await Service().SetCoverAsync(Guid.CreateVersion7(), Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(CoverStatus.Changed, outcome.Status);
        Assert.Single(_notifier.Requests);
    }

    [Fact]
    public async Task Removing_a_cover_tells_the_site_and_reports_the_previous_image()
    {
        var previous = Guid.CreateVersion7();
        _repository.Next = new CoverChange(CoverStatus.Changed, "my-project", previous);

        var outcome = await Service().RemoveCoverAsync(Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(previous, outcome.PreviousMediaId);
        Assert.Single(_notifier.Requests);
        Assert.Equal(1, _repository.RemoveCalls);
    }

    [Fact]
    public async Task Removing_a_cover_of_a_project_that_does_not_exist_is_not_found_and_silent()
    {
        _repository.Next = new CoverChange(CoverStatus.ProjectNotFound, null, null);

        var outcome = await Service().RemoveCoverAsync(Guid.CreateVersion7(), CancellationToken.None);

        Assert.Equal(CoverStatus.ProjectNotFound, outcome.Status);
        Assert.Empty(_notifier.Requests);
    }

    [Fact]
    public async Task The_options_come_from_the_repository()
    {
        Assert.Single(await Service().ListOptionsAsync(CancellationToken.None));
    }
}
