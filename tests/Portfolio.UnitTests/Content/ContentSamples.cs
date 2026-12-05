using Portfolio.Domain.Content;

namespace Portfolio.UnitTests.Content;

/// <summary>Valid drafts; a test changes only the field it is about.</summary>
internal static class ContentSamples
{
    public static readonly DateTimeOffset Now = new(2026, 12, 5, 9, 0, 0, TimeSpan.Zero);

    public static LocalizedText Both(string vi = "Tiêu đề", string en = "Title") => new(vi, en);

    public static ProjectDraft ProjectDraft(string slug = "sample-project") =>
        new(slug, PublicationState.Published(Now.AddDays(-10)))
        {
            Title = Both(),
            Summary = Both("Tóm tắt", "Summary"),
            Body = Both("Nội dung", "Body"),
        };

    public static PostDraft PostDraft(string slug = "sample-post") =>
        new(slug, PublicationState.Published(Now.AddDays(-10)))
        {
            Title = Both(),
            Excerpt = Both("Trích đoạn", "Excerpt"),
            Body = Both("Nội dung", "Body"),
        };

    public static ExperienceDraft ExperienceDraft() =>
        new(ExperienceKind.Work, Both("Công ty", "Company"), Both("Kỹ sư", "Engineer"), new DateOnly(2020, 3, 1), 0);

    public static ProfileDraft ProfileDraft() => new(Both("Nguyễn Văn A", "Nguyen Van A"));

    public static string Text(int length) => new('a', length);
}
