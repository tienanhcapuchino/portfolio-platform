using Microsoft.Extensions.DependencyInjection;
using Portfolio.Application.Content.Admin;
using Portfolio.Application.Content.Markdown;

namespace Portfolio.Infrastructure.Content.Admin;

public static class AdminContentRegistration
{
    /// <summary>
    /// The write side of the content (U6): the repositories and services of one request, the Markdown renderer (one per process, it
    /// holds no state) and the refresher that tells the public site what changed. The media registrar comes from <c>AddPortfolioMedia</c>.
    /// </summary>
    public static IServiceCollection AddPortfolioAdminContent(this IServiceCollection services)
    {
        services.AddSingleton<MarkdownRenderer>();
        services.AddSingleton<ContentPreviewService>();
        services.AddScoped<ContentRefresher>();
        services.AddScoped<IProjectAdminRepository, ProjectAdminRepository>();
        services.AddScoped<ISitePageAdminRepository, SitePageAdminRepository>();
        services.AddScoped<IProfileAdminRepository, ProfileAdminRepository>();
        services.AddScoped<IExperienceAdminRepository, ExperienceAdminRepository>();
        services.AddScoped<ISkillAdminRepository, SkillAdminRepository>();
        services.AddScoped<ProjectAdminService>();
        services.AddScoped<SitePageAdminService>();
        services.AddScoped<ProfileAdminService>();
        services.AddScoped<ExperienceAdminService>();
        services.AddScoped<SkillAdminService>();
        return services;
    }
}
