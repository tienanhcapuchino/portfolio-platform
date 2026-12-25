using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Media;
using Portfolio.Domain.Content;
using Portfolio.Domain.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Infrastructure.Content.Seeding.DesignMock;

/// <summary>What a run of the design mock wrote.</summary>
public sealed record DesignMockResult(int Projects, int Experiences, int Skills, int Images, int ImagesMissing);

/// <summary>
/// Makes the content of a development database equal to the design mock (U15, v7), in one transaction. The profile, the experiences, the
/// skills and the projects of the database are replaced by those of the mock, so the site reads the same words as the prototype and a
/// second run changes nothing. Posts, messages and the admin account stay as they are. It does not decide where it may run: the
/// command that calls it refuses every environment but Development.
/// </summary>
public static class DesignMockSeeder
{
    /// <param name="imageFolder">The folder with the images of the prototype (<c>*.webp</c>); an image that is not there is left out.</param>
    /// <param name="store">The media store; null leaves the images out.</param>
    public static async Task<DesignMockResult> SeedAsync(
        PortfolioDbContext db,
        DesignMockSet set,
        string? imageFolder,
        IMediaStore? store,
        IImageProcessor? processor,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(set);

        // The mock has to be a valid content: the rules of the admin apply to it as well.
        var issues = set.Projects
            .SelectMany(project => FlowScenarioRules.Validate(project.FlowScenario).Concat(ProjectShowcase.Validate(project.Showcase, "showcase")).Select(issue => $"{project.Slug}: {issue.Field} {issue.Code}"))
            .Concat(ProfileShowcase.Validate(set.Profile.Showcase, "showcase").Select(issue => $"profile: {issue.Field} {issue.Code}"))
            .ToList();
        if (issues.Count > 0)
        {
            throw new InvalidOperationException("The design mock breaks a rule of the content: " + string.Join("; ", issues));
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        // Usages and the rows they belong to go first: an image of an earlier run cannot be replaced while they point at it.
        await db.MediaUsages.Where(usage => usage.UsedByKind == MediaUsageKinds.Project || usage.UsedByKind == MediaUsageKinds.Profile).ExecuteDeleteAsync(cancellationToken);
        await db.Projects.IgnoreQueryFilters().ExecuteDeleteAsync(cancellationToken);
        await db.Experiences.ExecuteDeleteAsync(cancellationToken);
        await db.Skills.ExecuteDeleteAsync(cancellationToken);
        await db.Profiles.ExecuteDeleteAsync(cancellationToken);

        var images = 0;
        var missing = 0;
        if (store is not null && processor is not null && imageFolder is not null)
        {
            foreach (var image in set.Images)
            {
                var path = Path.Combine(imageFolder, image.FileName);
                if (!File.Exists(path))
                {
                    missing++;
                    continue;
                }

                var processed = processor.Process(await File.ReadAllBytesAsync(path, cancellationToken));
                await store.PutAsync(MediaAsset.StorageKeyOf(image.Id), processed.Content, cancellationToken);
                var asset = MediaAsset.Create(image.Id, image.FileName, processed.Content.Length, processed.Width, processed.Height, now);
                asset.SetAlt(image.AltVi, image.AltEn);
                if (await db.MediaAssets.AnyAsync(item => item.Id == image.Id, cancellationToken))
                {
                    await db.MediaAssets.Where(item => item.Id == image.Id).ExecuteDeleteAsync(cancellationToken);
                }

                db.MediaAssets.Add(asset);
                images++;
            }

            await db.SaveChangesAsync(cancellationToken);
        }
        else if (store is null)
        {
            // No media store on this machine: the library gets the rows of the images and not their files, so the pages draw their photo
            // boxes. The files are answered by the design parity run with a stand-in picture of the same size. Development only.
            foreach (var image in set.Images)
            {
                if (await db.MediaAssets.AnyAsync(item => item.Id == image.Id, cancellationToken))
                {
                    await db.MediaAssets.Where(item => item.Id == image.Id).ExecuteDeleteAsync(cancellationToken);
                }

                var asset = MediaAsset.Create(image.Id, image.FileName, 4096, 1200, 800, now);
                asset.SetAlt(image.AltVi, image.AltEn);
                db.MediaAssets.Add(asset);
            }

            await db.SaveChangesAsync(cancellationToken);
            missing = set.Images.Count;
        }
        else
        {
            missing = set.Images.Count;
        }

        var present = (await db.MediaAssets.Where(item => set.Images.Select(image => image.Id).Contains(item.Id)).Select(item => item.Id).ToListAsync(cancellationToken)).ToHashSet();

        var profileDraft = set.Profile with { AvatarMediaId = set.Profile.AvatarMediaId is { } avatar && present.Contains(avatar) ? avatar : null };
        var profile = Profile.Create(profileDraft);
        db.Profiles.Add(profile);
        // A cover that is not in the media library would break the foreign key: that project shows its picture instead.
        foreach (var project in set.Projects.Where(project => project.CoverMediaId is { } cover && !present.Contains(cover)))
        {
            project.SetCover(null);
        }

        db.Experiences.AddRange(set.Experiences);
        db.Skills.AddRange(set.Skills);
        db.Projects.AddRange(set.Projects);
        await db.SaveChangesAsync(cancellationToken);

        // The covers that are in the library are tied to their project.
        foreach (var project in set.Projects.Where(project => project.CoverMediaId is not null))
        {
            db.MediaUsages.Add(MediaUsage.Create(project.CoverMediaId!.Value, MediaUsageKinds.Project, project.Id, MediaUsageRoles.Cover));
        }

        if (profile.AvatarMediaId is { } avatarId)
        {
            db.MediaUsages.Add(MediaUsage.Create(avatarId, MediaUsageKinds.Profile, profile.Id, MediaUsageRoles.Avatar));
        }

        var settings = await db.SiteSettings.SingleOrDefaultAsync(cancellationToken);
        if (settings is not null)
        {
            settings.Update(settings.ToDraft() with
            {
                PublicThemeId = set.PublicThemeId,
                ClosingTitleVi = set.ClosingTitle.Vi,
                ClosingTitleEn = set.ClosingTitle.En,
                ClosingTextVi = set.ClosingText.Vi,
                ClosingTextEn = set.ClosingText.En,
            });
        }

        // The privacy policy reads as in the prototype; a database without that page keeps none.
        var privacy = await db.SitePages.SingleOrDefaultAsync(page => page.Slug == "privacy", cancellationToken);
        if (privacy is not null)
        {
            var privacyIssues = privacy.Edit(DesignMockPrivacy.Title, DesignMockPrivacy.Body);
            if (privacyIssues.Count > 0)
            {
                throw new InvalidOperationException("The privacy page of the design mock breaks a rule of the content: " + string.Join("; ", privacyIssues.Select(issue => $"{issue.Field} {issue.Code}")));
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new DesignMockResult(set.Projects.Count, set.Experiences.Count, set.Skills.Count, images, missing);
    }
}
