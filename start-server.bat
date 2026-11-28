@echo off
REM Free-Screen-Visuals - local web server (fixes YouTube "Error 153")
cd /d "%~dp0"
set PORT=8000
start "" http://localhost:%PORT%/
where py >nul 2>nul && (py -m http.server %PORT% & goto :eof)
where python >nul 2>nul && (python -m http.server %PORT% & goto :eof)
echo Python was not found. Install it from https://www.python.org/downloads/ and run this file again.
pause
