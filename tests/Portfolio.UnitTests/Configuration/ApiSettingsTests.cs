using Portfolio.Application.Configuration;

namespace Portfolio.UnitTests.Configuration;

[Trait("Unit", "u1-skeleton")]
public sealed class ApiSettingsTests
{
    private readonly Dictionary<string, string> _values = new()
    {
        [ApiSettings.ConnectionStringKey] = "Host=db;Password=s3cret-value",
        [ApiSettings.TrustedProxiesKey] = "172.30.0.10",
        ["RateLimiting:Policies:contact:PermitLimit"] = "5",
        ["RateLimiting:Policies:contact:Window"] = "00:10:00",
    };

    [Fact]
    public void A_complete_configuration_is_loaded()
    {
        var settings = Load(isProduction: true);

        var policy = Assert.Single(settings.RateLimitPolicies);
        Assert.Equal(("contact", 5, TimeSpan.FromMinutes(10)), (policy.Name, policy.PermitLimit, policy.Window));
        Assert.False(settings.TrustedProxies.IsEmpty);
    }

    [Fact]
    public void A_missing_connection_string_is_named_and_no_value_is_printed()
    {
        _values.Remove(ApiSettings.ConnectionStringKey);
        _values[ApiSettings.SeqUrlKey] = "s3cret-value";

        var error = Assert.Throws<ConfigurationException>(() => Load(isProduction: true));

        Assert.Contains("ConnectionStrings__Portfolio", error.Message);
        Assert.Contains("Seq__Url", error.Message);
        Assert.DoesNotContain("s3cret-value", error.ToString());
    }

    [Theory]
    [InlineData("PermitLimit", "0")]
    [InlineData("PermitLimit", "many")]
    [InlineData("Window", "00:00:00")]
    [InlineData("Window", "")]
    public void An_invalid_policy_stops_start_up_and_is_named(string setting, string value)
    {
        _values[$"RateLimiting:Policies:contact:{setting}"] = value;

        var error = Assert.Throws<ConfigurationException>(() => Load(isProduction: false));

        Assert.Contains("'contact'", error.Message);
    }

    [Fact]
    public void An_empty_proxy_list_stops_production_only()
    {
        _values.Remove(ApiSettings.TrustedProxiesKey);

        Assert.True(Load(isProduction: false).TrustedProxies.IsEmpty);
        var error = Assert.Throws<ConfigurationException>(() => Load(isProduction: true));
        Assert.Contains("ClientAddress__TrustedProxies", error.Message);
    }

    [Fact]
    public void An_unreadable_proxy_entry_stops_start_up_everywhere()
    {
        _values[ApiSettings.TrustedProxiesKey] = "cloudflared";

        Assert.Throws<ConfigurationException>(() => Load(isProduction: false));
    }

    private ApiSettings Load(bool isProduction) =>
        ApiSettings.Load(key => _values.GetValueOrDefault(key), ["contact"], isProduction);
}
