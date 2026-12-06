# Test constant, not a secret: the shared secret between the api and the web in the e2e and
# Lighthouse stacks, which have no real data and no tunnel. Only used when the caller set none.
$script:TestRevalidateSecret = 'test-constant-revalidate-secret-0123456789'

function Use-TestRevalidateSecret {
    <#
    .SYNOPSIS
      Gives the Compose call a REVALIDATE_SECRET when the environment has none, and says whether it did.
    #>
    if ($env:REVALIDATE_SECRET) { return $false }
    $env:REVALIDATE_SECRET = $script:TestRevalidateSecret
    return $true
}

function Clear-TestRevalidateSecret {
    param([bool]$Set)
    if ($Set) { Remove-Item Env:REVALIDATE_SECRET -ErrorAction SilentlyContinue }
}
