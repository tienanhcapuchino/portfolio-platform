# Line coverage figures. The backend reports of the test projects are merged line by line, so a
# line covered by either project counts once.

$script:CoverageFloor = 80
# The admin login code (account, session, password, two factor, tickets, seed and reset commands) holds the higher floor.
$script:LoginCoverageFloor = 90
$script:LoginClassPattern = '^Portfolio\.[A-Za-z]+\.Admin(\.|$)|^Portfolio\.Api\.Commands\.(SeedAdminCommand|ResetAdmin2faCommand)'

function Get-CoberturaLineCoverage {
    param([Parameter(Mandatory)][string[]]$ReportPaths, [string]$ClassNamePattern)

    $lines = @{}
    foreach ($path in $ReportPaths) {
        [xml]$report = Get-Content -LiteralPath $path -Raw
        $sources = @($report.SelectNodes('/coverage/sources/source') | ForEach-Object { $_.InnerText })
        foreach ($class in $report.SelectNodes('//class')) {
            if ($ClassNamePattern -and $class.name -notmatch $ClassNamePattern) { continue }
            $file = $class.filename -replace '\\', '/'
            if (-not [System.IO.Path]::IsPathRooted($file) -and $sources.Count -gt 0) {
                $file = "$($sources[0] -replace '\\', '/')".TrimEnd('/') + "/$file"
            }
            foreach ($line in $class.SelectNodes('lines/line')) {
                $key = "$file`:$($line.number)"
                $lines[$key] = [bool]$lines[$key] -or ([long]$line.hits -gt 0)
            }
        }
    }
    if ($lines.Count -eq 0) { throw ($ClassNamePattern ? "The coverage reports contain no line of the classes matching '$ClassNamePattern'." : 'The coverage reports contain no lines.') }
    $covered = @($lines.Values | Where-Object { $_ }).Count
    [pscustomobject]@{ Covered = $covered; Total = $lines.Count; Percent = 100.0 * $covered / $lines.Count }
}

function Get-SummaryLineCoverage {
    param([Parameter(Mandatory)][string]$SummaryPath)

    if (-not (Test-Path -LiteralPath $SummaryPath)) { throw "Missing coverage summary $SummaryPath." }
    $total = (Get-Content -LiteralPath $SummaryPath -Raw | ConvertFrom-Json).total.lines
    if (-not $total.total) { throw "The coverage summary $SummaryPath contains no lines." }
    [pscustomobject]@{ Covered = $total.covered; Total = $total.total; Percent = 100.0 * $total.covered / $total.total }
}

# Prints the figure and returns $true when it reaches the floor.
function Test-CoverageFloor {
    param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)]$Coverage, [int]$Floor = $script:CoverageFloor)

    $passed = $Coverage.Percent -ge $Floor
    $text = '{0} {1} line coverage {2:N2}% ({3}/{4}), floor {5}%' -f `
        ($passed ? 'ok  ' : 'FAIL'), $Name, $Coverage.Percent, $Coverage.Covered, $Coverage.Total, $Floor
    Write-Host $text
    $passed
}
