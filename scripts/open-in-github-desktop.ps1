<#
.SYNOPSIS
  Open a repository folder in GitHub Desktop.
.PARAMETER Path
  Repository root; defaults to this script's parent folder.
#>
[CmdletBinding()]
param([string]$Path)

$ErrorActionPreference = 'Stop'
if (-not $Path) { $Path = Split-Path -Parent $PSScriptRoot }
$resolved = (Resolve-Path $Path).Path
$urlPath = $resolved.Replace([char]92, [char]47)
$uri = 'x-github-client://openRepo/' + [uri]::EscapeDataString($urlPath)
Write-Host "Opening GitHub Desktop: $resolved"
Start-Process $uri
