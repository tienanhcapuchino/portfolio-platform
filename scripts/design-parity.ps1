#requires -Version 7
<#
  So bản local với prototype v7. Chủ dự án chạy, Claude Code không chạy.
  Cần: web chạy ở http://localhost:3000 với data mock v7 (scripts/seed-design-mock.ps1), API dev đang chạy.
  Ví dụ:
    pwsh scripts/design-parity.ps1                      # đủ bộ
    pwsh scripts/design-parity.ps1 -Route home -Vp m390,d1440
    pwsh scripts/design-parity.ps1 -PrototypeOnly        # chỉ đo prototype, ra số đo cho Claude Code đọc (không cần web local)
    pwsh scripts/design-parity.ps1 -SkipPrototype        # chỉ đo lại bản local
    pwsh scripts/design-parity.ps1 -SkipPrototype -LastFailed   # chỉ chạy lại các ca đỏ của lần trước
  Sau mỗi lần so: tests/e2e/parity/__summary__/summary.md liệt kê từng ca đỏ kèm diff (Claude Code đọc file này).
#>
param(
  [string]$Route, [string]$Vp, [string]$Mode, [string]$Lang,
  [string]$LocalUrl = 'http://localhost:3000',
  [switch]$SkipPrototype,
  [switch]$PrototypeOnly,
  [switch]$LastFailed,
  [int]$Workers = 0
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
# Playwright is a dependency of tests/e2e (not of the root), so every call runs from that folder.
$cfg = 'parity/playwright.parity.config.ts'
if ($Route) { $env:PARITY_ROUTE = $Route } else { Remove-Item Env:PARITY_ROUTE -ErrorAction SilentlyContinue }
if ($Vp) { $env:PARITY_VP = $Vp } else { Remove-Item Env:PARITY_VP -ErrorAction SilentlyContinue }
if ($Mode) { $env:PARITY_MODE = $Mode } else { Remove-Item Env:PARITY_MODE -ErrorAction SilentlyContinue }
if ($Lang) { $env:PARITY_LANG = $Lang } else { Remove-Item Env:PARITY_LANG -ErrorAction SilentlyContinue }
$env:PARITY_LOCAL_URL = $LocalUrl
# Ba ảnh thật của design mock, nếu seed-design-mock.ps1 đã tải về máy này; không có thì hai phía dùng chung một ảnh thế.
$photos = Join-Path ([System.IO.Path]::GetTempPath()) 'portfolio-design-mock-images'
if (@(Get-ChildItem $photos -Filter *.webp -ErrorAction SilentlyContinue).Count -ge 3) { $env:PARITY_PHOTOS = $photos; Write-Host 'Ảnh: 3 ảnh thật của design mock.' }
else { Remove-Item Env:PARITY_PHOTOS -ErrorAction SilentlyContinue; Write-Host 'Ảnh: ảnh thế (chưa có 3 ảnh thật trên máy này).' }

if (-not $SkipPrototype) {
  Write-Host '== Bước 1: đo prototype (ghi chuẩn vào tests/e2e/parity/__prototype__) =='
  pnpm --dir tests/e2e exec playwright test -c $cfg --project=prototype --update-snapshots=all
  if ($LASTEXITCODE -ne 0) { throw 'Bước 1 lỗi: prototype không đo được, xem log ở trên.' }
  node tests/e2e/parity/spec-to-md.mjs
}
if ($PrototypeOnly) { Write-Host 'Xong bước 1. Số đo: tests/e2e/parity/__spec__/*.md, ảnh chuẩn: tests/e2e/parity/__prototype__/*.png'; exit 0 }
try { Invoke-WebRequest -Uri $LocalUrl -Method Head -TimeoutSec 10 | Out-Null } catch { throw "Không mở được $LocalUrl. Bật web dev trước." }
Write-Host '== Bước 2: so bản local với prototype =='
$extra = @()
if ($LastFailed) { $extra += '--last-failed' }
if ($Workers -gt 0) { $extra += "--workers=$Workers" }
pnpm --dir tests/e2e exec playwright test -c $cfg --project=local @extra
$code = $LASTEXITCODE
node scripts/lib/pw-summary.mjs tests/e2e/parity/__summary__/results.json tests/e2e/parity/__summary__/summary.md 'design-parity'
Write-Host "Báo cáo: tests/e2e/parity/__report__/index.html (mở bằng: pnpm --dir tests/e2e exec playwright show-report parity/__report__)"
exit $code
