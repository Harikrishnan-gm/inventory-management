# MySQL Setup Script
# Run this to create the database and tables

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "MySQL Database Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Load environment variables
$envFile = ".\.env"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]+?)\s*=\s*(.+?)\s*$') {
            $name = $matches[1]
            $value = $matches[2]
            Set-Item -Path "env:$name" -Value $value
        }
    }
    Write-Host "✅ Loaded .env file" -ForegroundColor Green
} else {
    Write-Host "⚠️  .env file not found. Using defaults." -ForegroundColor Yellow
}

# Get configuration
$DB_HOST = if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }
$DB_PORT = if ($env:DB_PORT) { $env:DB_PORT } else { "3306" }
$DB_NAME = if ($env:DB_NAME) { $env:DB_NAME } else { "inventory_db" }
$DB_USER = if ($env:DB_USER) { $env:DB_USER } else { "root" }
$DB_PASSWORD = if ($env:DB_PASSWORD) { $env:DB_PASSWORD } else { "root" }

Write-Host "Configuration:" -ForegroundColor Cyan
Write-Host "  Host: $DB_HOST" -Foreground Color White
Write-Host "  Port: $DB_PORT" -ForegroundColor White
Write-Host "  Database: $DB_NAME" -ForegroundColor White
Write-Host "  User: $DB_USER" -ForegroundColor White
Write-Host ""

# Check if mysql command is available
try {
    $mysqlVersion = mysql --version 2>$null
    Write-Host "✅ MySQL client found: $mysqlVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ MySQL client not found in PATH" -ForegroundColor Red
    Write-Host "Please install MySQL and add it to your PATH" -ForegroundColor Yellow
    Write-Host "Download from: https://dev.mysql.com/downloads/mysql/" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "Step 1: Creating database..." -ForegroundColor Cyan

# Create database
$createDbSql = "CREATE DATABASE IF NOT EXISTS $DB_NAME CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
$createDbCommand = "mysql -h$DB_HOST -P$DB_PORT -u$DB_USER -p$DB_PASSWORD -e `"$createDbSql`""

try {
    Invoke-Expression $createDbCommand 2>&1 | Out-Null
    Write-Host "✅ Database '$DB_NAME' created/verified" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to create database" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 2: Creating tables and importing schema..." -ForegroundColor Cyan

# Import schema
$schemaFile = ".\database\schema.sql"
if (Test-Path $schemaFile) {
    $importCommand = "mysql -h$DB_HOST -P$DB_PORT -u$DB_USER -p$DB_PASSWORD $DB_NAME < `"$schemaFile`""
    
    try {
        Invoke-Expression $importCommand 2>&1 | Out-Null
        Write-Host "✅ Schema imported successfully" -ForegroundColor Green
    } catch {
        Write-Host "❌ Failed to import schema" -ForegroundColor Red
        Write-Host $_.Exception.Message -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "❌ Schema file not found: $schemaFile" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 3: Verifying tables..." -ForegroundColor Cyan

# Verify tables
$verifyCommand = "mysql -h$DB_HOST -P$DB_PORT -u$DB_USER -p$DB_PASSWORD $DB_NAME -e `"SHOW TABLES;`""
$tables = Invoke-Expression $verifyCommand 2>&1

Write-Host "✅ Tables created:" -ForegroundColor Green
Write-Host $tables -ForegroundColor White

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✅ Database setup complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Run: npm run dev" -ForegroundColor White
Write-Host "2. Test APIs with Postman collection" -ForegroundColor White
Write-Host ""
