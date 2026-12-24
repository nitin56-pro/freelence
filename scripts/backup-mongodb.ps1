$ErrorActionPreference = 'Stop'

$serverDirectory = Join-Path $PSScriptRoot '..\server'
$envFile = Join-Path $serverDirectory '.env'

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]*)=(.*)$') {
            [Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim(), 'Process')
        }
    }
}

if (-not $env:MONGO_URI) {
    throw 'MONGO_URI is not configured. Set it in server/.env or the process environment.'
}

$mongodump = Get-Command mongodump -ErrorAction SilentlyContinue
if (-not $mongodump) {
    throw 'mongodump is not installed or is not available on PATH.'
}

$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$outputDirectory = Join-Path $PSScriptRoot "..\backups\$timestamp"
New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null

& $mongodump.Source --uri=$env:MONGO_URI --gzip --out=$outputDirectory
if ($LASTEXITCODE -ne 0) {
    throw "MongoDB backup failed with exit code $LASTEXITCODE."
}

Write-Output "MongoDB backup created at $outputDirectory"
