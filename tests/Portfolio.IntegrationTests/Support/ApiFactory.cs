using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Portfolio.Api.Endpoints;
using Portfolio.Application.Admin;
using Serilog.Core;

namespace Portfolio.IntegrationTests.Support;

/// <summary>
/// The real API in the test server. It adds endpoints that exist only here, a way to fake the
/// connection address and a sink that keeps the log events.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string ConnectionAddressHeader = "X-Test-Connection";
    public const string PolicyName = "probe";
    public const string UnreachableDatabase =
        "Host=127.0.0.1;Port=1;Database=portfolio;Username=portfolio;Password=unused-test-value";

    public CollectingSink Log { get; } = new();

    public string Environment { get; init; } = "Testing";

    public Dictionary<string, string> Settings { get; } = new()
    {
        ["ConnectionStrings:Portfolio"] = UnreachableDatabase,
        ["ClientAddress:TrustedProxies"] = "172.30.0.10",
        [$"RateLimiting:Policies:{PolicyName}:PermitLimit"] = "2",
        [$"RateLimiting:Policies:{PolicyName}:Window"] = "00:01:00",
    };

    public TimeProvider? Clock { get; init; }

    /// <summary>A replacement for the real bot check (it would call Cloudflare); null keeps the real one.</summary>
    public ITurnstileVerifier? TurnstileVerifier { get; set; }

    /// <summary>Replacements of services of one test; null keeps the real ones.</summary>
    public Action<IServiceCollection>? ReplaceServices { get; set; }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(Environment);
        foreach (var (key, value) in Settings)
        {
            builder.UseSetting(key, value);
        }

        if (Environment == "Production")
        {
            // Production needs the media store settings to start; the tests that are not about the store get an unreachable one.
            var unreachable = Portfolio.IntegrationTests.Support.RustFsFixture.Unreachable();
            foreach (var (key, value) in new Dictionary<string, string>
            {
                [Portfolio.Application.Media.MediaSettings.EndpointKey] = unreachable.Endpoint,
                [Portfolio.Application.Media.MediaSettings.BucketKey] = unreachable.Bucket,
                [Portfolio.Application.Media.MediaSettings.AccessKeyKey] = unreachable.AccessKey,
                [Portfolio.Application.Media.MediaSettings.SecretKeyKey] = unreachable.SecretKey,
            })
            {
                if (!Settings.ContainsKey(key))
                {
                    builder.UseSetting(key, value);
                }
            }
        }

        builder.ConfigureTestServices(services =>
        {
            services.AddSingleton<ILogEventSink>(Log);
            services.AddSingleton<IEndpointModule, TestEndpoints>();
            services.AddSingleton<Microsoft.AspNetCore.Hosting.IStartupFilter, ConnectionAddressFilter>();
            if (Clock is not null)
            {
                services.AddSingleton(Clock);
            }

            if (TurnstileVerifier is not null)
            {
                services.RemoveAll<ITurnstileVerifier>();
                services.AddSingleton(TurnstileVerifier);
            }

            ReplaceServices?.Invoke(services);
        });
    }

    public sealed record Echo(string Name);

    private sealed class TestEndpoints : IEndpointModule
    {
        public void Map(IEndpointRouteBuilder endpoints)
        {
            endpoints.MapGet("/test/limited", () => "ok").RequireRateLimiting(PolicyName);
            endpoints.MapGet("/test/limited-too", () => "ok").RequireRateLimiting(PolicyName);
            endpoints.MapGet("/test/throws", IResult () => throw new InvalidOperationException("internal-detail-8812"));
            endpoints.MapGet("/test/too-large", IResult () => throw new BadHttpRequestException("too big", 413));
            endpoints.MapGet("/test/status/{code:int}", (int code) => Results.StatusCode(code));
            endpoints.MapPost("/test/echo", (Echo body) => body);
        }
    }

    private sealed class ConnectionAddressFilter : Microsoft.AspNetCore.Hosting.IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, following) =>
            {
                if (IPAddress.TryParse(context.Request.Headers[ConnectionAddressHeader].ToString(), out var address))
                {
                    context.Connection.RemoteIpAddress = address;
                }

                return following(context);
            });
            next(app);
        };
    }
}
