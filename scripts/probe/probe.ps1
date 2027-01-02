# The weekly look at production from outside (ADR-0049): days left of the domain and of the TLS certificates.
# The queries are arguments, so that the tests give the answers.
$script:MinimumDomainDays = 30
$script:MinimumCertificateDays = 14

# RDAP when the registry answers with a date, else the date the owner keeps in the repository variable.
function Get-DomainExpiry {
    param([string]$Domain, [AllowEmptyString()][string]$FallbackExpiry, [scriptblock]$RdapQuery)

    $answer = & $RdapQuery $Domain
    if ($answer) {
        $expiration = @($answer.events | Where-Object { $_.eventAction -eq 'expiration' }) | Select-Object -First 1
        if ($expiration) { return @{ Date = [datetimeoffset]$expiration.eventDate; Source = 'RDAP' } }
    }
    $date = [datetime]::MinValue
    $styles = [System.Globalization.DateTimeStyles]::AssumeUniversal
    if ([datetime]::TryParseExact($FallbackExpiry, 'yyyy-MM-dd', [cultureinfo]::InvariantCulture, $styles, [ref]$date)) {
        return @{ Date = [datetimeoffset]$date; Source = 'DOMAIN_EXPIRES_ON' }
    }
    throw "RDAP gives no expiry date; set the repository variable DOMAIN_EXPIRES_ON (yyyy-MM-dd) from the registrar"
}

# One line per thing that was looked at, and one failure per thing that needs the owner.
function Invoke-ExternalProbe {
    param(
        [string]$Domain,
        [string[]]$Hosts,
        [AllowEmptyString()][string]$FallbackExpiry,
        [scriptblock]$RdapQuery,
        [scriptblock]$CertificateQuery,
        [datetimeoffset]$Now
    )

    $checks = @(@{ Name = "domain $Domain"; Minimum = $script:MinimumDomainDays; Get = { Get-DomainExpiry $Domain $FallbackExpiry $RdapQuery } })
    foreach ($hostName in $Hosts) {
        $checks += @{ Name = "certificate of $hostName"; Minimum = $script:MinimumCertificateDays; Get = { & $CertificateQuery $hostName }.GetNewClosure() }
    }

    $lines = [System.Collections.Generic.List[string]]::new()
    $failures = [System.Collections.Generic.List[string]]::new()
    foreach ($check in $checks) {
        try {
            $found = & $check.Get
            $source = if ($found -is [System.Collections.IDictionary]) { ", from $($found.Source)" } else { '' }
            $expiry = [datetimeoffset]($source ? $found.Date : $found)
            $days = [int][math]::Floor(($expiry - $Now).TotalDays)
            $line = "$($check.Name) expires in $days days ($($expiry.ToString('yyyy-MM-dd'))$source)"
            $lines.Add($line)
            if ($days -lt $check.Minimum) { $failures.Add("$line, under $($check.Minimum)") }
        }
        catch { $failures.Add("$($check.Name): $($_.Exception.Message)") }
    }
    [pscustomobject]@{ Lines = @($lines); Failures = @($failures) }
}
