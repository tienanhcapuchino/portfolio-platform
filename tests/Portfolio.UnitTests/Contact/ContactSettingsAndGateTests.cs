using Portfolio.Application.Configuration;
using Portfolio.Application.Contact;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class ContactSettingsTests
{
    private static ContactSettings Load(Dictionary<string, string?> values, bool production = false, bool development = false) =>
        ContactSettings.Load(key => values.GetValueOrDefault(key), production, development);

    private static Dictionary<string, string?> WithSecret(params (string Key, string Value)[] more)
    {
        var values = new Dictionary<string, string?> { ["Turnstile:SecretKey"] = "secret-placeholder" };
        foreach (var (key, value) in more)
        {
            values[key] = value;
        }

        return values;
    }

    [Fact]
    public void Nothing_configured_is_a_disabled_form_with_the_production_defaults()
    {
        var settings = Load([], production: true);

        Assert.False(settings.Enabled);
        Assert.Equal(3, settings.PermitLimit);
        Assert.Equal(TimeSpan.FromHours(1), settings.Window);
        Assert.Equal(100_000, settings.MaxTrackedClients);
        Assert.Equal(10, settings.TurnstileConcurrency);
    }

    [Fact]
    public void An_enabled_form_in_production_with_the_secret_key_starts()
    {
        var settings = Load(WithSecret(("Contact:Enabled", "true")), production: true);

        Assert.True(settings.Enabled);
    }

    [Theory]
    [InlineData("1")]
    [InlineData("4")]
    [InlineData("1000")]
    public void A_permit_limit_other_than_3_stops_production_and_names_the_variable_only(string limit)
    {
        var error = Assert.Throws<ConfigurationException>(() =>
            Load(WithSecret(("Contact:Enabled", "true"), ("Contact:PermitLimit", limit)), production: true));

        var problem = Assert.Single(error.Problems);
        Assert.Contains("Contact__PermitLimit", problem, StringComparison.Ordinal);
        Assert.DoesNotContain(limit + " ", problem, StringComparison.Ordinal);
    }

    [Fact]
    public void A_window_other_than_one_hour_stops_production()
    {
        var error = Assert.Throws<ConfigurationException>(() =>
            Load(WithSecret(("Contact:Window", "00:01:00")), production: true));

        Assert.Contains("Contact__Window", Assert.Single(error.Problems), StringComparison.Ordinal);
    }

    [Fact]
    public void Outside_production_a_higher_limit_and_a_short_window_are_allowed()
    {
        var settings = Load(WithSecret(("Contact:PermitLimit", "1000"), ("Contact:Window", "00:00:30")));

        Assert.Equal(1000, settings.PermitLimit);
        Assert.Equal(TimeSpan.FromSeconds(30), settings.Window);
    }

    [Fact]
    public void An_enabled_form_without_a_secret_key_stops_everywhere_except_development()
    {
        var enabled = new Dictionary<string, string?> { ["Contact:Enabled"] = "true" };

        var error = Assert.Throws<ConfigurationException>(() => Load(enabled, production: true));
        Assert.Contains("Turnstile__SecretKey", Assert.Single(error.Problems), StringComparison.Ordinal);
        Assert.Throws<ConfigurationException>(() => Load(enabled));
        Assert.True(Load(enabled, development: true).Enabled);
    }

    [Theory]
    [InlineData("1x0000000000000000000000000000000AA")]
    [InlineData("2x0000000000000000000000000000000AA")]
    [InlineData(" 3x0000000000000000000000000000000AA ")]
    public void A_published_test_key_stops_production_while_the_form_is_enabled(string key)
    {
        var values = new Dictionary<string, string?> { ["Contact:Enabled"] = "true", ["Turnstile:SecretKey"] = key };

        var error = Assert.Throws<ConfigurationException>(() => Load(values, production: true));

        Assert.Contains("Turnstile__SecretKey", Assert.Single(error.Problems), StringComparison.Ordinal);
        Assert.DoesNotContain(key.Trim(), error.Message, StringComparison.Ordinal);
        // Outside production (the E2E and test stacks) and while the form is off the key is accepted.
        Assert.True(Load(values).Enabled);
        values["Contact:Enabled"] = "false";
        Assert.False(Load(values, production: true).Enabled);
    }

    [Theory]
    [InlineData(null, null)]
    [InlineData("  ", null)]
    [InlineData(" public.example.test ", "public.example.test")]
    public void The_expected_hostname_of_the_form_is_its_own_optional_setting(string? configured, string? expected)
    {
        var values = new Dictionary<string, string?>
        {
            ["Contact:ExpectedHostname"] = configured,
            // The host name of the admin login is never taken over by the form.
            ["Turnstile:ExpectedHostname"] = "admin.example.test",
        };

        Assert.Equal(expected, Load(values).ExpectedHostname);
    }

    [Fact]
    public void A_disabled_form_needs_no_secret_key()
    {
        Assert.False(Load(new Dictionary<string, string?> { ["Contact:Enabled"] = "false" }, production: true).Enabled);
    }

    [Theory]
    [InlineData("Contact:Enabled", "maybe")]
    [InlineData("Contact:PermitLimit", "three")]
    [InlineData("Contact:PermitLimit", "0")]
    [InlineData("Contact:Window", "-1")]
    [InlineData("Contact:MaxTrackedClients", "0")]
    [InlineData("Contact:TurnstileConcurrency", "21")]
    public void A_value_that_cannot_be_read_stops_the_start_and_does_not_show_the_value(string key, string value)
    {
        var error = Assert.Throws<ConfigurationException>(() => Load(new Dictionary<string, string?> { [key] = value }));

        Assert.Contains(key.Replace(":", "__", StringComparison.Ordinal), Assert.Single(error.Problems), StringComparison.Ordinal);
        Assert.DoesNotContain($"= {value}", error.Message, StringComparison.Ordinal);
    }
}

[Trait("Unit", "u1-contact-api")]
public sealed class ContactTurnstileGateTests
{
    [Fact]
    public void The_gate_gives_its_places_and_then_refuses_at_once()
    {
        using var gate = new ContactTurnstileGate(2);

        using var first = gate.TryEnter();
        using var second = gate.TryEnter();
        var third = gate.TryEnter();

        Assert.NotNull(first);
        Assert.NotNull(second);
        Assert.Null(third);
    }

    [Fact]
    public void A_place_comes_back_once_when_the_lease_is_disposed_even_twice()
    {
        using var gate = new ContactTurnstileGate(1);
        var lease = gate.TryEnter();
        Assert.NotNull(lease);

        lease.Dispose();
        lease.Dispose();

        using var again = gate.TryEnter();
        Assert.NotNull(again);
        Assert.Null(gate.TryEnter());
    }

    [Fact]
    public void A_gate_needs_at_least_one_place() =>
        Assert.Throws<ArgumentOutOfRangeException>(() => new ContactTurnstileGate(0));
}
