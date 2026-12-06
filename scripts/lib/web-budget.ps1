# Budgets of the web measurement (NFR1.x of U3): 50 requests per second for 60 seconds, p95 at most
# 200 ms, nothing but 200, memory under 80 percent of the container limit, no restart.
$script:WebP95BudgetMs = 200
$script:WebMaxMemoryShare = 0.8

function Get-WebBudgetFailures {
    param(
        [Parameter(Mandatory)]$Report,
        [Parameter(Mandatory)][double]$PeakMemoryMiB,
        [Parameter(Mandatory)][double]$MemoryLimitMiB,
        [Parameter(Mandatory)][int]$RestartCount
    )

    if ($Report.requests -lt 1) { 'the load generator measured no request' }
    $statuses = @($Report.statuses.PSObject.Properties | Where-Object { $_.Name -ne '200' -and $_.Value -gt 0 })
    foreach ($status in $statuses) { "$($status.Value) requests answered $($status.Name), not 200" }
    if ($Report.p95Ms -gt $script:WebP95BudgetMs) {
        "p95 $($Report.p95Ms) ms is over $script:WebP95BudgetMs ms"
    }
    if ($PeakMemoryMiB -gt $script:WebMaxMemoryShare * $MemoryLimitMiB) {
        "peak memory $([Math]::Round($PeakMemoryMiB, 1)) MiB is over $([int]($script:WebMaxMemoryShare * 100)) percent of $MemoryLimitMiB MiB"
    }
    if ($RestartCount -gt 0) { "the web container restarted $RestartCount times" }
}
