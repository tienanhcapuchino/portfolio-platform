using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Configuration;
using Portfolio.Application.Revalidation;
using Portfolio.Infrastructure.Revalidation;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.PublicSite;

/// <summary>NFR6.2, NFR3.11: the real notifier is wired only when configured, and a wrong setting stops the start.</summary>
[Trait("Unit", "u3-public-site")]
public sealed class RevalidationStartupTests
{
    // A test constant, not a secret of any environment.
    private const string TestSecret = "test-secret-0123456789abcdef0123456789";

    [Fact]
    public async Task Without_an_address_the_no_op_notifier_stays()
    {
        await using var factory = new ApiFactory();
        using var client = factory.CreateClient();

        Assert.IsType<NoOpRevalidationNotifier>(factory.Services.GetRequiredService<IRevalidationNotifier>());
    }

    [Fact]
    public async Task With_an_address_and_a_secret_the_http_notifier_is_used()
    {
        await using var factory = new ApiFactory();
        factory.Settings[RevalidationSettings.UrlKey] = "http://127.0.0.1:9/internal/revalidate";
        factory.Settings[RevalidationSettings.SecretKey] = TestSecret;
        using var client = factory.CreateClient();

        Assert.IsType<HttpRevalidationNotifier>(factory.Services.GetRequiredService<IRevalidationNotifier>());
    }

    [Fact]
    public async Task In_production_a_missing_secret_stops_the_start_without_naming_a_value()
    {
        await using var factory = new ApiFactory { Environment = "Production" };
        factory.Settings[RevalidationSettings.UrlKey] = "http://127.0.0.1:9/internal/revalidate";

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        var configuration = error as ConfigurationException ?? error.InnerException as ConfigurationException;
        Assert.NotNull(configuration);
        Assert.Contains(RevalidationSettings.SecretKey, configuration.Message, StringComparison.Ordinal);
        Assert.DoesNotContain("127.0.0.1", configuration.Message, StringComparison.Ordinal);
    }
}
