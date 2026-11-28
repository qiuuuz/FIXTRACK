$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$venvPython = Join-Path $root ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPython)) {
    Write-Host "Membuat virtual environment .venv..."
    py -3.12 -m venv .venv
    if ($LASTEXITCODE -ne 0) { py -3.11 -m venv .venv }
    $venvPython = Join-Path $root ".venv\Scripts\python.exe"
}

& $venvPython -m pip install -q -r (Join-Path $root "backend\requirements.txt")
if ($LASTEXITCODE -ne 0) { throw "Gagal memasang dependency backend." }

if (-not (Test-Path (Join-Path $root "web\node_modules"))) {
    Push-Location (Join-Path $root "web")
    npm install
    Pop-Location
}

$backend = Start-Process -FilePath $venvPython `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--app-dir", "backend", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $root -PassThru

$frontend = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run", "dev", "--", "--host", "127.0.0.1" `
    -WorkingDirectory (Join-Path $root "web") -PassThru

Write-Host "Menjalankan FIXTRACK lokal..."
Write-Host "Backend:  http://127.0.0.1:8000"
Write-Host "Frontend: http://127.0.0.1:5173"
Write-Host "Tekan Ctrl+C untuk berhenti."

Start-Sleep -Seconds 3
Start-Process "http://127.0.0.1:5173"

try {
    Wait-Process -Id $backend.Id, $frontend.Id -ErrorAction SilentlyContinue
}
finally {
    foreach ($process in @($backend, $frontend)) {
        if ($null -ne $process -and -not $process.HasExited) {
            Stop-Process -Id $process.Id -Force
        }
    }
}
