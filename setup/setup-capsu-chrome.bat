@echo off

title CAPSU Connect LAN Setup

echo.
echo ==============================================
echo        CAPSU CONNECT LAN SETUP
echo ==============================================
echo.

echo This will configure Chrome for:
echo.
echo http://192.168.254.154:3000
echo.

echo Administrator permission is required.
echo.

powershell.exe ^
    -NoProfile ^
    -ExecutionPolicy Bypass ^
    -File "%~dp0setup-capsu-chrome.ps1"

echo.
echo ==============================================
echo Setup finished.
echo ==============================================
echo.

pause