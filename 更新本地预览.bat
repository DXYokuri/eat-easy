@echo off
setlocal
cd /d "%~dp0"

set "NODE_CMD="
where node >nul 2>nul && set "NODE_CMD=node"
if not defined NODE_CMD if exist "D:\game\node.exe" set "NODE_CMD=D:\game\node.exe"

if not defined NODE_CMD (
  echo Cannot find Node.js. Install Node.js or place node.exe at D:\game\node.exe.
  pause
  exit /b 1
)

"%NODE_CMD%" build-local-preview.mjs
if errorlevel 1 (
  echo The local preview could not be updated.
  pause
  exit /b 1
)

start "" "%~dp0index.html"
endlocal
