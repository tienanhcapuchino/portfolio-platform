using Portfolio.Application.Admin;
using Portfolio.Application.Configuration;

namespace Portfolio.UnitTests.Admin.Application;

[Trait("Unit", "u4-admin-shell")]
public sealed class TurnstileSettingsTests
{
    // Marker values: not secrets, only text that must never show up in a message.
    private const string RealLookingSecret = "0x4-marker-secret-value-9981";
    private const string SiteKey = "0x4-marker-site-key";

    private readonly Dictionary<string, string> _values = new()
    {
        [TurnstileSettings.SecretKeyKey] = RealLookingSecret,
        [TurnstileSettings.SiteKeyKey] = SiteKey,
    };

    private TurnstileSettings Load(bool isDevelopment = false, bool allowsTestKeys = false, bool adminLoginEnabled = true) =>
        TurnstileSettings.Load(key => _values.GetValueOrDefault(key), isDevelopment, allowsTestKeys, adminLoginEnabled);

    [Fact]
    public void Nothing_configured_defaults_to_enabled_without_keys()
    {
        _values.Clear();

        var settings = Load(isDevelopment: true);

        Assert.True(settings.Enabled);
        Assert.Null(settings.SecretKey);
        Assert.Null(settings.SiteKey);
        Assert.Null(settings.ExpectedHostname);
    }

    [Fact]
    public void Valid_production_values_are_read_and_trimmed()
    {
        _values[TurnstileSettings.ExpectedHostnameKey] = "  admin.example.test ";

        var settings = Load();

        Assert.True(settings.Enabled);
        Assert.Equal(RealLookingSecret, settings.SecretKey);
        Assert.Equal(SiteKey, settings.SiteKey);
        Assert.Equal("admin.example.test", settings.ExpectedHostname);
    }

    [Theory]
    [InlineData(TurnstileSettings.SecretKeyKey, "Turnstile__SecretKey")]
    [InlineData(TurnstileSettings.SiteKeyKey, "Turnstile__SiteKey")]
    public void A_missing_key_fails_the_start_outside_development(string key, string variable)
    {
        _values.Remove(key);

        var error = Assert.Throws<ConfigurationException>(() => Load());

        Assert.Contains(variable, error.Message);
    }

    [Fact]
    public void A_blank_secret_counts_as_missing()
    {
        _values[TurnstileSettings.SecretKeyKey] = "   ";

        Assert.Throws<ConfigurationException>(() => Load());
    }

    [Fact]
    public void Turning_the_check_off_fails_the_start_outside_development()
    {
        _values[TurnstileSettings.EnabledKey] = "false";

        var error = Assert.Throws<ConfigurationException>(() => Load());

        Assert.Contains("Turnstile__Enabled", error.Message);
    }

    [Fact]
    public void Development_may_turn_the_check_off_or_leave_the_keys_out()
    {
        _values.Clear();
        _values[TurnstileSettings.EnabledKey] = "false";

        var settings = Load(isDevelopment: true);

        Assert.False(settings.Enabled);
    }

    [Theory]
    [InlineData("1x0000000000000000000000000000000AA")]
    [InlineData("2x0000000000000000000000000000000AA")]
    [InlineData("3x0000000000000000000000000000000AA")]
    public void A_published_test_secret_is_refused_in_production(string testSecret)
    {
        _values[TurnstileSettings.SecretKeyKey] = testSecret;

        var error = Assert.Throws<ConfigurationException>(() => Load());

        Assert.Contains("Turnstile__SecretKey", error.Message);
        Assert.DoesNotContain(testSecret, error.Message);
    }

    [Fact]
    public void A_published_test_secret_is_allowed_where_test_keys_are_allowed()
    {
        _values[TurnstileSettings.SecretKeyKey] = TurnstileSettings.PublishedTestSecretKeys[0];

        var settings = Load(allowsTestKeys: true);

        Assert.True(settings.UsesTestSecretKey);
    }

    [Fact]
    public void A_key_that_only_starts_like_a_test_key_is_not_a_test_key()
    {
        Assert.False(TurnstileSettings.IsTestSecretKey("1x0000000000000000000000000000000AAx"));
        Assert.False(TurnstileSettings.IsTestSecretKey(null));
        Assert.True(Load().UsesTestSecretKey == false);
    }

    [Fact]
    public void A_wrong_boolean_is_a_start_problem_that_names_the_variable_only()
    {
        _values[TurnstileSettings.EnabledKey] = "maybe";

        var error = Assert.Throws<ConfigurationException>(() => Load());

        Assert.Contains("Turnstile__Enabled", error.Message);
        Assert.DoesNotContain("maybe", error.Message);
    }

    [Fact]
    public void Errors_never_show_the_configured_values()
    {
        _values.Remove(TurnstileSettings.SiteKeyKey);
        _values[TurnstileSettings.EnabledKey] = "false";

        var error = Assert.Throws<ConfigurationException>(() => Load());

        Assert.DoesNotContain(RealLookingSecret, error.Message);
    }

    [Fact]
    public void No_requirement_applies_while_the_admin_login_is_off()
    {
        _values.Clear();
        _values[TurnstileSettings.EnabledKey] = "false";

        var settings = Load(adminLoginEnabled: false);

        Assert.False(settings.Enabled);
    }

    [Fact]
    public void The_text_form_never_holds_a_key()
    {
        var text = Load().ToString();

        Assert.DoesNotContain(RealLookingSecret, text);
        Assert.DoesNotContain(SiteKey, text);
    }
}
