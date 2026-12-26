<#
.SYNOPSIS
  Builds the static site into dist/ with Astro and serves it locally.
  The window stays open and shows the server URL.

.PARAMETER BuildOnly
  Only build; do not start the server.

.PARAMETER Serve
  Kept for compatibility: serving is now the default.
#>
param(
    [switch]$BuildOnly,
    [switch]$Serve
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# Keeps a double-clicked window open; skipped when there is no keyboard input.
function Wait-BeforeClose {
    if (-not [Console]::IsInputRedirected) {
        Read-Host "`nPress Enter to close" | Out-Null
    }
}

# npm is not a cmdlet, so a failure does not stop the script by itself.
function Invoke-Npm {
    # npm.cmd, not npm: npm.ps1 re-reads the source line and would receive the literal "@args".
    npm.cmd @args
    if ($LASTEXITCODE -ne 0) { throw "npm $args failed (exit code $LASTEXITCODE)" }
}

try {
    if (-not (Test-Path "node_modules")) {
        Invoke-Npm install
    }

    Invoke-Npm run build

    if ($BuildOnly) {
        Write-Host "`nSite built in $root\dist" -ForegroundColor Green
    }
    else {
        # First free port from 8080, so the URL printed below is the real one.
        $port = 8080
        while (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { $port++ }

        Write-Host "`nServer running at http://localhost:$port/" -ForegroundColor Green
        Write-Host "Press Ctrl+C to stop it.`n"
        Invoke-Npm run preview '--' --port $port
    }
}
catch {
    Write-Host "`nDeploy failed: $_" -ForegroundColor Red
    Wait-BeforeClose
    exit 1
}

Wait-BeforeClose
