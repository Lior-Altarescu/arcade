@echo off
cd /d "%~dp0"
if exist "dist\server.cjs" (
  node dist\server.cjs --open
) else (
  node server.cjs --open
)
if errorlevel 1 pause
