using Portfolio.Application.Admin;
using Portfolio.Application.Configuration;
using Portfolio.Application.Errors;

namespace Portfolio.UnitTests.Admin.Application;

[Trait("Unit", "u3-lockout-limits")]
public sealed class AdminLockoutSettingsTests
{
    // 32 bytes counting up: valid for the tests and not a secret.
    private static readonly string ValidKey = Convert.ToBase64String(Enumerable.Range(1, 32).Select(value => (byte)value).ToArray());

    private readonly Dictionary<string, string> _values = new()
    {
        [AdminAuthSettings.EnabledKey] = "true",
        [AdminAuthSettings.AllowedOriginKey] = "https://admin.example.test",
        [AdminAuthSettings.EncryptionKeyKey] = ValidKey,
    };

    private AdminAuthSettings Load() => AdminAuthSettings.Load(key => _values.GetValueOrDefault(key), isDevelopment: false);

    [Fact]
    public void Missing_values_mean_five_attempts_and_sixty_minutes()
    {
        var settings = Load();

        Assert.Equal(5, settings.MaxFailedAttempts);
        Assert.Equal(TimeSpan.FromMinutes(60), settings.LockDuration);
    }

    [Fact]
    public void Valid_values_are_read()
    {
        _values[AdminAuthSettings.MaxFailedAttemptsKey] = "3";
        _values[AdminAuthSettings.LockDurationKey] = "00:01:00";

        var settings = Load();

        Assert.Equal(3, settings.MaxFailedAttempts);
        Assert.Equal(TimeSpan.FromMinutes(1), settings.LockDuration);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("21")]
    [InlineData("-1")]
    [InlineData("five")]
    public void An_attempt_limit_outside_one_to_twenty_fails_the_start(string value)
    {
        _values[AdminAuthSettings.MaxFailedAttemptsKey] = value;

        var error = Assert.Throws<ConfigurationException>(Load);

        Assert.Contains("AdminAuth__MaxFailedAttempts", error.Message);
        Assert.DoesNotContain("five", error.Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("00:00:59")]
    [InlineData("1.00:00:01")]
    [InlineData("soon")]
    public void A_lock_duration_outside_one_minute_to_twenty_four_hours_fails_the_start(string value)
    {
        _values[AdminAuthSettings.LockDurationKey] = value;

        var error = Assert.Throws<ConfigurationException>(Load);

        Assert.Contains("AdminAuth__LockDuration", error.Message);
    }

    [Theory]
    [InlineData("1")]
    [InlineData("20")]
    public void The_limits_of_the_attempt_range_are_accepted(string value)
    {
        _values[AdminAuthSettings.MaxFailedAttemptsKey] = value;

        Assert.Equal(int.Parse(value, System.Globalization.CultureInfo.InvariantCulture), Load().MaxFailedAttempts);
    }

    [Fact]
    public void While_the_login_is_off_the_two_values_are_not_read()
    {
        _values[AdminAuthSettings.EnabledKey] = "false";
        _values[AdminAuthSettings.MaxFailedAttemptsKey] = "999";
        _values[AdminAuthSettings.LockDurationKey] = "nonsense";

        var settings = Load();

        Assert.Equal(5, settings.MaxFailedAttempts);
        Assert.Equal(TimeSpan.FromMinutes(60), settings.LockDuration);
    }

    [Fact]
    public void The_disabled_settings_carry_the_defaults()
    {
        Assert.Equal(5, AdminAuthSettings.Disabled.MaxFailedAttempts);
        Assert.Equal(TimeSpan.FromMinutes(60), AdminAuthSettings.Disabled.LockDuration);
    }

    [Fact]
    public void A_423_framework_status_maps_to_account_locked()
    {
        Assert.Equal(ErrorCodes.AccountLocked, ErrorMap.CodeForFrameworkStatus(423));
    }
}
