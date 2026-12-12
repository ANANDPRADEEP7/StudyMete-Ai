param(
    [string]$EnvFile = (Join-Path $PSScriptRoot "..\backend\.env"),
    [string]$BackupDir = (Join-Path $PSScriptRoot "..\backups\mysql"),
    [string]$MySqlDumpPath = "",
    [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $EnvFile)) {
    throw "Env file not found: $EnvFile"
}

function Get-DotEnvValue {
    param([string]$Path, [string]$Key)
    $match = Get-Content $Path | Where-Object { $_ -match "^\s*$([regex]::Escape($Key))=" } | Select-Object -Last 1
    if (-not $match) { return "" }
    $val = ($match -split "=", 2)[1].Trim()
    if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
        $val = $val.Substring(1, $val.Length - 2)
    }
    return $val
}

$dbHost = Get-DotEnvValue -Path $EnvFile -Key "DB_HOST"
$dbPort = Get-DotEnvValue -Path $EnvFile -Key "DB_PORT"
$dbName = Get-DotEnvValue -Path $EnvFile -Key "DB_DATABASE"
$dbUser = Get-DotEnvValue -Path $EnvFile -Key "DB_USERNAME"
$dbPass = Get-DotEnvValue -Path $EnvFile -Key "DB_PASSWORD"

if ([string]::IsNullOrWhiteSpace($dbHost)) { $dbHost = "127.0.0.1" }
if ([string]::IsNullOrWhiteSpace($dbPort)) { $dbPort = "3306" }
if ([string]::IsNullOrWhiteSpace($dbName) -or [string]::IsNullOrWhiteSpace($dbUser)) {
    throw "DB_DATABASE and DB_USERNAME must be defined in $EnvFile"
}

if ([string]::IsNullOrWhiteSpace($MySqlDumpPath)) {
    $cmd = Get-Command "mysqldump" -ErrorAction SilentlyContinue
    if ($cmd) {
        $MySqlDumpPath = $cmd.Source
    } elseif (Test-Path "C:\xampp 1\mysql\bin\mysqldump.exe") {
        $MySqlDumpPath = "C:\xampp 1\mysql\bin\mysqldump.exe"
    } elseif (Test-Path "C:\xampp\mysql\bin\mysqldump.exe") {
        $MySqlDumpPath = "C:\xampp\mysql\bin\mysqldump.exe"
    } else {
        throw "mysqldump.exe not found. Pass -MySqlDumpPath explicitly."
    }
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$timestamp = (Get-Date).ToUniversalTime().ToString("yyyyMMdd_HHmmssZ")
$sqlFile = Join-Path $BackupDir "${dbName}_${timestamp}.sql"
$zipFile = "${sqlFile}.zip"

$previousPwd = $env:MYSQL_PWD
try {
    if (-not [string]::IsNullOrEmpty($dbPass)) {
        $env:MYSQL_PWD = $dbPass
    } else {
        Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
    }

    & $MySqlDumpPath `
        "--host=$dbHost" `
        "--port=$dbPort" `
        "--user=$dbUser" `
        "--single-transaction" `
        "--routines" `
        "--triggers" `
        "--quick" `
        "--result-file=$sqlFile" `
        $dbName

    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $sqlFile)) {
        throw "mysqldump failed with exit code $LASTEXITCODE"
    }

    $sqlInfo = Get-Item $sqlFile
    if ($sqlInfo.Length -eq 0) {
        Remove-Item $sqlFile -Force
        throw "Generated SQL dump is empty."
    }

    Compress-Archive -Path $sqlFile -DestinationPath $zipFile -CompressionLevel Optimal -Force
    Remove-Item $sqlFile -Force
}
finally {
    if ($null -ne $previousPwd) {
        $env:MYSQL_PWD = $previousPwd
    } else {
        Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
    }
}

$cutoff = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem -Path $BackupDir -Filter "${dbName}_*.sql.zip" |
    Where-Object { $_.LastWriteTime -lt $cutoff } |
    Remove-Item -Force

$zipInfo = Get-Item $zipFile
Write-Output ("Backup created: {0} ({1:N1} KB)" -f $zipInfo.FullName, ($zipInfo.Length / 1KB))

