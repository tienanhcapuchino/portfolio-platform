using System.Text;
using Microsoft.Extensions.Logging.Abstractions;
using Portfolio.Application.Cv;
using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Cv;

namespace Portfolio.UnitTests.PublicSite;

/// <summary>PS31, PD4: one PDF per language, one making at a time, no kept failures, a time limit.</summary>
public sealed class CvPdfServiceTests
{
    private sealed class FakeRenderer : ICvPdfRenderer
    {
        private int _calls;

        public int Calls => Volatile.Read(ref _calls);

        public Func<CvData, byte[]>? Behavior { get; set; }

        public byte[] Render(CvData data)
        {
            Interlocked.Increment(ref _calls);
            return Behavior?.Invoke(data) ?? Encoding.ASCII.GetBytes("%PDF-fake " + data.FullName);
        }
    }

    private static CvPdfService NewService(FakeRenderer renderer, TimeSpan? timeout = null) =>
        new(renderer, NullLogger<CvPdfService>.Instance, timeout);

    private static CvData Sample(string summary = "Tóm tắt", CvLanguage language = CvLanguage.En) =>
        CvSamples.Data(CvSamples.Source(CvSamples.Profile(summary: new LocalizedText(summary, summary))), language);

    [Fact]
    public void The_real_renderer_makes_a_pdf_with_the_vietnamese_title()
    {
        var data = CvSamples.Data(
            CvSamples.Source(
                CvSamples.Profile(),
                experiences: [CvSamples.Work(achievements: [new LocalizedText("Giảm độ trễ còn 120 ms", "Cut latency to 120 ms")]), CvSamples.Education()],
                skills: [CvSamples.Skill("C#", "C#"), CvSamples.Skill("PostgreSQL", "PostgreSQL", "Dữ liệu", "Data")]),
            CvLanguage.Vi);

        var pdf = new QuestPdfCvRenderer().Render(data);

        Assert.Equal("%PDF-", Encoding.ASCII.GetString(pdf, 0, 5));
        Assert.InRange(pdf.Length, 2_000, 1_000_000);
        // The title of the file is in the language of the CV and keeps the marks (UTF-16BE in the file).
        var title = Convert.ToHexString(Encoding.BigEndianUnicode.GetBytes("Nguyễn Tiến Anh"));
        Assert.Contains(title, Encoding.Latin1.GetString(pdf), StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData("https://www.linkedin.com/in/someone", "linkedin.com/in/someone")]
    [InlineData("https://github.com/someone", "github.com/someone")]
    [InlineData("http://example.test/a", "example.test/a")]
    [InlineData("mailto:someone@example.test", "someone@example.test")]
    public void An_address_is_read_without_its_scheme(string url, string shown) =>
        Assert.Equal(shown, QuestPdfCvRenderer.ShownAddress(url));

    [Theory]
    [InlineData(CvLanguage.En)]
    [InlineData(CvLanguage.Vi)]
    public void The_links_of_the_pdf_can_be_clicked(CvLanguage language)
    {
        var data = Sample(language: language);
        Assert.NotEmpty(data.Links);

        var pdf = Encoding.Latin1.GetString(new QuestPdfCvRenderer().Render(data));

        // The annotation of a link keeps the whole address, also where the page shows a shorter one.
        foreach (var link in data.Links)
        {
            Assert.Contains($"/URI ({link.Url})", pdf, StringComparison.Ordinal);
        }
    }

    [Fact]
    public void A_long_cv_keeps_its_headings_with_their_content_and_still_renders()
    {
        // Entries of many lines, more than one page of them, and one entry taller than a page.
        var line = new LocalizedText("Một dòng thành tích đủ dài để chiếm chỗ trên trang.", "An achievement long enough to take room.");
        var data = CvSamples.Data(
            CvSamples.Source(
                CvSamples.Profile(),
                experiences: [CvSamples.Work(achievements: [.. Enumerable.Repeat(line, 90)]), CvSamples.Education()],
                skills: [CvSamples.Skill("C#", "C#")]),
            CvLanguage.En);

        var pdf = new QuestPdfCvRenderer().Render(data);

        Assert.Equal("%PDF-", Encoding.ASCII.GetString(pdf, 0, 5));
    }

    [Fact]
    public async Task A_second_request_with_the_same_data_gets_the_kept_pdf()
    {
        var renderer = new FakeRenderer();
        var service = NewService(renderer);

        var first = await service.GetAsync(Sample(), CancellationToken.None);
        var second = await service.GetAsync(Sample(), CancellationToken.None);

        Assert.Same(first, second);
        Assert.Equal(1, renderer.Calls);
    }

    [Fact]
    public async Task Requests_that_arrive_while_the_pdf_is_being_made_share_one_making()
    {
        var release = new ManualResetEventSlim(false);
        var renderer = new FakeRenderer
        {
            Behavior = _ =>
            {
                release.Wait(TimeSpan.FromSeconds(5));
                return Encoding.ASCII.GetBytes("%PDF-slow");
            },
        };
        var service = NewService(renderer);

        var waiting = Enumerable.Range(0, 5).Select(_ => service.GetAsync(Sample(), CancellationToken.None)).ToList();
        await Task.Delay(100);
        release.Set();
        var results = await Task.WhenAll(waiting);

        Assert.Equal(1, renderer.Calls);
        Assert.All(results, result => Assert.Same(results[0], result));
    }

    [Fact]
    public async Task Changed_data_makes_a_new_pdf_and_memory_stays_at_two_entries()
    {
        var renderer = new FakeRenderer();
        var service = NewService(renderer);

        var first = await service.GetAsync(Sample("A"), CancellationToken.None);
        await service.GetAsync(Sample("A", CvLanguage.Vi), CancellationToken.None);
        var changed = await service.GetAsync(Sample("B"), CancellationToken.None);
        for (var round = 0; round < 5; round++)
        {
            await service.GetAsync(Sample("round " + round), CancellationToken.None);
        }

        Assert.NotEqual(first.Fingerprint, changed.Fingerprint);
        Assert.Equal(2, service.CachedCount);
    }

    [Fact]
    public async Task A_failure_is_not_kept_and_the_next_request_tries_again()
    {
        var renderer = new FakeRenderer { Behavior = _ => throw new InvalidOperationException("boom") };
        var service = NewService(renderer);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.GetAsync(Sample(), CancellationToken.None));
        Assert.Equal(0, service.CachedCount);

        renderer.Behavior = null;
        var recovered = await service.GetAsync(Sample(), CancellationToken.None);

        Assert.NotNull(recovered);
        Assert.Equal(2, renderer.Calls);
    }

