@echo off
rem Open this repository in GitHub Desktop.
setlocal
for %%I in ("%~dp0..") do set "REPO=%%~fI"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0open-in-github-desktop.ps1" -Path "%REPO%"
endlocal
