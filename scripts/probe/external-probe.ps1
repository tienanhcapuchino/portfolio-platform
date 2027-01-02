#Requires -Version 7
<#
.SYNOPSIS
  Fails when the domain or a TLS certificate of the site is close to its end. Run by external-probe.yml.
#>
param(
    [string]$Domain = 'tienanh2709.id.vn',
    [string[]]$Hosts = @('tienanh2709.id.vn', 'portfolio-admin.tienanh2709.id.vn'),
    [string]$FallbackExpiry = "$env:DOMAIN_EXPIRES_ON"
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'probe.ps1')

# Not every registry of a second level domain answers RDAP: no answer is not an error here.
$rdap = {
    param($name)
    try { Invoke-RestMethod -Uri "https://rdap.org/domain/$name" -TimeoutSec 20 } catch { $null }
}
# The default validation stays on: an expired or wrong certificate fails the handshake and so the probe.
$certificate = {
    param($name)
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
        if (-not $client.ConnectAsync($name, 443).Wait(20000)) { throw 'no connection within 20 seconds' }
        # A server that accepts the connection and never finishes the handshake must not hang the run.
        $client.ReceiveTimeout = 20000
        $client.SendTimeout = 20000
        $stream = [System.Net.Security.SslStream]::new($client.GetStream())
        try {
            $stream.AuthenticateAsClient($name)
            $found = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new($stream.RemoteCertificate)
            [datetimeoffset]$found.NotAfter
        }
        finally { $stream.Dispose() }
    }
    finally { $client.Dispose() }
}

$result = Invoke-ExternalProbe -Domain $Domain -Hosts $Hosts -FallbackExpiry $FallbackExpiry `
    -RdapQuery $rdap -CertificateQuery $certificate -Now ([datetimeoffset]::UtcNow)
$result.Lines | ForEach-Object { Write-Host $_ }
$result.Failures | ForEach-Object { Write-Host "::error::$_" }
exit ($result.Failures.Count -gt 0 ? 1 : 0)
