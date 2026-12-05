<#
.SYNOPSIS
  Publish a new release: bump package.json, verify, commit, tag, push.

.DESCRIPTION
  Run from anywhere; the script locates the repository root itself.
  It refuses to run on a dirty working tree so a release always maps to one
  reviewable commit.

.PARAMETER Version
  Semver to publish, e.g. 0.2.1 or 0.3.0-rc.1.

.PARAMETER SkipTests
  Skip typecheck and unit tests (build still runs).

.PARAMETER Message
  Custom commit subject; defaults to "chore(release): v<version>".

.EXAMPLE
  pwsh -File scripts/release.ps1 -Version 0.2.1
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Version,
  [switch]$SkipTests,
  [string]$Message
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Push-Location $repo
try {
  if (-not (Test-Path '.git')) { throw "Not a git repository: $repo" }
  if ($Version -notmatch '^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$') {
    throw "Version must look like 1.2.3 or 1.2.3-rc.1 (got: $Version)"
  }

  $dirty = git status --porcelain
  if ($dirty) {
    Write-Host 'Working tree is dirty; commit or stash first:' -ForegroundColor Yellow
    Write-Host $dirty
    throw 'dirty working tree'
  }

  $pkgPath = Join-Path $repo 'package.json'
  $raw = Get-Content $pkgPath -Raw
  if ($raw -notmatch '"version"\s*:\s*"([^"]+)"') { throw 'package.json has no version field' }
  $old = $Matches[1]
  $raw = [regex]::Replace($raw, '("version"\s*:\s*")[^"]+(")', { param($m) $m.Groups[1].Value + $Version + $m.Groups[2].Value }, 1)
  Set-Content -Path $pkgPath -Value $raw -NoNewline -Encoding utf8

  if (-not $SkipTests) {
    Write-Host '== typecheck ==' -ForegroundColor Cyan
    pnpm typecheck
    if ($LASTEXITCODE -ne 0) { throw 'typecheck failed' }
    Write-Host '== test ==' -ForegroundColor Cyan
    pnpm test
    if ($LASTEXITCODE -ne 0) { throw 'tests failed' }
  }
  Write-Host '== build ==' -ForegroundColor Cyan
  pnpm build
  if ($LASTEXITCODE -ne 0) { throw 'build failed' }

  git add package.json
  $subject = if ($Message) { $Message } else { "chore(release): v$Version" }
  git commit -m $subject
  git tag -a "v$Version" -m "v$Version"
  git push origin HEAD
  git push origin "v$Version"

  Write-Host "Released v$Version (was $old)." -ForegroundColor Green
} finally {
  Pop-Location
}
