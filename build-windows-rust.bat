@echo off
setlocal
cd /d "%~dp0"

echo ==========================================
echo PixelRoyale - Rust Windows build
echo ==========================================
echo.
where git >nul 2>nul
if errorlevel 1 (
  echo Git is required. Install Git for Windows first.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js LTS is required. Install it from https://nodejs.org/
  pause
  exit /b 1
)
where cargo >nul 2>nul
if errorlevel 1 (
  echo Rust is required. Install rustup from https://rustup.rs/
  pause
  exit /b 1
)

for /f %%i in ('git branch --show-current') do set CURRENT_BRANCH=%%i
if not "%CURRENT_BRANCH%"=="main" (
  echo Switch to the main branch before running this build script.
  pause
  exit /b 1
)

echo Updating source from main...
git pull --ff-only origin main
if errorlevel 1 (
  echo Could not update. Make sure this is a clean Git checkout on main.
  pause
  exit /b 1
)

echo Installing desktop build tools...
cd desktop
call npm install
if errorlevel 1 goto :failed

echo Preparing current game files and compiling the Rust desktop installer...
call npm run build:rust
if errorlevel 1 goto :failed

echo.
echo BUILD COMPLETE
echo Installer output: desktop\src-tauri\target\release\bundle\nsis\
echo.
explorer "src-tauri\target\release\bundle\nsis"
pause
exit /b 0

:failed
echo.
echo BUILD FAILED. Read the error above and check the setup instructions in desktop\README.md.
pause
exit /b 1
