# The restored database against the manifest of its backup (ADR-0049): the same tables with the same number of rows.
# Returns one message per difference, without the numbers: they go to a public log.
function Compare-RowCounts {
    param([Parameter(Mandatory)][System.Collections.IDictionary]$Expected, [Parameter(Mandatory)][System.Collections.IDictionary]$Actual)

    if ($Expected.Count -eq 0) { 'the manifest names no table'; return }
    foreach ($table in $Expected.Keys | Sort-Object) {
        if (-not $Actual.Contains($table)) { "${table}: missing from the restored database" }
        elseif ([long]$Actual[$table] -ne [long]$Expected[$table]) {
            "${table}: the row count differs from the manifest"
        }
    }
    foreach ($table in $Actual.Keys | Sort-Object) {
        if (-not $Expected.Contains($table)) { "${table}: not in the manifest" }
    }
}
