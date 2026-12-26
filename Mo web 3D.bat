@echo off
title KDL Ba Dong - Mo hinh 3D
cd /d "%~dp0"
set PORT=8765

rem Neu may chu da chay san thi chi mo trinh duyet
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if %errorlevel%==0 goto open

rem Tim Python
set PY=
where python >nul 2>nul && set PY=python
if not defined PY where py >nul 2>nul && set PY=py
if not defined PY (
  echo Khong tim thay Python. Hay cai Python tu https://www.python.org/downloads/ ^(tick "Add python.exe to PATH"^) roi chay lai file nay.
  pause
  exit /b 1
)

echo Dang khoi dong may chu web tai http://localhost:%PORT% ...
start "KDL Ba Dong - may chu web (dong cua so nay de tat)" /min %PY% -m http.server %PORT% --bind 127.0.0.1
ping -n 3 127.0.0.1 >nul

:open
start "" "http://localhost:%PORT%/"
echo Da mo trinh duyet. De tat may chu, dong cua so "KDL Ba Dong - may chu web" dang thu nho tren thanh tac vu.
ping -n 6 127.0.0.1 >nul
