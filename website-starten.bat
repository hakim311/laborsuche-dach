@echo off
title Laborsuche - dieses Fenster offen lassen
cd /d "%~dp0"
echo Die Website startet. Dieses Fenster offen lassen.
start "" /min cmd /c "ping -n 4 127.0.0.1 >nul & start http://localhost:8000"
if exist "%USERPROFILE%\anaconda3\python.exe" (
  "%USERPROFILE%\anaconda3\python.exe" -m http.server 8000 --bind 127.0.0.1
) else (
  python -m http.server 8000 --bind 127.0.0.1
)
pause
