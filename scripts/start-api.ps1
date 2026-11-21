$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
try {
  $health = Invoke-RestMethod -Uri 'http://localhost:3001/api/health' -TimeoutSec 2
  if ($health.service -eq 'StepForger') {
    Write-Output 'StepForger API is already running at http://localhost:3001'
    exit 0
  }
} catch { }
$listener = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue
if ($listener) { throw 'Port 3001 is occupied. Stop the old API process and run this command again.' }
$logs = Join-Path $projectRoot 'build/server-logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
$process = Start-Process -FilePath (Get-Command node).Source -ArgumentList 'server/index.mjs' -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'stdout.log') -RedirectStandardError (Join-Path $logs 'stderr.log') -PassThru
for ($attempt = 0; $attempt -lt 20; $attempt++) {
  Start-Sleep -Milliseconds 250
  if ($process.HasExited) { throw (Get-Content (Join-Path $logs 'stderr.log') -Raw) }
  try {
    $health = Invoke-RestMethod -Uri 'http://localhost:3001/api/health' -TimeoutSec 1
    if ($health.service -eq 'StepForger') { Write-Output "StepForger API started at http://localhost:3001 (PID $($process.Id))"; exit 0 }
  } catch { }
}
throw 'API did not start. Check build/server-logs/stderr.log.'
