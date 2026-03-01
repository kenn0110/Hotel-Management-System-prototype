<#
PowerShell helper to download Chart.js into Assets/vendor/chart.min.js
Usage: Open PowerShell in project root and run: .\scripts\vendor_chart.ps1
#>
param(
    [string]$Version = '4.4.1',
    [string]$OutDir = 'Assets/vendor'
)

$ErrorActionPreference = 'Stop'

$baseUrl = "https://cdn.jsdelivr.net/npm/chart.js@$Version/dist/chart.min.js"
$targetDir = Join-Path -Path (Get-Location) -ChildPath $OutDir
$targetFile = Join-Path -Path $targetDir -ChildPath 'chart.min.js'

if(-not (Test-Path $targetDir)){
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

Write-Host "Downloading Chart.js v$Version from $baseUrl to $targetFile" -ForegroundColor Cyan
try{
    Invoke-WebRequest -Uri $baseUrl -OutFile $targetFile -UseBasicParsing
    Write-Host "Downloaded Chart.js to $targetFile" -ForegroundColor Green
    Write-Host "You can now open the pages offline; manager-dashboard.html will prefer the local copy." -ForegroundColor Green
}catch{
    Write-Host "Failed to download Chart.js: $_" -ForegroundColor Red
    exit 1
}
