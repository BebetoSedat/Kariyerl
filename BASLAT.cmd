@echo off
cd /d "%~dp0"
if not exist node_modules (
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Kariyerly: http://127.0.0.1:5173
echo Bu pencere acik kaldigi surece site calisir.
call npm run dev
pause
