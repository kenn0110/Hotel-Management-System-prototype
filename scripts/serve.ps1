# Helper to start a local static server for the project (PowerShell)
# Usage: Open PowerShell in project root and run: .\scripts\serve.ps1
param(
    [int]$Port = 8000
)

function Try-RunPython {
    try{
        python -V > $null 2>&1
        if($LASTEXITCODE -eq 0){
            Write-Host "Starting Python http.server on port $Port..." -ForegroundColor Green
            python -m http.server $Port
            return $true
        }
    }catch{}
    return $false
}

function Try-RunNpxHttpServer {
    try{
        npx --version > $null 2>&1
        if($LASTEXITCODE -eq 0){
            Write-Host "Starting npx http-server on port $Port..." -ForegroundColor Green
            npx http-server -p $Port
            return $true
        }
    }catch{}
    return $false
}

Write-Host "Attempting to start a static server for the current folder (port: $Port)" -ForegroundColor Cyan
if(Try-RunPython){ exit }
if(Try-RunNpxHttpServer){ exit }

Write-Host "No supported server tool found. Install Python or Node (npx) or run one of the commands from README_LOCAL_SERVER.md" -ForegroundColor Yellow
exit 1
