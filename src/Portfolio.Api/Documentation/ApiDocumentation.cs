using System.Text.Json.Nodes;
using Microsoft.OpenApi;
using Portfolio.Application.Errors;
using Scalar.AspNetCore;

namespace Portfolio.Api.Documentation;

/// <summary>
/// The OpenAPI document (also generated at build time for the shared client) and the Scalar
/// reference page. Neither is mapped in production.
/// </summary>
public static class ApiDocumentation
{
    private const string ProblemSchema = "ProblemDetails";

    public static IServiceCollection AddPortfolioOpenApi(this IServiceCollection services) =>
        services.AddOpenApi(options =>
        {
            options.AddDocumentTransformer(async (document, context, cancellationToken) =>
            {
                document.Info = new OpenApiInfo { Title = "Portfolio API", Version = "v1" };

                // Callers choose the base address; a build machine's address does not belong here.
                document.Servers?.Clear();

                var schema = await context.GetOrCreateSchemaAsync(typeof(ProblemDocument), null, cancellationToken);
                if (schema.Properties?["code"] is OpenApiSchema code)
                {
                    code.Enum = ErrorCodes.All.Select(value => (JsonNode)JsonValue.Create(value)!).ToList();
                }

                document.AddComponent(ProblemSchema, schema);
            });

            options.AddOperationTransformer((operation, context, _) =>
            {
                operation.Responses ??= [];

                // A declared error status without a body type carries the one error shape (C10).
                foreach (var (status, response) in operation.Responses.ToList())
                {
                    if (int.TryParse(status, out var code) && code >= 400 && response is OpenApiResponse { Content: null or { Count: 0 } } declared)
                    {
                        declared.Content = new Dictionary<string, OpenApiMediaType>
                        {
                            [ProblemDocument.MediaType] = new() { Schema = new OpenApiSchemaReference(ProblemSchema, context.Document) },
                        };
                    }
                }

                operation.Responses["default"] = new OpenApiResponse
                {
                    Description = "Error",
                    Content = new Dictionary<string, OpenApiMediaType>
                    {
                        [ProblemDocument.MediaType] = new() { Schema = new OpenApiSchemaReference(ProblemSchema, context.Document) },
                    },
                };
                return Task.CompletedTask;
            });
        });

    public static void MapPortfolioApiDocumentation(this WebApplication app)
    {
        if (app.Environment.IsProduction())
        {
            return;
        }

        app.MapOpenApi();
        app.MapScalarApiReference(options =>
        {
            // Everything the page needs is served by this API; no third party source.
            options.DefaultFonts = false;
        });
    }
}
