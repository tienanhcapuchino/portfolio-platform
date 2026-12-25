using System.Globalization;
using Microsoft.Extensions.Logging;
using Portfolio.Application.Errors;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Content.Admin;

/// <summary>Editing the profile (flow 5): one record, no create, no delete, no draft; a save is shown on the site at once (BR5).</summary>
public sealed partial class ProfileAdminService(
    IProfileAdminRepository repository,
    ContentRefresher refresher,
    ILogger<ProfileAdminService> logger)
{
    public const string Kind = "profile";

    public async Task<ProfileDto?> GetAsync(CancellationToken cancellationToken) =>
        await repository.GetAsync(cancellationToken) is { } profile ? AdminContentMapper.ToDto(profile) : null;

    public async Task<WriteResult<ProfileDto>> UpdateAsync(int expectedVersion, ProfileRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        await using var scope = await repository.OpenAsync(cancellationToken);
        var profile = scope.Entity;
        if (profile is null)
        {
            return Log(new WriteResult<ProfileDto>(WriteStatus.NotFound));
        }

        if (profile.Version != expectedVersion)
        {
            return Log(new WriteResult<ProfileDto>(WriteStatus.VersionConflict, Current: AdminContentMapper.ToDto(profile)));
        }

        var issues = new List<ContentIssue>();
        var links = new List<ProfileLink>();
        foreach (var link in request.Links ?? [])
        {
            ContentChecks.Guard(issues, () =>
            {
                if (!Enum.TryParse<ProfileLinkKind>(link.Kind, ignoreCase: true, out var kind))
                {
                    throw new ContentValidationException("links.kind", "is not a known kind");
                }

                links.Add(new ProfileLink(kind, link.Label, link.Url, link.DisplayOrder));
            });
        }

        IReadOnlyList<ProfileHobby>? hobbies = null;
        if (request.Hobbies is { } hobbyRequests)
        {
            var built = new List<ProfileHobby>();
            foreach (var hobby in hobbyRequests)
            {
                if (hobby is null)
                {
                    issues.Add(new ContentIssue("hobbies", ContentIssue.Invalid));
                    continue;
                }

                ContentChecks.Guard(issues, () => built.Add(new ProfileHobby(hobby.Icon ?? string.Empty, AdminContentMapper.ToText(hobby.Text), hobby.DisplayOrder)));
            }

            hobbies = built;
        }

        var draft = new ProfileDraft(AdminContentMapper.ToText(request.FullName))
        {
            Statement = request.Statement is null ? null : AdminContentMapper.ToText(request.Statement),
            Hobbies = hobbies,
            Showcase = request.Showcase,
            Headline = AdminContentMapper.ToText(request.Headline),
            Summary = AdminContentMapper.ToText(request.Summary),
            Links = links,
            AvatarMediaId = request.AvatarMediaId,
        };
        issues.AddRange(profile.Update(draft));
        if (issues.Count > 0)
        {
            return Log(new WriteResult<ProfileDto>(WriteStatus.Invalid, Errors: AdminContentSupport.ToErrors(issues)));
        }

        if (request.AvatarMediaId is { } avatar && (await scope.MissingMediaAsync([avatar], cancellationToken)).Count > 0)
        {
            return Log(new WriteResult<ProfileDto>(WriteStatus.MediaNotFound));
        }

        await scope.SetAvatarUsageAsync(request.AvatarMediaId, cancellationToken);
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        return Log(new WriteResult<ProfileDto>(WriteStatus.Ok, AdminContentMapper.ToDto(profile)));
    }

    private WriteResult<T> Log<T>(WriteResult<T> result)
    {
        LogWrite(Kind, "update", result.Status.ToString());
        return result;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Content {Kind} {Action}: {Outcome}")]
    private partial void LogWrite(string kind, string action, string outcome);
}

/// <summary>Experiences (flow 5): create at the end of the list, change, erase for good, and reorder the whole list in one transaction (BR6).</summary>
public sealed partial class ExperienceAdminService(
    IExperienceAdminRepository repository,
    ContentRefresher refresher,
    ILogger<ExperienceAdminService> logger)
{
    public const string Kind = "experience";

    public async Task<IReadOnlyList<ExperienceDto>> ListAsync(CancellationToken cancellationToken) =>
        (await repository.ListAsync(cancellationToken)).Select(AdminContentMapper.ToDto).ToList();

    public async Task<WriteResult<ExperienceDto>> CreateAsync(ExperienceRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var (draft, requestIssues) = ToDraft(request, 0);
        var issues = requestIssues.Concat(Experience.Validate(draft)).ToList();
        if (issues.Count > 0)
        {
            return Log("create", Guid.Empty, new WriteResult<ExperienceDto>(WriteStatus.Invalid, Errors: AdminContentSupport.ToErrors(issues)));
        }

        await using var scope = await repository.OpenAsync(null, lockList: true, cancellationToken);
        var experience = Experience.Create(draft with { DisplayOrder = scope.NextDisplayOrder });
        scope.Add(experience);
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        return Log("create", experience.Id, new WriteResult<ExperienceDto>(WriteStatus.Created, AdminContentMapper.ToDto(experience)));
    }

    public async Task<WriteResult<ExperienceDto>> UpdateAsync(Guid id, int expectedVersion, ExperienceRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        await using var scope = await repository.OpenAsync(id, lockList: false, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("update", id, refused);
        }

        var experience = scope.Entity!;
        var (draft, requestIssues) = ToDraft(request, experience.DisplayOrder, experience.HideDates);
        var issues = requestIssues.Concat(experience.Update(draft)).ToList();
        if (issues.Count > 0)
        {
            return Log("update", id, new WriteResult<ExperienceDto>(WriteStatus.Invalid, Errors: AdminContentSupport.ToErrors(issues)));
        }

        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        return Log("update", id, new WriteResult<ExperienceDto>(WriteStatus.Ok, AdminContentMapper.ToDto(experience)));
    }

    public async Task<WriteResult<ExperienceDto>> DeleteAsync(Guid id, int expectedVersion, CancellationToken cancellationToken)
    {
        await using var scope = await repository.OpenAsync(id, lockList: false, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("delete", id, refused);
        }

        scope.Remove(scope.Entity!);
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        return Log("delete", id, new WriteResult<ExperienceDto>(WriteStatus.Deleted));
    }

    /// <summary>
    /// Saves the order the screen sends (BR6.4): the list must be the whole set. An id that is gone is a 404 with the list as it is; a
    /// list that lacks an entry, has an old version or has added entries is a version conflict with the list as it is; a repeated
    /// id or an empty list is a validation error.
    /// </summary>
    public async Task<WriteResult<IReadOnlyList<ExperienceDto>>> ReorderAsync(OrderRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var items = request.Items ?? [];
        if (items.Count == 0 || items.Select(item => item.Id).Distinct().Count() != items.Count)
        {
            return Log("reorder", Guid.Empty, new WriteResult<IReadOnlyList<ExperienceDto>>(WriteStatus.Invalid, Errors: [new FieldError("items", ContentIssue.Invalid)]));
        }

        await using var scope = await repository.OpenAsync(null, lockList: true, cancellationToken);
        var current = scope.All.Select(AdminContentMapper.ToDto).ToList();
        if (items.Any(item => scope.All.All(experience => experience.Id != item.Id)))
        {
            return Log("reorder", Guid.Empty, new WriteResult<IReadOnlyList<ExperienceDto>>(WriteStatus.NotFound, Current: current));
        }

        if (items.Count != scope.All.Count
            || items.Any(item => scope.All.Single(experience => experience.Id == item.Id).Version != item.Version))
        {
            return Log("reorder", Guid.Empty, new WriteResult<IReadOnlyList<ExperienceDto>>(WriteStatus.VersionConflict, Current: current));
        }

        for (var position = 0; position < items.Count; position++)
        {
            var experience = scope.All.Single(candidate => candidate.Id == items[position].Id);
            if (experience.DisplayOrder != position)
            {
                experience.MoveTo(position);
            }
        }

        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        var ordered = items.Select(item => AdminContentMapper.ToDto(scope.All.Single(experience => experience.Id == item.Id))).ToList();
        return Log("reorder", Guid.Empty, new WriteResult<IReadOnlyList<ExperienceDto>>(WriteStatus.Ok, ordered));
    }

    /// <summary>`currentHideDates` is what an update keeps when the request does not say.</summary>
    private static (ExperienceDraft Draft, List<ContentIssue> Issues) ToDraft(ExperienceRequest request, int displayOrder, bool currentHideDates = false)
    {
        var issues = new List<ContentIssue>();
        var kind = ExperienceKind.Work;
        if (!Enum.TryParse(request.Kind, ignoreCase: true, out kind) || !Enum.IsDefined(kind))
        {
            issues.Add(new ContentIssue("kind", ContentIssue.Invalid));
        }

        var start = ParseMonth(request.StartMonth);
        if (start is null)
        {
            issues.Add(new ContentIssue("startMonth", ContentIssue.Invalid));
        }

        DateOnly? end = null;
        if (!string.IsNullOrWhiteSpace(request.EndMonth))
        {
            end = ParseMonth(request.EndMonth);
            if (end is null)
            {
                issues.Add(new ContentIssue("endMonth", ContentIssue.Invalid));
            }
        }

        var draft = new ExperienceDraft(
            kind,
            AdminContentMapper.ToText(request.Organization),
            AdminContentMapper.ToText(request.Role),
            start ?? new DateOnly(2000, 1, 1),
            displayOrder)
        {
            EndMonth = end,
            Description = AdminContentMapper.ToText(request.Description),
            Achievements = (request.Achievements ?? []).Select(AdminContentMapper.ToText).ToList(),
            HideDates = request.HideDates ?? currentHideDates,
        };
        return (draft, issues);
    }

    private static DateOnly? ParseMonth(string? text) =>
        DateOnly.TryParseExact(text, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var month) ? month : null;

    private static WriteResult<ExperienceDto>? Gate(Experience? experience, int expectedVersion)
    {
        if (experience is null)
        {
            return new WriteResult<ExperienceDto>(WriteStatus.NotFound);
        }

        return experience.Version != expectedVersion
            ? new WriteResult<ExperienceDto>(WriteStatus.VersionConflict, Current: AdminContentMapper.ToDto(experience))
            : null;
    }

    private WriteResult<T> Log<T>(string action, Guid id, WriteResult<T> result)
    {
        LogWrite(Kind, action, id, result.Status.ToString());
        return result;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Content {Kind} {Action} {Id}: {Outcome}")]
    private partial void LogWrite(string kind, string action, Guid id, string outcome);
}

/// <summary>Skills (flow 5): create at the end, change, erase for good; no reorder in this Unit (BR7).</summary>
public sealed partial class SkillAdminService(
    ISkillAdminRepository repository,
    ContentRefresher refresher,
    ILogger<SkillAdminService> logger)
{
    public const string Kind = "skill";

    public async Task<AdminPage<SkillDto>> ListAsync(int page, CancellationToken cancellationToken)
    {
        var result = await repository.ListAsync(page, cancellationToken);
        return new AdminPage<SkillDto>(result.Items.Select(AdminContentMapper.ToDto).ToList(), result.Page, result.PageSize, result.Total);
    }

    public async Task<WriteResult<SkillDto>> CreateAsync(SkillRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var draft = new SkillDraft(AdminContentMapper.ToText(request.Name), AdminContentMapper.ToText(request.Group), 0);
        var issues = Skill.Validate(draft);
        if (issues.Count > 0)
        {
            return Log("create", Guid.Empty, new WriteResult<SkillDto>(WriteStatus.Invalid, Errors: AdminContentSupport.ToErrors(issues)));
        }

        await using var scope = await repository.OpenAsync(null, cancellationToken);
        var skill = Skill.Create(draft with { DisplayOrder = scope.NextDisplayOrder });
        scope.Add(skill);
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        return Log("create", skill.Id, new WriteResult<SkillDto>(WriteStatus.Created, AdminContentMapper.ToDto(skill)));
    }

    public async Task<WriteResult<SkillDto>> UpdateAsync(Guid id, int expectedVersion, SkillRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("update", id, refused);
        }

        var skill = scope.Entity!;
        var issues = skill.Update(new SkillDraft(AdminContentMapper.ToText(request.Name), AdminContentMapper.ToText(request.Group), skill.DisplayOrder));
        if (issues.Count > 0)
        {
            return Log("update", id, new WriteResult<SkillDto>(WriteStatus.Invalid, Errors: AdminContentSupport.ToErrors(issues)));
        }

        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        return Log("update", id, new WriteResult<SkillDto>(WriteStatus.Ok, AdminContentMapper.ToDto(skill)));
    }

    public async Task<WriteResult<SkillDto>> DeleteAsync(Guid id, int expectedVersion, CancellationToken cancellationToken)
    {
        await using var scope = await repository.OpenAsync(id, cancellationToken);
        if (Gate(scope.Entity, expectedVersion) is { } refused)
        {
            return Log("delete", id, refused);
        }

        scope.Remove(scope.Entity!);
        await scope.CommitAsync(cancellationToken);
        await refresher.RefreshAsync(RevalidationTags.ForProfileChange(), Kind);
        return Log("delete", id, new WriteResult<SkillDto>(WriteStatus.Deleted));
    }

    private static WriteResult<SkillDto>? Gate(Skill? skill, int expectedVersion)
    {
        if (skill is null)
        {
            return new WriteResult<SkillDto>(WriteStatus.NotFound);
        }

        return skill.Version != expectedVersion
            ? new WriteResult<SkillDto>(WriteStatus.VersionConflict, Current: AdminContentMapper.ToDto(skill))
            : null;
    }

    private WriteResult<T> Log<T>(string action, Guid id, WriteResult<T> result)
    {
        LogWrite(Kind, action, id, result.Status.ToString());
        return result;
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Content {Kind} {Action} {Id}: {Outcome}")]
    private partial void LogWrite(string kind, string action, Guid id, string outcome);
}
