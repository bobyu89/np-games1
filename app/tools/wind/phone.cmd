@echo off
chcp 65001 >nul
where node.exe >nul 2>nul
if errorlevel 1 (
  echo This optional Wi-Fi helper needs Node.js. You can open the game HTML directly.
  pause
  exit /b 1
)
node.exe "%~dp0phone.mjs"
if errorlevel 1 pause
