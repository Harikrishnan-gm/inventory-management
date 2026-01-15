@echo off
echo ========================================
echo Inventory Management System - Test Suite
echo ========================================
echo.

REM Check if server is running
echo [1/5] Checking if server is running...
curl -s http://localhost:3000/health >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Server is not running!
    echo Please start the server first: npm run dev
    pause
    exit /b 1
)
echo [OK] Server is running
echo.

REM Test 1: Health check
echo [2/5] Testing health endpoint...
curl -s http://localhost:3000/health
echo.
echo.

REM Test 2: Get business details
echo [3/5] Getting Business A details (FIFO mode)...
curl -s http://localhost:3000/business/b0000001-0000-0000-0000-000000000001
echo.
echo.

REM Test 3: Get stock summary
echo [4/5] Getting stock summary for Product A...
curl -s "http://localhost:3000/inventory/summary?business_id=b0000001-0000-0000-0000-000000000001&product_id=p0000001-0000-0000-0000-000000000001"
echo.
echo.

REM Test 4: Create sale (FIFO)
echo [5/5] Creating sale (FIFO mode - 5 units)...
curl -s -X POST http://localhost:3000/sales ^
  -H "Content-Type: application/json" ^
  -d "{\"business_id\":\"b0000001-0000-0000-0000-000000000001\",\"product_id\":\"p0000001-0000-0000-0000-000000000001\",\"quantity\":5}"
echo.
echo.

echo ========================================
echo All tests completed!
echo Check the responses above for success: true
echo ========================================
pause
