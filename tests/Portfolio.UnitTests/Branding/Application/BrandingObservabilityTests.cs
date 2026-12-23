using System.Net;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Branding;
using Portfolio.Application.Configuration;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Revalidation;
using Portfolio.Domain.Branding;
using Portfolio.Infrastructure.Revalidation;
using Portfolio.UnitTests.Media;

namespace Portfolio.UnitTests.Branding.Application;

/// <summary>
/// What the log of the branding save and of the call to the web holds (NFR23.13, NFR22.15, NFR2.11): the fixed facts of what happened,
/// and never a text a person typed.
/// </summary>
[Trait("Unit", "u11-site-branding")]
public sealed class BrandingObservabilityTests
{
    // A test constant, not a secret of any environment.
    private const string FakeSharedValue = "fake-shared-value-for-the-log-check";

    private readonly FakeBrandingRepository _repository = new();
    private readonly RecordingNotifier _notifier = new();
    private readonly ListLogger<BrandingService> _log = new();

    private BrandingService Service() =>
        new(_repository, new ContentRefresher(_notifier, NullLogger<ContentRefresher>.Instance), _log);

    private static BrandingSettingsRequest Request(string? siteName = null, string? copyright = null, string? publicTheme = ThemeIds.Workshop) =>
        new(siteName, copyright, LogoDisplayModes.BesideName, publicTheme, ThemeIds.Workshop, null, null, null, null);

    private static string[] Messages(ListLogger<BrandingService> log) => log.Entries.Select(entry => entry.Message).ToArray();

    [Fact]
    public async Task A_save_that_works_logs_the_versions_before_and_after_the_groups_and_the_time_at_information_level()
    {
        await Service().SaveAsync(0, Request("Name", publicTheme: ThemeIds.Blueprint), CancellationToken.None);
        await Service().SaveAsync(1, Request("Other name", publicTheme: ThemeIds.Blueprint), CancellationToken.None);

        var (level, first) = _log.Entries[0];
        Assert.Equal(LogLevel.Information, level);
        Assert.Contains("Branding save: Ok", first, StringComparison.Ordinal);
        Assert.Contains("version 0 to 1", first, StringComparison.Ordinal);
        Assert.Contains("groups theme,text", first, StringComparison.Ordinal);
        Assert.Matches(@" ms$", first);
        Assert.Contains("version 1 to 2", _log.Entries[1].Message, StringComparison.Ordinal);
        Assert.Contains("groups text,", _log.Entries[1].Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_save_that_fails_keeps_the_stored_version_on_both_sides_and_names_no_group()
    {
        await Service().SaveAsync(0, Request("Stored"), CancellationToken.None);
        _log.Entries.Clear();

        await Service().SaveAsync(5, Request("Mine"), CancellationToken.None);
        await Service().SaveAsync(1, Request(publicTheme: "nope"), CancellationToken.None);

        Assert.Contains("VersionConflict, version 1 to 1, groups , errors ,", _log.Entries[0].Message, StringComparison.Ordinal);
        Assert.Contains("Invalid, version 1 to 1, groups , errors publicTheme:invalid_theme,", _log.Entries[1].Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_refusal_logs_the_field_and_the_code_of_each_error_at_information_level_and_never_what_was_typed()
    {
        await Service().SaveAsync(
            0,
            Request("Typed Site Name Secret", "Typed {nope} Copyright Secret", "Typed-Theme-Secret"),
            CancellationToken.None);

        var (level, message) = Assert.Single(_log.Entries);
        Assert.Equal(LogLevel.Information, level);
        Assert.Contains("errors publicTheme:invalid_theme,copyrightText:unknown_placeholder", message, StringComparison.Ordinal);
        Assert.DoesNotContain("Secret", message, StringComparison.Ordinal);
        Assert.DoesNotContain("{nope}", message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task The_time_taken_is_a_number_that_is_not_negative()
    {
        await Service().SaveAsync(0, Request("Name"), CancellationToken.None);

        var message = Assert.Single(Messages(_log));
        var start = message.LastIndexOf(", ", StringComparison.Ordinal) + 2;
        var text = message[start..^" ms".Length];

        // The message is formatted in the culture of the machine, so it is read back in the same one.
        Assert.True(double.TryParse(text, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.CurrentCulture, out var milliseconds), text);
        Assert.True(milliseconds >= 0);
    }

    private static (HttpRevalidationNotifier Notifier, ListLogger<HttpRevalidationNotifier> Log) Notifier(Func<int, HttpResponseMessage> respond)
    {
        var log = new ListLogger<HttpRevalidationNotifier>();
        var notifier = new HttpRevalidationNotifier(
            new HttpClient(new StubHandler(respond)),
            new RevalidationSettings(new Uri("http://web:3000/internal/revalidate"), FakeSharedValue),
            new FakeTimeProvider(new DateTimeOffset(2026, 12, 18, 0, 0, 0, TimeSpan.Zero)),
            log,
            TimeSpan.FromSeconds(2),
            _ => Task.CompletedTask);
        return (notifier, log);
    }

    private sealed class StubHandler(Func<int, HttpResponseMessage> respond) : HttpMessageHandler
    {
        private int _calls;

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(respond(Interlocked.Increment(ref _calls)));
    }

    [Fact]
    public async Task A_refresh_that_works_at_the_first_try_logs_the_branding_tag_and_one_try_at_information_level()
    {
        var (notifier, log) = Notifier(_ => new HttpResponseMessage(HttpStatusCode.NoContent));

        await notifier.NotifyAsync(new RevalidationRequest(tags: [RevalidationTags.Branding]));
        await notifier.WaitForPendingAsync();

        var (level, message) = Assert.Single(log.Entries);
        Assert.Equal(LogLevel.Information, level);
        Assert.Contains("tags branding", message, StringComparison.Ordinal);
        Assert.Contains("after 1 tries", message, StringComparison.Ordinal);
        Assert.DoesNotContain(FakeSharedValue, message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_refresh_that_works_at_the_third_try_logs_three_tries_and_no_warning()
    {
        var (notifier, log) = Notifier(number => new HttpResponseMessage(number < 3 ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.NoContent));

        await notifier.NotifyAsync(new RevalidationRequest(tags: [RevalidationTags.Branding]));
        await notifier.WaitForPendingAsync();

        var (level, message) = Assert.Single(log.Entries);
        Assert.Equal(LogLevel.Information, level);
        Assert.Contains("after 3 tries", message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_refresh_that_fails_three_times_warns_once_with_the_branding_tag_and_no_secret()
    {
        var (notifier, log) = Notifier(_ => new HttpResponseMessage(HttpStatusCode.ServiceUnavailable));

        await notifier.NotifyAsync(new RevalidationRequest(tags: [RevalidationTags.Branding]));
        await notifier.WaitForPendingAsync();

        var (level, message) = Assert.Single(log.Entries);
        Assert.Equal(LogLevel.Warning, level);
        Assert.Contains("tags branding", message, StringComparison.Ordinal);
        Assert.Contains("503", message, StringComparison.Ordinal);
        Assert.DoesNotContain(FakeSharedValue, message, StringComparison.Ordinal);
    }
}
