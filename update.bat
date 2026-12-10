@echo off
setlocal EnableDelayedExpansion
chcp 65001 >nul
set "RH_EXT_DIR=%~dp0"
set "RH_ARGS=%*"

(
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$ErrorActionPreference = 'Stop'; " ^
    "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; " ^
    "$extDir = $env:RH_EXT_DIR.TrimEnd('\'); " ^
    "$manifestPath = Join-Path $extDir 'manifest.json'; " ^
    "$force = ($env:RH_ARGS -match '(^|\s)--force(\s|$)'); " ^
    "if (-not (Test-Path -LiteralPath $manifestPath)) { throw ('Khong tim thay manifest.json trong: ' + $extDir); } " ^
    "function Parse-Ver([string]$v) { " ^
    "  $clean = (($v -replace '^[vV]', '').Trim() -split '[-+]')[0]; " ^
    "  if ($clean -notmatch '^\d+(?:\.\d+){0,3}$') { return $null; } " ^
    "  return @($clean.Split('.') | ForEach-Object { [int]$_ }); " ^
    "} " ^
    "function Cmp-Ver([string]$a, [string]$b) { " ^
    "  $pa = Parse-Ver $a; $pb = Parse-Ver $b; " ^
    "  if (-not $pa -or -not $pb) { return 0; } " ^
    "  $len = [Math]::Max($pa.Length, $pb.Length); " ^
    "  for ($i = 0; $i -lt $len; $i++) { " ^
    "    $l = if ($i -lt $pa.Length) { $pa[$i] } else { 0 }; " ^
    "    $r = if ($i -lt $pb.Length) { $pb[$i] } else { 0 }; " ^
    "    if ($l -gt $r) { return 1; } if ($l -lt $r) { return -1; } " ^
    "  } return 0; " ^
    "} " ^
    "Write-Host '=========================================='; " ^
    "Write-Host '  Rewards Helper - Cap nhat 1-click (Windows)'; " ^
    "Write-Host '=========================================='; " ^
    "Write-Host 'Dang kiem tra phien ban moi tu GitHub...'; " ^
    "$localManifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json; " ^
    "$currentVer = ([string]$localManifest.version -replace '^[vV]', '').Trim(); " ^
    "$versionUrl = 'https://raw.githubusercontent.com/duyaivy/Rewards_Helper/main/version.json'; " ^
    "$remoteManifest = Invoke-RestMethod -Uri $versionUrl -TimeoutSec 20 -Headers @{ 'Cache-Control' = 'no-cache' }; " ^
    "$latestVer = ([string]$remoteManifest.version -replace '^[vV]', '').Trim(); " ^
    "if (-not (Parse-Ver $latestVer)) { throw 'Dinh dang version tu xa khong hop le.'; } " ^
    "$dlUrl = ([string]$remoteManifest.downloadUrl).Trim(); " ^
    "if (-not $dlUrl.StartsWith('https://github.com/duyaivy/Rewards_Helper/') -or $dlUrl -notmatch '\.zip(\?.*)?$' -or $dlUrl -match '\s') { " ^
    "  throw ('Link tai khong hop le: ' + $dlUrl); " ^
    "} " ^
    "if (-not $force -and (Cmp-Ver $latestVer $currentVer) -le 0) { " ^
    "  Write-Host ('Ban dang dung phien ban moi nhat (v' + $currentVer + ').'); " ^
    "  exit 0; " ^
    "} " ^
    "Write-Host ('Tim thay ban moi: v' + $latestVer + ' (hien tai: v' + $currentVer + ')'); " ^
    "$tmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ('rh-update-' + [Guid]::NewGuid().ToString('N')); " ^
    "New-Item -ItemType Directory -Path $tmpDir | Out-Null; " ^
    "try { " ^
    "  $zipPath = Join-Path $tmpDir 'update.zip'; " ^
    "  $extractDir = Join-Path $tmpDir 'extract'; " ^
    "  Write-Host 'Dang tai goi cap nhat...'; " ^
    "  Invoke-WebRequest -Uri $dlUrl -OutFile $zipPath -TimeoutSec 120 -UseBasicParsing; " ^
    "  Expand-Archive -LiteralPath $zipPath -DestinationPath $extractDir -Force; " ^
    "  if (-not (Test-Path -LiteralPath (Join-Path $extractDir 'manifest.json'))) { " ^
    "    throw 'Goi cap nhat khong hop le (thieu manifest.json o thu muc goc).'; " ^
    "  } " ^
    "  Copy-Item -Path (Join-Path $extractDir '*') -Destination $extDir -Recurse -Force; " ^
    "  Write-Host ''; " ^
    "  Write-Host ('[Thanh cong] Da cap nhat Rewards Helper tu v' + $currentVer + ' len v' + $latestVer + '!'); " ^
    "  Write-Host 'Buoc cuoi: Mo chrome://extensions (hoac edge://extensions) -> bam Tai lai.'; " ^
    "} finally { " ^
    "  if (Test-Path -LiteralPath $tmpDir) { Remove-Item -LiteralPath $tmpDir -Recurse -Force -ErrorAction SilentlyContinue; } " ^
    "}"
  set "RH_EXIT=!ERRORLEVEL!"
  echo.
  pause
  exit /b !RH_EXIT!
)