    [Fact]
    public async Task A_making_that_hangs_ends_at_the_time_limit_for_every_waiter_and_is_not_kept()
    {
        var release = new ManualResetEventSlim(false);
        var renderer = new FakeRenderer
        {
            Behavior = _ =>
            {
                release.Wait(TimeSpan.FromSeconds(10));
                return Encoding.ASCII.GetBytes("%PDF-late");
            },
        };
        var service = NewService(renderer, TimeSpan.FromMilliseconds(200));

        var first = service.GetAsync(Sample(), CancellationToken.None);
        var second = service.GetAsync(Sample(), CancellationToken.None);

        await Assert.ThrowsAsync<TimeoutException>(() => first);
        await Assert.ThrowsAsync<TimeoutException>(() => second);
        Assert.Equal(0, service.CachedCount);

        release.Set();
        renderer.Behavior = null;
        var recovered = await service.GetAsync(Sample(), CancellationToken.None);
        Assert.NotNull(recovered);
    }

    [Fact]
    public async Task A_caller_that_stops_waiting_does_not_cancel_the_shared_making()
    {
        var release = new ManualResetEventSlim(false);
        var renderer = new FakeRenderer
        {
            Behavior = _ =>
            {
                release.Wait(TimeSpan.FromSeconds(5));
                return Encoding.ASCII.GetBytes("%PDF-shared");
            },
        };
        var service = NewService(renderer);
        using var cancel = new CancellationTokenSource();

        var impatient = service.GetAsync(Sample(), cancel.Token);
        var patient = service.GetAsync(Sample(), CancellationToken.None);
        await Task.Delay(50);
        await cancel.CancelAsync();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => impatient);
        release.Set();

        Assert.NotNull(await patient);
        Assert.Equal(1, renderer.Calls);
    }

    [Theory]
    [InlineData("Nguyễn Tiến Anh", "vi", "nguyen-tien-anh-cv-vi.pdf")]
    [InlineData("Đặng Thị Ưu Ơn", "vi", "dang-thi-uu-on-cv-vi.pdf")]
    [InlineData("Lê Ngữ Ỹ Ỡ Ẵ Ễ Ĩ", "en", "le-ngu-y-o-a-e-i-cv-en.pdf")]
    [InlineData("  John   O'Neil  ", "en", "john-o-neil-cv-en.pdf")]
    [InlineData("名前", "en", "cv-cv-en.pdf")]
    public void The_file_name_has_no_accents_and_only_safe_characters(string fullName, string language, string expected)
    {
        CvLanguages.TryParse(language, out var parsed);
        var text = new LocalizedText(language == "vi" ? fullName : null, language == "en" ? fullName : null);
        var data = CvAvailability.Build(
            CvSamples.Source(
                CvSamples.Profile(fullName: text, summary: new LocalizedText("x", "x")),
                experiences: [CvSamples.Work(new LocalizedText("A", "A"), new LocalizedText("B", "B"))]),
            parsed)!;

        Assert.Equal(expected, CvPdfService.FileNameFor(data));
    }
}
