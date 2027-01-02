using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Cv;

namespace Portfolio.Infrastructure.Cv;

public static class CvRegistration
{
    /// <summary>
    /// The CV: the data reader (one per request), the PDF service with its two kept PDFs (one per
    /// process) and the event with the receiver that exists until U9.
    /// </summary>
    public static IServiceCollection AddPortfolioCv(this IServiceCollection services)
    {
        services.AddScoped<ICvDataReader, CvDataReader>();
        services.AddScoped<ICvLayoutRepository, CvLayoutRepository>();
        services.AddScoped<CvLayoutService>();
        services.AddScoped<ICvPaletteRepository, CvPaletteRepository>();
        services.AddScoped<CvPaletteService>();
        services.AddSingleton<ICvPdfRenderer, QuestPdfCvRenderer>();
        services.AddSingleton<ICvPdfService>(provider => ActivatorUtilities.CreateInstance<CvPdfService>(provider));
        services.AddSingleton<ICvDownloadedHandler, LoggingCvDownloadedHandler>();
        services.AddSingleton<ICvDownloadedPublisher, CvDownloadedPublisher>();
        return services;
    }
}
