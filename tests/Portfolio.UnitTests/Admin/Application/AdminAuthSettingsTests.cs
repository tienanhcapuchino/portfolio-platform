using Portfolio.Application.Admin;
using Portfolio.Application.Configuration;

namespace Portfolio.UnitTests.Admin.Application;

[Trait("Unit", "u1-password-login")]
public sealed class AdminAuthSettingsTests
{
    private readonly Dictionary<string, string> _values = [];

    private AdminAuthSettings Load(bool isDevelopment = false) =>
        AdminAuthSettings.Load(key => _values.GetValueOrDefault(key), isDevelopment);

    [Fact]
    public void Nothing_configured_means_the_login_is_off_with_safe_defaults()
    {
        var settings = Load();

        Assert.False(settings.Enabled);
        Assert.Null(settings.AllowedOrigin);
        Assert.Equal(210_000, settings.PasswordIterations);
        Assert.True(settings.SecureCookie);
    }

    [Fact]
    public void An_enabled_login_without_an_allowed_origin_fails_the_start_outside_development()
    {
        _values[AdminAuthSettings.EnabledKey] = "true";

        var error = Assert.Throws<ConfigurationException>(() => Load(isDevelopment: false));

        Assert.Contains("AdminAuth__AllowedOrigin", error.Message);
    }

    [Fact]
    public void Development_may_enable_the_login_without_an_allowed_origin()
    {
        _values[AdminAuthSettings.EnabledKey] = "true";

        var settings = Load(isDevelopment: true);

        Assert.True(settings.Enabled);
        Assert.Null(settings.AllowedOrigin);
    }

    [Fact]
    public void A_disabled_login_needs_no_allowed_origin()
    {
        _values[AdminAuthSettings.EnabledKey] = "false";

        Assert.Null(Load().AllowedOrigin);
    }

    [Theory]
    [InlineData("https://portfolio-admin.tienanh2709.id.vn", "https://portfolio-admin.tienanh2709.id.vn")]
    [InlineData("https://Portfolio-Admin.Example.TEST/", "https://portfolio-admin.example.test")]
    [InlineData(" http://admin.localhost:8081 ", "http://admin.localhost:8081")]
    public void An_allowed_origin_is_kept_in_the_form_a_browser_sends(string configured, string expected)
    {
        _values[AdminAuthSettings.EnabledKey] = "true";
        _values[AdminAuthSettings.AllowedOriginKey] = configured;

        Assert.Equal(expected, Load().AllowedOrigin);
    }

    [Theory]
    [InlineData("portfolio-admin.example.test")]
    [InlineData("ftp://admin.example.test")]
    [InlineData("https://admin.example.test/login")]
    [InlineData("https://user@admin.example.test")]
    public void An_allowed_origin_that_is_not_an_origin_fails_the_start(string configured)
    {
        _values[AdminAuthSettings.AllowedOriginKey] = configured;

        var error = Assert.Throws<ConfigurationException>(() => Load());

        Assert.Contains("AdminAuth__AllowedOrigin", error.Message);
    }

    [Theory]
    [InlineData("209999")]
    [InlineData("5000001")]
    [InlineData("0")]
    [InlineData("-5")]
    [InlineData("many")]
    public void Rounds_outside_the_range_fail_the_start_in_every_environment(string rounds)
    {
        _values[AdminAuthSettings.PasswordIterationsKey] = rounds;

        Assert.Throws<ConfigurationException>(() => Load(isDevelopment: true));
        Assert.Throws<ConfigurationException>(() => Load(isDevelopment: false));
    }

    [Theory]
    [InlineData("210000")]
    [InlineData("600000")]
    [InlineData("5000000")]
    public void Rounds_inside_the_range_are_accepted(string rounds)
    {
        _values[AdminAuthSettings.PasswordIterationsKey] = rounds;

        Assert.Equal(int.Parse(rounds, System.Globalization.CultureInfo.InvariantCulture), Load().PasswordIterations);
    }

    [Fact]
    public void A_value_that_is_not_true_or_false_fails_the_start_without_printing_it()
    {
        _values[AdminAuthSettings.SecureCookieKey] = "maybe-secret-text";

        var error = Assert.Throws<ConfigurationException>(() => Load());

        Assert.Contains("AdminAuth__SecureCookie", error.Message);
        Assert.DoesNotContain("maybe-secret-text", error.ToString());
    }

    [Fact]
    public void The_command_reads_only_the_rounds_and_applies_the_same_range()
    {
        _values[AdminAuthSettings.EnabledKey] = "true";
        _values[AdminAuthSettings.PasswordIterationsKey] = "300000";

        var settings = AdminAuthSettings.LoadForCommand(key => _values.GetValueOrDefault(key));

        Assert.Equal(300_000, settings.PasswordIterations);
        Assert.False(settings.Enabled);

        _values[AdminAuthSettings.PasswordIterationsKey] = "1000";
        Assert.Throws<ConfigurationException>(() => AdminAuthSettings.LoadForCommand(key => _values.GetValueOrDefault(key)));
    }
}
