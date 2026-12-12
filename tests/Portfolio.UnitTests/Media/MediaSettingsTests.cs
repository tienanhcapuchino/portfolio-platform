using Portfolio.Application.Configuration;
using Portfolio.Application.Media;

namespace Portfolio.UnitTests.Media;

/// <summary>Start-up checks of the media settings (NFR6.3, NFR13.2, NFR13.4).</summary>
[Trait("Unit", "u5-media")]
public sealed class MediaSettingsTests
{
    private static Func<string, string?> Reader(Dictionary<string, string> values) =>
        key => values.GetValueOrDefault(key);

    private static Dictionary<string, string> Valid() => new()
    {
        [MediaSettings.EndpointKey] = "http://rustfs:9000/",
        [MediaSettings.AccessKeyKey] = "access-key-value",
        [MediaSettings.SecretKeyKey] = "secret-key-value",
    };

    [Fact]
    public void With_no_endpoint_the_library_is_off_outside_production_and_a_start_error_in_production()
    {
        Assert.False(MediaSettings.Load(Reader([]), isProduction: false).Enabled);

        var error = Assert.Throws<ConfigurationException>(() => MediaSettings.Load(Reader([]), isProduction: true));
        Assert.Contains("Media__Endpoint", string.Join(' ', error.Problems), StringComparison.Ordinal);
    }

    [Fact]
    public void A_valid_configuration_has_the_defaults_of_the_design()
    {
        var settings = MediaSettings.Load(Reader(Valid()), isProduction: true);

        Assert.True(settings.Enabled);
        Assert.Equal("http://rustfs:9000", settings.Endpoint);
        Assert.Equal("portfolio-media", settings.Bucket);
        Assert.Equal(1, settings.MaxConcurrentProcessing);
        Assert.Equal(2L * 1024 * 1024 * 1024, settings.QuotaBytes);
        Assert.Equal(40_000_000, settings.MaxPixels);
        Assert.True(settings.OrphanCleanupEnabled);
    }

    [Fact]
    public void Missing_keys_and_bad_values_are_named_by_variable_and_never_by_value()
    {
        var values = Valid();
        values.Remove(MediaSettings.SecretKeyKey);
        values[MediaSettings.EndpointKey] = "ftp://secret-host-text";
        values[MediaSettings.MaxConcurrentProcessingKey] = "9";
        values[MediaSettings.BucketKey] = "Bad_Bucket";

        var error = Assert.Throws<ConfigurationException>(() => MediaSettings.Load(Reader(values), isProduction: false));
        var text = string.Join(' ', error.Problems);

        Assert.Contains("Media__SecretKey", text, StringComparison.Ordinal);
        Assert.Contains("Media__Endpoint", text, StringComparison.Ordinal);
        Assert.Contains("Media__MaxConcurrentProcessing", text, StringComparison.Ordinal);
        Assert.Contains("Media__Bucket", text, StringComparison.Ordinal);
        Assert.DoesNotContain("secret-host-text", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Bad_Bucket", text, StringComparison.Ordinal);
    }

    [Fact]
    public void The_keys_are_hidden_when_the_settings_are_printed()
    {
        var settings = MediaSettings.Load(Reader(Valid()), isProduction: false);

        var text = settings.ToString();

        Assert.DoesNotContain("access-key-value", text, StringComparison.Ordinal);
        Assert.DoesNotContain("secret-key-value", text, StringComparison.Ordinal);
    }

    [Fact]
    public void The_optional_numbers_and_the_cleanup_switch_can_be_set()
    {
        var values = Valid();
        values[MediaSettings.MaxConcurrentProcessingKey] = "2";
        values[MediaSettings.MaxPixelsKey] = "25000000";
        values[MediaSettings.QuotaBytesKey] = "1000";
        values[MediaSettings.OrphanCleanupEnabledKey] = "false";

        var settings = MediaSettings.Load(Reader(values), isProduction: false);

        Assert.Equal(2, settings.MaxConcurrentProcessing);
        Assert.Equal(25_000_000, settings.MaxPixels);
        Assert.Equal(1000, settings.QuotaBytes);
        Assert.False(settings.OrphanCleanupEnabled);
    }
}
