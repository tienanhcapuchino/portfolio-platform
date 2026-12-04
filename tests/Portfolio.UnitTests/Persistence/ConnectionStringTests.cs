using Npgsql;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.UnitTests.Persistence;

[Trait("Unit", "u1-skeleton")]
public sealed class ConnectionStringTests
{
    [Fact]
    public void The_design_limits_replace_whatever_is_configured()
    {
        var built = new NpgsqlConnectionStringBuilder(PortfolioConnectionString.Build(
            "Host=db;Database=portfolio;Username=portfolio;Maximum Pool Size=90;Timeout=60;Command Timeout=600;Include Error Detail=true",
            PortfolioConnectionString.ApiMaxPoolSize));

        Assert.Equal(20, built.MaxPoolSize);
        Assert.Equal(3, built.Timeout);
        Assert.Equal(10, built.CommandTimeout);
        Assert.False(built.IncludeErrorDetail);
    }

    [Fact]
    public void Gss_encryption_is_off_because_the_images_carry_no_kerberos_library()
    {
        // With the Npgsql default the first connection writes plain "Cannot load library
        // libgssapi_krb5" lines into the otherwise structured container log.
        var built = new NpgsqlConnectionStringBuilder(PortfolioConnectionString.Build(
            "Host=db;Database=portfolio;Username=portfolio",
            PortfolioConnectionString.ApiMaxPoolSize));

        Assert.Equal(GssEncryptionMode.Disable, built.GssEncryptionMode);
    }

    [Fact]
    public void An_unreadable_value_is_reported_without_echoing_it()
    {
        const string marker = "do-not-print-me";

        var error = Assert.Throws<InvalidOperationException>(
            () => PortfolioConnectionString.Build($"{marker};;=", 2));

        Assert.Contains(PortfolioConnectionString.EnvironmentVariable, error.Message);
        Assert.DoesNotContain(marker, error.ToString());
    }
}
