<#
.SYNOPSIS
  Interactive helper for everyday repository work from a terminal.

.DESCRIPTION
  Wraps the few git tasks a GitHub Desktop user repeats: status, commit,
  push, tag-and-release, and opening the repository in GitHub Desktop.
  Every action prints the exact git commands it runs.

.EXAMPLE
  pwsh -File scripts/manage.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Push-Location $repo

function Show-Menu {
  Write-Host ''
  Write-Host "dsh-new-stream :: $repo" -ForegroundColor Cyan
  Write-Host '  1) status'
  Write-Host '  2) commit all changes'
  Write-Host '  3) push to origin'
  Write-Host '  4) release a new version (bump + test + tag + push)'
  Write-Host '  5) open in GitHub Desktop'
  Write-Host '  6) recent commits and tags'
  Write-Host '  q) quit'
}

function Invoke-OpenDesktop {
  $urlPath = $repo.Replace([char]92, [char]47)
  $uri = 'x-github-client://openRepo/' + [uri]::EscapeDataString($urlPath)
  Start-Process $uri
}

try {
  while ($true) {
    Show-Menu
    $choice = Read-Host 'Select'
    switch ($choice) {
      '1' { git status --short --branch }
      '2' {
        git status --short
        $subject = Read-Host 'Commit subject'
        if ([string]::IsNullOrWhiteSpace($subject)) { Write-Host 'aborted: empty subject' -ForegroundColor Yellow; continue }
        git add -A
        git commit -m $subject
      }
      '3' { git push origin HEAD }
      '4' {
        $version = Read-Host 'Version to publish (e.g. 0.2.1)'
        if ([string]::IsNullOrWhiteSpace($version)) { Write-Host 'aborted: empty version' -ForegroundColor Yellow; continue }
        & (Join-Path $PSScriptRoot 'release.ps1') -Version $version
      }
      '5' { Invoke-OpenDesktop }
      '6' { git log --oneline -n 10; git tag --sort=-creatordate | Select-Object -First 10 }
      'q' { return }
      default { Write-Host 'unknown choice' -ForegroundColor Yellow }
    }
  }
} finally {
  Pop-Location
}
