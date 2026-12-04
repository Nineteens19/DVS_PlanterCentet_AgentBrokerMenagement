@echo off
title DVS Managed Agent Broker - Local Demo
set "NODE_DIR=C:\Users\nattawat.r\Desktop\node-v26.13.0-win-x64"
set "PATH=%NODE_DIR%;%PATH%"

cd /d "%~dp0src\frontend"

if not exist node_modules (
  echo Installing dependencies...
  call npm.cmd install
)

rem Open the browser after the server has had time to start
start "" cmd /c "timeout /t 8 /nobreak >nul & start http://localhost:3000/login"

echo Starting dev server at http://localhost:3000/login
echo Close this window to stop the server.
call npm.cmd run dev
pause
