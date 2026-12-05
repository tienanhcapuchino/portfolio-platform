# Pure helpers of scripts/measure-read-latency.ps1: they read the api's request log and the output
# of docker, and judge the numbers against the budgets of the performance design (NFR1.6, NFR9.11).

$script:P95BudgetMs = 300
$script:MaxListBytes = 1000000
$script:MaxMemoryShare = 0.8

# The group of the public read endpoints a request path belongs to, or $null for any other path.
function Get-ReadRouteGroup {
    param([Parameter(Mandatory)][string]$Path)

    switch -Regex ($Path) {
        '^/api/public/profile$' { return 'profile' }
        '^/api/public/projects$' { return 'projects' }
        '^/api/public/projects/[^/]+$' { return 'project' }
        '^/api/public/posts$' { return 'posts' }
        '^/api/public/posts/[^/]+$' { return 'post' }
        '^/api/public/pages/[^/]+$' { return 'page' }
        default { return $null }
    }
}

# Nearest rank percentile: the smallest value that at least P percent of the values do not exceed.
function Get-Percentile {
    param([Parameter(Mandatory)][AllowEmptyCollection()][double[]]$Values, [double]$Percentile = 95)

    if ($Values.Count -eq 0) { return $null }
    $sorted = $Values | Sort-Object
    $rank = [Math]::Ceiling($Percentile / 100 * $sorted.Count)
    [double]$sorted[[Math]::Max(1, $rank) - 1]
}

# Reads the lines of the api container log (compact JSON) and returns one record per public read
# that finished inside the window: its group, status and duration in milliseconds.
function ConvertFrom-ApiRequestLog {
    param(
        [Parameter(Mandatory)][AllowEmptyCollection()][string[]]$Lines,
        [Parameter(Mandatory)][datetime]$From,
        [Parameter(Mandatory)][datetime]$To
    )

    foreach ($line in $Lines) {
        if ($line -notmatch '^\s*\{') { continue }
        try { $entry = $line | ConvertFrom-Json -AsHashtable } catch { continue }
        if (-not $entry.ContainsKey('Path') -or -not $entry.ContainsKey('ElapsedMs') -or -not $entry.ContainsKey('Status')) { continue }
        $group = Get-ReadRouteGroup -Path "$($entry['Path'])"
        if (-not $group) { continue }
        $at = [datetime]::Parse("$($entry['@t'])", [cultureinfo]::InvariantCulture, [System.Globalization.DateTimeStyles]::AdjustToUniversal -bor [System.Globalization.DateTimeStyles]::AssumeUniversal)
        if ($at -lt $From -or $at -gt $To) { continue }
        [pscustomobject]@{ Group = $group; Status = [int]$entry['Status']; ElapsedMs = [double]$entry['ElapsedMs'] }
    }
}

# One row per group: count, p95 and the number of answers that were not a success.
function Get-LatencySummary {
    param([Parameter(Mandatory)][AllowEmptyCollection()][object[]]$Records)

    foreach ($group in @($Records | Group-Object Group | Sort-Object Name)) {
        $times = [double[]]@($group.Group | ForEach-Object { $_.ElapsedMs })
        [pscustomobject]@{
            Group    = $group.Name
            Count    = $group.Count
            P95Ms    = [Math]::Round((Get-Percentile -Values $times), 1)
            Failures = @($group.Group | Where-Object { $_.Status -lt 200 -or $_.Status -ge 300 }).Count
        }
    }
}

# "123.4MiB", "1.5GiB", "900kB" ... to mebibytes.
function ConvertTo-Mebibytes {
    param([Parameter(Mandatory)][string]$Text)

    if ($Text.Trim() -notmatch '^([\d.]+)\s*([KMGT]?i?B)$') { throw "Unreadable size '$Text'." }
    $number = [double]::Parse($Matches[1], [cultureinfo]::InvariantCulture)
    $factor = switch -CaseSensitive ($Matches[2]) {
        'B' { 1 / 1MB }
        { $_ -in 'kB', 'KiB' } { 1 / 1024 }
        { $_ -in 'MB', 'MiB' } { 1 }
        { $_ -in 'GB', 'GiB' } { 1024 }
        default { throw "Unknown size unit '$($Matches[2])'." }
    }
    $number * $factor
}

# Splits "usage / limit" of docker stats into mebibytes.
function ConvertFrom-StatsMemory {
    param([Parameter(Mandatory)][string]$Text)

    $parts = $Text -split '/'
    if ($parts.Count -ne 2) { throw "Unreadable memory figure '$Text'." }
    [pscustomobject]@{ UsedMiB = ConvertTo-Mebibytes $parts[0]; LimitMiB = ConvertTo-Mebibytes $parts[1] }
}

# The verdict on a finished measurement. Returns one message per budget that was missed.
function Get-ReadBudgetFailures {
    param(
        [Parameter(Mandatory)][AllowEmptyCollection()][object[]]$Summary,
        [Parameter(Mandatory)][string[]]$ExpectedGroups,
        [Parameter(Mandatory)][int]$LargestListBytes,
        [Parameter(Mandatory)][double]$PeakMemoryMiB,
        [Parameter(Mandatory)][double]$MemoryLimitMiB,
        [Parameter(Mandatory)][int]$RestartCount
    )

    foreach ($name in $ExpectedGroups) {
        $row = @($Summary | Where-Object { $_.Group -eq $name }) | Select-Object -First 1
        if (-not $row) { "$name : no request was logged in the window"; continue }
        if ($row.P95Ms -gt $script:P95BudgetMs) { "$name : p95 $($row.P95Ms) ms is over $($script:P95BudgetMs) ms" }
        if ($row.Failures -gt 0) { "$name : $($row.Failures) answers were not a success" }
    }
    if ($LargestListBytes -gt $script:MaxListBytes) { "the largest list is $LargestListBytes bytes, over $($script:MaxListBytes)" }
    if ($PeakMemoryMiB -gt $script:MaxMemoryShare * $MemoryLimitMiB) {
        "peak memory $([Math]::Round($PeakMemoryMiB, 1)) MiB is over $([int]($script:MaxMemoryShare * 100)) percent of $MemoryLimitMiB MiB"
    }
    if ($RestartCount -gt 0) { "the api container restarted $RestartCount times" }
}
