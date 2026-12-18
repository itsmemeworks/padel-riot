@echo off
setlocal
cd /d "%~dp0"
echo Padel Riot  /  Cloudflare setup
where node >nul 2>&1 || goto neednode
where npm >nul 2>&1 || goto neednode
node -e "process.exit(+process.versions.node.split('.')[0] < 24 ? 1 : 0)" || goto neednode
echo Preparing the app. This can take a minute.
call npm ci --ignore-scripts --no-fund --no-audit --loglevel=error
if errorlevel 1 goto failed
call npm run cloudflare
if errorlevel 1 goto failed
echo You can close this window.
pause
exit /b 0
:neednode
echo Install Node.js 24 LTS or newer, then open this file again.
echo Get it at https://nodejs.org/en/download
pause
exit /b 1
:failed
echo Could not finish setup. Open this same file to try again.
pause
exit /b 1
