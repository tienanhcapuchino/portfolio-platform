using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Portfolio.Domain.Content;

namespace Portfolio.Application.Cv;

/// <summary>
/// A SHA-256 of everything the PDF is made from, counts and order included, so editing, deleting
/// or reordering an entry all change it (PD4). It does not use <c>updated_at</c>.
/// </summary>
public static class CvContentFingerprint
{
    public static string Compute(CvData data)
    {
        ArgumentNullException.ThrowIfNull(data);

        var canonical = new StringBuilder();
        Field(canonical, CvLanguages.Code(data.Language));
        Field(canonical, data.FullName);
        Field(canonical, data.Headline);
        Field(canonical, data.AvailabilityLine);
        Field(canonical, data.Summary);
        Layout(canonical, data.Settings);
        Count(canonical, data.Links.Count);
        foreach (var link in data.Links)
        {
            Field(canonical, link.Kind.ToString());
            Field(canonical, link.Label);
            Field(canonical, link.Url);
        }

        Experiences(canonical, data.Work);
        Experiences(canonical, data.Education);

        Count(canonical, data.SkillGroups.Count);
        foreach (var group in data.SkillGroups)
        {
            Field(canonical, group.Group);
            Count(canonical, group.Skills.Count);
            foreach (var skill in group.Skills)
            {
                Field(canonical, skill);
            }
        }

        Count(canonical, data.ProjectList.Count);
        foreach (var project in data.ProjectList)
        {
            Field(canonical, project.Title);
            Field(canonical, project.Summary);
            Field(canonical, project.Url);
            if (project.Facts is not null)
            {
                Field(canonical, "facts");
                Field(canonical, project.Facts);
            }

            Count(canonical, project.Highlights.Count);
            foreach (var highlight in project.Highlights)
            {
                Field(canonical, highlight);
            }

            Count(canonical, project.Tags.Count);
            foreach (var tag in project.Tags)
            {
                Field(canonical, tag);
            }
        }

        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(canonical.ToString())));
    }

    private static void Layout(StringBuilder canonical, CvLayout layout)
    {
        Field(canonical, layout.Template.ToString());
        Field(canonical, layout.Colors.Heading);
        Field(canonical, layout.Colors.Body);
        Field(canonical, layout.Colors.Secondary);
        Field(canonical, layout.Colors.Link);
        Field(canonical, layout.Colors.Divider);
        Count(canonical, layout.Sections.Count);
        foreach (var section in layout.Sections)
        {
            Field(canonical, section.Id.ToString());
            Field(canonical, section.Visible ? "shown" : "hidden");
        }

        Field(canonical, layout.ProjectMode.ToString());
        Count(canonical, layout.ProjectIds.Count);
        foreach (var id in layout.ProjectIds)
        {
            Field(canonical, id.ToString());
        }

        Field(canonical, layout.IncludeFreelance ? "freelance" : "work");
    }

    private static void Experiences(StringBuilder canonical, IReadOnlyList<CvExperience> items)
    {
        Count(canonical, items.Count);
        foreach (var item in items)
        {
            Field(canonical, item.Organization);
            Field(canonical, item.Role);
            Field(canonical, item.StartMonth.ToString("yyyy-MM", CultureInfo.InvariantCulture));
            Field(canonical, item.EndMonth?.ToString("yyyy-MM", CultureInfo.InvariantCulture));
            Field(canonical, item.Description);
            if (item.HideDates)
            {
                // Only a hidden entry adds this, so the fingerprint of every CV made before the option stays as it was.
                Field(canonical, "hide-dates");
            }

            Count(canonical, item.Achievements.Count);
            foreach (var achievement in item.Achievements)
            {
                Field(canonical, achievement);
            }
        }
    }

    // Each field is length prefixed, so two different lists can never give the same text; null
    // and empty differ.
    private static void Field(StringBuilder canonical, string? value) =>
        canonical.Append(value is null ? "~" : value.Length.ToString(CultureInfo.InvariantCulture) + ":" + value).Append('|');

    private static void Count(StringBuilder canonical, int count) =>
        canonical.Append('#').Append(count.ToString(CultureInfo.InvariantCulture)).Append('|');
}
