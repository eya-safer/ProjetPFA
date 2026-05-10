# Start the local development stack without Docker.
# Prerequisites:
# - PostgreSQL is running locally on port 5432
# - Database "prescription_db" exists
# - Default credentials are postgres / 123456, unless DB_URL, DB_USER or DB_PASSWORD are set

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Starting local stack without Docker" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path ".\back\mvnw.cmd")) {
    Write-Host "Error: run this script from the project root." -ForegroundColor Red
    exit 1
}

function Start-ServiceWindow {
    param(
        [string]$Title,
        [string]$Command
    )

    Write-Host "Starting: $Title" -ForegroundColor Yellow
    $ps = [System.Diagnostics.ProcessStartInfo]::new()
    $ps.FileName = "powershell.exe"
    $ps.Arguments = "-NoExit", "-Command", $Command
    $ps.UseShellExecute = $false
    [System.Diagnostics.Process]::Start($ps) | Out-Null
    Start-Sleep -Milliseconds 700
}

Start-ServiceWindow -Title "AI Service (FastAPI)" -Command "
    Set-Location '$PSScriptRoot\ai-service'
    python -m pip install -q -r requirements.txt
    python app.py
"

Start-Sleep -Seconds 3

Start-ServiceWindow -Title "Backend (Spring Boot)" -Command "
    Set-Location '$PSScriptRoot\back'
    .\mvnw.cmd spring-boot:run
"

Start-Sleep -Seconds 3

Start-ServiceWindow -Title "Frontend (Expo)" -Command "
    Set-Location '$PSScriptRoot\front2'
    npm start
"

Write-Host ""
Write-Host "Local services are starting:" -ForegroundColor Green
Write-Host "  AI service : http://localhost:5000" -ForegroundColor Gray
Write-Host "  Backend    : http://localhost:8082" -ForegroundColor Gray
Write-Host "  Frontend   : Expo terminal opened by npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "Check status with: python check_services.py" -ForegroundColor Cyan
