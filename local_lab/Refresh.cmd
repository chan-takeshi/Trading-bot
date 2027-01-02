@echo off
setlocal
cd /d "%~dp0"
if not exist ".lab-env\Scripts\python.exe" (
  py -3 -m venv .lab-env || goto failed
)
".lab-env\Scripts\python.exe" -c "import tomllib, yfinance, pandas, tzdata" >nul 2>&1
if errorlevel 1 (
  ".lab-env\Scripts\python.exe" -m pip install yfinance pandas tzdata || goto failed
)
".lab-env\Scripts\python.exe" refresh.py || goto failed
pause
exit /b 0
:failed
echo Refresh failed. Check Python 3.11 or newer, the Python launcher and your internet connection.
pause
exit /b 1
