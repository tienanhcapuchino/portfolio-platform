# syntax=docker/dockerfile:1
# Build context: the repository root.
FROM mcr.microsoft.com/dotnet/sdk:11.0-alpine@sha256:92a0af16d2c12d44bcbac29e985153764654e7242a42f3627cb5e03aa0a71a73 AS build
WORKDIR /repo
COPY global.json Directory.Build.props Directory.Packages.props .editorconfig ./
COPY src/Portfolio.Domain/Portfolio.Domain.csproj src/Portfolio.Domain/packages.lock.json src/Portfolio.Domain/
COPY src/Portfolio.Application/Portfolio.Application.csproj src/Portfolio.Application/packages.lock.json src/Portfolio.Application/
COPY src/Portfolio.Infrastructure/Portfolio.Infrastructure.csproj src/Portfolio.Infrastructure/packages.lock.json src/Portfolio.Infrastructure/
COPY src/Portfolio.Api/Portfolio.Api.csproj src/Portfolio.Api/packages.lock.json src/Portfolio.Api/
RUN dotnet restore src/Portfolio.Api/Portfolio.Api.csproj --locked-mode
# Embedded into Portfolio.Application as the list of allowed Markdown components (shared with the web).
COPY contracts/markdown/allowlist.json contracts/markdown/allowlist.json
COPY contracts/flow/renderers.json contracts/flow/renderers.json
COPY src src
RUN dotnet publish src/Portfolio.Api/Portfolio.Api.csproj -c Release -o /out --no-restore \
    -p:UseAppHost=false -p:OpenApiGenerateDocuments=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine@sha256:21c3f9798416cba4c0576a947c286231cb71ea2884896cb968253f5c9668f930
LABEL io.portfolio.project="portfolio"
WORKDIR /app
# The CV is drawn by QuestPDF with its own native library for musl and the font files in /app/fonts
# (they come with the publish output). The image is read only, so the cache of the library goes to /tmp.
ENV ASPNETCORE_HTTP_PORTS=8080 DOTNET_EnableDiagnostics=0 XDG_CACHE_HOME=/tmp
COPY --from=build /out .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Portfolio.Api.dll"]
