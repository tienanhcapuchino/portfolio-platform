using Amazon.S3;
using Microsoft.EntityFrameworkCore;
using Portfolio.Application.Media;
using Portfolio.Infrastructure.Content.Seeding.DesignMock;
using Portfolio.Infrastructure.Media;
using Portfolio.Infrastructure.Persistence;

namespace Portfolio.Api.Commands;

/// <summary>
/// <c>seed-design-mock &lt;seed.json&gt; [--images &lt;folder&gt;]</c> (U15, v7): makes a development database equal to the design mock
/// <c>docs/public-site-redesign/v2/mock/seed-v7.json</c>, so the site can be compared with the prototype word for word. It replaces the
/// profile, the experiences, the skills and the projects. It runs only when <c>ASPNETCORE_ENVIRONMENT</c> is set, explicitly, to
/// <c>Development</c>; any other value, an unset variable included, refuses and writes nothing. Nothing else starts it: not the api, not
/// the migrator, not a deploy, and there is no endpoint for it. No password, cookie or token is read or logged.
/// </summary>
public static partial class SeedDesignMockCommand
{
    public const string Name = "seed-design-mock";
    public const string ImagesOption = "--images";
    public const string EnvironmentVariable = "ASPNETCORE_ENVIRONMENT";

    public const int Succeeded = 0;
    public const int Refused = 1;
    public const int Failed = 2;

    public static bool IsRequested(IReadOnlyList<string> args) =>
        args.Count > 0 && string.Equals(args[0], Name, StringComparison.Ordinal);

    public static async Task<int> RunAsync(
        IReadOnlyList<string> args,
        string? environment,
        string? connectionString,
        Func<string, string?> configuration,
        TimeProvider clock,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(args);
        ArgumentNullException.ThrowIfNull(configuration);
        ArgumentNullException.ThrowIfNull(clock);
        ArgumentNullException.ThrowIfNull(logger);

        if (!string.Equals(environment, "Development", StringComparison.Ordinal))
        {
            LogRefusedEnvironment(logger, EnvironmentVariable);
            return Refused;
        }

        string? seedPath = null;
        string? images = null;
        for (var index = 1; index < args.Count; index++)
        {
            if (string.Equals(args[index], ImagesOption, StringComparison.Ordinal) && index + 1 < args.Count && images is null)
            {
                images = args[++index];
            }
            else if (seedPath is null && !args[index].StartsWith("--", StringComparison.Ordinal))
            {
                seedPath = args[index];
            }
            else
            {
                LogUsage(logger, Name, ImagesOption);
                return Refused;
            }
        }

        if (seedPath is null || !File.Exists(seedPath))
        {
            LogUsage(logger, Name, ImagesOption);
            return Refused;
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            LogMissingConnection(logger, PortfolioConnectionString.EnvironmentVariable);
            return Failed;
        }

        try
        {
            var now = clock.GetUtcNow();
            var set = DesignMockReader.Read(await File.ReadAllTextAsync(seedPath, cancellationToken), now);

            var options = new DbContextOptionsBuilder<PortfolioDbContext>();
            options.UsePortfolioDatabase(PortfolioConnectionString.Build(connectionString, PortfolioConnectionString.MigratorMaxPoolSize), clock);
            await using var db = new PortfolioDbContext(options.Options);

            MediaStore? store = null;
            ImageProcessor? processor = null;
            if (images is not null)
            {
                var settings = MediaSettings.Load(configuration, isProduction: false);
                if (!settings.Enabled)
                {
                    LogNoStore(logger);
                }
                else
                {
                    store = new MediaStore(settings, clock, new MediaStoreHealth(clock), Microsoft.Extensions.Logging.Abstractions.NullLogger<MediaStore>.Instance);
                    await store.EnsureBucketAsync(cancellationToken);
                    processor = new ImageProcessor(settings);
                }
            }

            try
            {
                var result = await DesignMockSeeder.SeedAsync(db, set, images, store, processor, now, cancellationToken);
                LogSeeded(logger, result.Projects, result.Experiences, result.Skills, result.Images, result.ImagesMissing);
            }
            finally
            {
                store?.Dispose();
            }

            return Succeeded;
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // Development only (the command refuses any other environment): the innermost message says which rule or constraint refused.
            var inner = exception;
            while (inner.InnerException is not null)
            {
                inner = inner.InnerException;
            }

            var detail = inner.Message.Length > 400 ? inner.Message[..400] : inner.Message;
            LogFailed(logger, exception.GetType().Name, detail);
            return Failed;
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Refused: {Variable} must be set to Development; nothing was written")]
    private static partial void LogRefusedEnvironment(ILogger logger, string variable);

    [LoggerMessage(Level = LogLevel.Error, Message = "Refused: usage is {Command} <seed.json> [{Option} <folder>]; nothing was written")]
    private static partial void LogUsage(ILogger logger, string command, string option);

    [LoggerMessage(Level = LogLevel.Error, Message = "Missing required variable {Variable}; nothing was written")]
    private static partial void LogMissingConnection(ILogger logger, string variable);

    [LoggerMessage(Level = LogLevel.Warning, Message = "No media store is configured (Media__Endpoint): the images are left out")]
    private static partial void LogNoStore(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "Design mock written: {Projects} projects, {Experiences} experiences, {Skills} skills, {Images} images stored, {Missing} images not found")]
    private static partial void LogSeeded(ILogger logger, int projects, int experiences, int skills, int images, int missing);

    [LoggerMessage(Level = LogLevel.Error, Message = "Writing the design mock failed with {ErrorType}: {Detail}; nothing was written")]
    private static partial void LogFailed(ILogger logger, string errorType, string detail);
}
