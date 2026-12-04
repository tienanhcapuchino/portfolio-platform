# Generation of the API contract: the OpenAPI document from a build of the API (no database, no
# running API) and the TypeScript types from that document.
. (Join-Path $PSScriptRoot 'common.ps1')

function New-ContractFiles {
    param(
        [Parameter(Mandatory)][string]$DocumentDirectory,
        [Parameter(Mandatory)][string]$TypesPath
    )

    $root = Get-RepoRoot
    $project = Join-Path $root 'src' 'Portfolio.Api' 'Portfolio.Api.csproj'
    Invoke-Native -Command 'dotnet' -Arguments @(
        'build', $project, '--no-incremental', '--nologo', "-p:ContractOutputDirectory=$DocumentDirectory")

    $document = Join-Path $DocumentDirectory 'portfolio-api.json'
    if (-not (Test-Path -LiteralPath $document)) {
        throw "The build did not produce $document."
    }

    Invoke-Native -Command 'pnpm' -Arguments @(
        '--dir', (Join-Path $root 'packages' 'api-client'), 'exec', 'openapi-typescript', $document, '--output', $TypesPath)
}
