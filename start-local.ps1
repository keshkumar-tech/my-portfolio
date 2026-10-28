# ---------------------------------------------------------------------------
# start-local.ps1 - start the whole portfolio app for LOCAL testing.
#
# Runs both servers in the background and waits until each one actually answers
# before reporting success, so you never have to guess whether the app is up.
#
#   Backend  (Django) -> http://127.0.0.1:8000
#   Frontend (Vite)   -> http://localhost:5173
#
# Usage:
#   .\start-local.ps1            # start both
#   .\start-local.ps1 -Stop      # stop both
# ---------------------------------------------------------------------------

param([switch]$Stop)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

function Stop-LocalServers {
    Write-Host "Stopping local servers..." -ForegroundColor Yellow
    Get-Process python -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Get-Process node   -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Host "Stopped." -ForegroundColor Green
}

if ($Stop) {
    Stop-LocalServers
    return
}

# Clean slate so a stale process never holds port 8000 / 5173.
Stop-LocalServers
Start-Sleep -Seconds 2

# ---------------------------------------------------------------------------
# Backend
# ---------------------------------------------------------------------------
$backend = Join-Path $root 'backend'
Write-Host "Starting backend (Django)..." -ForegroundColor Cyan

# DEBUG=True is pinned in backend/.env, so a stray `DEBUG=release` exported by
# other tooling can no longer flip this into production mode.
Start-Process -FilePath 'python' `
    -ArgumentList 'manage.py', 'runserver', '127.0.0.1:8000', '--noreload' `
    -WorkingDirectory $backend -WindowStyle Minimized

# ---------------------------------------------------------------------------
# Frontend
# ---------------------------------------------------------------------------
$frontend = Join-Path $root 'frontend'
Write-Host "Starting frontend (Vite)..." -ForegroundColor Cyan

Start-Process -FilePath 'npm.cmd' `
    -ArgumentList 'run', 'dev' `
    -WorkingDirectory $frontend -WindowStyle Minimized

# ---------------------------------------------------------------------------
# Wait until both actually answer (up to ~60s each).
# ---------------------------------------------------------------------------
function Wait-ForUrl($url, $name, $seconds = 60) {
    for ($i = 0; $i -lt $seconds; $i++) {
        try {
            $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3
            if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) {
                Write-Host ("  [OK]   {0,-9} {1}" -f $name, $url) -ForegroundColor Green
                return $true
            }
        } catch { }
        Start-Sleep -Seconds 1
    }
    Write-Host ("  [FAIL] {0,-9} {1} did not respond in {2}s" -f $name, $url, $seconds) -ForegroundColor Red
    return $false
}

Write-Host ""
Write-Host "Waiting for servers to come up..." -ForegroundColor Cyan
$backendOk  = Wait-ForUrl 'http://127.0.0.1:8000/api/' 'Backend'
$frontendOk = Wait-ForUrl 'http://localhost:5173/'  'Frontend'

Write-Host ""
if ($backendOk -and $frontendOk) {
    Write-Host "=========================================" -ForegroundColor Green
    Write-Host "  Local app is ready" -ForegroundColor Green
    Write-Host "=========================================" -ForegroundColor Green
    Write-Host "  Frontend : http://localhost:5173"
    Write-Host "  Backend  : http://127.0.0.1:8000"
    Write-Host "  Admin    : http://127.0.0.1:8000/admin/"
    Write-Host ""
    Write-Host "  Login    : skeshkumar918@gmail.com / Admin@123"
    Write-Host ""
    Write-Host "  Stop     : .\start-local.ps1 -Stop"
} else {
    Write-Host "One or more servers failed to start. Check the messages above." -ForegroundColor Red
}