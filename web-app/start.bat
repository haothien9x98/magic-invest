@echo off
cd /d "%~dp0"
if "%PORT%"=="" set PORT=3456
echo Starting Magic Trader Academy - ICT Command Center on http://127.0.0.1:%PORT%
start "" cmd /c "ping -n 2 127.0.0.1 >nul && start http://127.0.0.1:%PORT%"
node server.js
