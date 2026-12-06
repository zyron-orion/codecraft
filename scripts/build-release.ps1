# Build the complete Windows release (renderer bundle, branded exe, installer, portable).
# Usage:  powershell -ExecutionPolicy Bypass -File scripts\build-release.ps1 [-Version 1.0.1]
param(
  [string]$Version = '',
  [string]$RceditPath = ''
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root

try {
  if ($Version) {
    Write-Host "==> setting version $Version" -ForegroundColor Cyan
    npm version $Version --no-git-tag-version --allow-same-version | Out-Null
  }

  $pkg = Get-Content package.json -Raw | ConvertFrom-Json

  Write-Host '==> building renderer' -ForegroundColor Cyan
  npm run build

  Write-Host '==> packaging application (dir)' -ForegroundColor Cyan
  npx electron-builder --win --dir
  if ($LASTEXITCODE -ne 0) { throw 'electron-builder --dir failed' }

  if (-not $RceditPath) {
    $RceditPath = Join-Path $env:TEMP 'rcedit-x64.exe'
    if (-not (Test-Path $RceditPath)) {
      Write-Host '==> downloading rcedit' -ForegroundColor Cyan
      Invoke-WebRequest 'https://github.com/electron/rcedit/releases/download/v2.0.0/rcedit-x64.exe' -OutFile $RceditPath -UseBasicParsing
    }
  }

  Write-Host '==> branding CODECRAFT.exe' -ForegroundColor Cyan
  & $RceditPath 'release\win-unpacked\CODECRAFT.exe' `
    --set-icon 'build\icon.ico' `
    --set-version-string ProductName 'CODECRAFT' `
    --set-version-string FileDescription 'CODECRAFT - QR & Barcode Studio' `
    --set-version-string CompanyName 'CODECRAFT' `
    --set-version-string LegalCopyright 'Copyright (c) 2026 CODECRAFT' `
    --set-version-string OriginalFilename 'CODECRAFT.exe' `
    --set-version-string InternalName 'CODECRAFT' `
    --set-file-version "$($pkg.version).0" `
    --set-product-version $pkg.version
  if ($LASTEXITCODE -ne 0) { throw 'rcedit failed' }

  Write-Host '==> building installer and portable exe' -ForegroundColor Cyan
  npx electron-builder --win nsis portable --prepackaged (Resolve-Path 'release\win-unpacked').Path
  if ($LASTEXITCODE -ne 0) { throw 'electron-builder nsis failed' }

  Get-ChildItem release -File | Select-Object Name, @{ n = 'MB'; e = { [math]::Round($_.Length / 1MB, 1) } }
  Write-Host '==> done' -ForegroundColor Green
}
finally {
  Pop-Location
}
