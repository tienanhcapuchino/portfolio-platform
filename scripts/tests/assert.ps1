# Minimal assertion framework for repository script tests (no external modules).
$script:TestResults = [System.Collections.Generic.List[object]]::new()

function Invoke-TestCase {
    param(
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][scriptblock]$Body
    )

    try {
        & $Body
        $script:TestResults.Add([pscustomobject]@{ Name = $Name; Passed = $true; Message = '' })
        Write-Host "  [pass] $Name"
    }
    catch {
        $script:TestResults.Add([pscustomobject]@{ Name = $Name; Passed = $false; Message = "$_" })
        Write-Host "  [FAIL] $Name"
        Write-Host "         $_"
    }
}

function Assert-True {
    param([Parameter(Mandatory)][bool]$Condition, [string]$Because = 'expected condition to be true')
    if (-not $Condition) { throw $Because }
}

function Assert-Equal {
    param($Expected, $Actual, [string]$Because = '')
    if ($Expected -ne $Actual) { throw "expected '$Expected' but was '$Actual'. $Because" }
}

function Assert-Contains {
    param([string[]]$Items, [Parameter(Mandatory)][string]$Pattern)
    if (-not ($Items | Where-Object { $_ -match $Pattern })) {
        throw "no entry matches '$Pattern'. Entries: $($Items -join ' | ')"
    }
}

function Complete-TestRun {
    $failed = @($script:TestResults | Where-Object { -not $_.Passed })
    Write-Host ''
    Write-Host "Script tests: $($script:TestResults.Count) run, $($failed.Count) failed."
    if ($script:TestResults.Count -eq 0 -or $failed.Count -gt 0) { return 1 }
    return 0
}
