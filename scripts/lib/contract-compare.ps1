# Comparison of generated files with their committed copies, ignoring line ending style only.

function Find-ContractDifferences {
    param([Parameter(Mandatory)][hashtable[]]$Pairs)

    foreach ($pair in $Pairs) {
        if (-not (Test-Path -LiteralPath $pair.Committed)) {
            "$($pair.Committed) is missing"
            continue
        }
        $committed = (Get-Content -LiteralPath $pair.Committed -Raw) -replace "`r`n", "`n"
        $generated = (Get-Content -LiteralPath $pair.Generated -Raw) -replace "`r`n", "`n"
        if ($committed.TrimEnd("`n") -cne $generated.TrimEnd("`n")) {
            "$($pair.Committed) differs from the generated file"
        }
    }
}
