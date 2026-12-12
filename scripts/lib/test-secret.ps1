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

function Use-TestAdminEncryptionKey {
    <#
    .SYNOPSIS
      Gives the Compose call an ADMIN_ENCRYPTION_KEY of its own: 32 random bytes made now, for this run
      only, never written anywhere. Does nothing when the caller (or deploy/.env of the runner) has one.
      Returns whether it set one.
    #>
    if ($env:ADMIN_ENCRYPTION_KEY) { return $false }
    $env:ADMIN_ENCRYPTION_KEY = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    return $true
}

function Clear-TestAdminEncryptionKey {
    param([bool]$Set)
    if ($Set) { Remove-Item Env:ADMIN_ENCRYPTION_KEY -ErrorAction SilentlyContinue }
}

function Use-TestRustFsKeys {
    <#
    .SYNOPSIS
      Gives the Compose call the access key and the secret key of the image store (RustFS) of the test stack:
      random values made now, for this run only, never written anywhere. Does nothing for a key the caller (or
      deploy/.env of the runner) already has. Returns whether it set any.
    #>
    $set = $false
    foreach ($name in 'RUSTFS_ACCESS_KEY', 'RUSTFS_SECRET_KEY') {
        if (-not [Environment]::GetEnvironmentVariable($name)) {
            $bytes = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(20)
            [Environment]::SetEnvironmentVariable($name, [Convert]::ToHexString($bytes).ToLowerInvariant())
            $set = $true
        }
    }
    return $set
}

function Clear-TestRustFsKeys {
    param([bool]$Set)
    if ($Set) {
        Remove-Item Env:RUSTFS_ACCESS_KEY -ErrorAction SilentlyContinue
        Remove-Item Env:RUSTFS_SECRET_KEY -ErrorAction SilentlyContinue
    }
}
