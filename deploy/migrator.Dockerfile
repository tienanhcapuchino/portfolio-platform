# syntax=docker/dockerfile:1
# Build context: the repository root. Holds the EF Core migration bundle and Portfolio.DbTools,
# which checks the database role before running the bundle. Also used by db-isolation-check.
FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine@sha256:0294f285d062afacc8b5f6d7febb0cd4ee879320e5585fa15f2f4ebf1feb9ba7 AS build
WORKDIR /repo
COPY global.json Directory.Build.props Directory.Packages.props .editorconfig ./
COPY .config .config
COPY src/Portfolio.Domain/Portfolio.Domain.csproj src/Portfolio.Domain/packages.lock.json src/Portfolio.Domain/
COPY src/Portfolio.Application/Portfolio.Application.csproj src/Portfolio.Application/packages.lock.json src/Portfolio.Application/
COPY src/Portfolio.Infrastructure/Portfolio.Infrastructure.csproj src/Portfolio.Infrastructure/packages.lock.json src/Portfolio.Infrastructure/
COPY src/Portfolio.DbTools/Portfolio.DbTools.csproj src/Portfolio.DbTools/packages.lock.json src/Portfolio.DbTools/
RUN dotnet restore src/Portfolio.DbTools/Portfolio.DbTools.csproj --locked-mode && dotnet tool restore
# Embedded into Portfolio.Application as the list of allowed Markdown components (shared with the web).
COPY contracts/markdown/allowlist.json contracts/markdown/allowlist.json
COPY contracts/flow/renderers.json contracts/flow/renderers.json
COPY src src
RUN dotnet publish src/Portfolio.DbTools/Portfolio.DbTools.csproj -c Release -o /out --no-restore -p:UseAppHost=false
# The bundle needs runtime specific packages, so it restores on its own (not in locked mode).
RUN dotnet ef migrations bundle \
    --project src/Portfolio.Infrastructure --startup-project src/Portfolio.DbTools \
    --context PortfolioDbContext --configuration Release \
    --target-runtime linux-musl-x64 --output /out/efbundle

# The ASP.NET Core runtime: Portfolio.Infrastructure (Serilog.AspNetCore) carries that framework
# reference into DbTools, so the plain .NET runtime image cannot start it.
FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine@sha256:21c3f9798416cba4c0576a947c286231cb71ea2884896cb968253f5c9668f930
LABEL io.portfolio.project="portfolio"
WORKDIR /app
ENV DOTNET_EnableDiagnostics=0 DOTNET_BUNDLE_EXTRACT_BASE_DIR=/tmp/bundle
COPY --from=build /out .
USER $APP_UID
ENTRYPOINT ["dotnet", "Portfolio.DbTools.dll"]
CMD ["migrate", "--bundle", "/app/efbundle"]
