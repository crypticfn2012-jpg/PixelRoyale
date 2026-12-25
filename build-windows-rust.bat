@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

set "REPO_URL=https://github.com/crypticfn2012-jpg/PixelRoyale.git"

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

for /f "delims=" %%i in ('git branch --show-current 2^>nul') do set "CURRENT_BRANCH=%%i"
if not "%CURRENT_BRANCH%"=="main" (
  echo This build must be run from the main branch.
  echo Current branch: %CURRENT_BRANCH%
  pause
  exit /b 1
)

echo Checking for local source changes...
git diff --quiet
if errorlevel 1 goto :dirty_tree
git diff --cached --quiet
if errorlevel 1 goto :dirty_tree

set "HAS_UNTRACKED="
for /f "delims=" %%i in ('git ls-files --others --exclude-standard') do (
  set "UNTRACKED_PATH=%%i"
  echo(!UNTRACKED_PATH!| findstr /I /B /C:"node_modules/" /C:"desktop/node_modules/" /C:"desktop/package-lock.json" /C:"desktop/dist/" /C:"desktop/build/" /C:"desktop/src-tauri/target/" /C:"desktop/src-tauri/resources/game/" /C:"desktop/src-tauri/gen/" /C:"desktop/src-tauri/Cargo.lock" /C:"desktop/src-tauri/icons/icon.ico" >nul
  if errorlevel 1 (
    echo Untracked source file: !UNTRACKED_PATH!
    set "HAS_UNTRACKED=1"
  )
)
if defined HAS_UNTRACKED goto :dirty_tree

echo Setting origin to the official PixelRoyale repository...
git remote get-url origin >nul 2>nul
if errorlevel 1 (
  git remote add origin "%REPO_URL%"
  if errorlevel 1 goto :update_failed
) else (
  git remote set-url origin "%REPO_URL%"
  if errorlevel 1 goto :update_failed
)

echo Fetching the latest PixelRoyale main branch...
git fetch --prune origin main
if errorlevel 1 goto :update_failed

echo Updating local main...
git merge-base --is-ancestor HEAD origin/main
if not errorlevel 1 goto :fast_forward

echo Local main has commits that do not fast-forward to the official main branch.
echo Saving the current commit on a backup branch before updating...
set "BACKUP_BRANCH=backup/pre-rust-build-%RANDOM%-%RANDOM%"
git branch "!BACKUP_BRANCH!" HEAD
if errorlevel 1 goto :update_failed
git reset --hard origin/main
if errorlevel 1 goto :update_failed
echo Your previous local commit is preserved on: !BACKUP_BRANCH!
goto :updated

:fast_forward
git merge --ff-only origin/main
if errorlevel 1 goto :update_failed

:updated
echo.
echo Updated to:
git log -1 --oneline
echo.

echo Installing desktop build tools...
cd /d "%~dp0desktop"
if errorlevel 1 goto :failed
call npm install
if errorlevel 1 goto :failed

echo.
echo Preparing the latest game files and compiling the Rust installer...
call npm run build:rust
if errorlevel 1 goto :failed

echo.
echo BUILD COMPLETE
echo Installer output: desktop\src-tauri\target\release\bundle\nsis\
echo.
explorer "%~dp0desktop\src-tauri\target\release\bundle\nsis"
pause
exit /b 0

:dirty_tree
echo.
echo Your checkout contains edited source files or unrelated untracked files.
echo Commit or move those files before building. Generated desktop build folders are ignored.
pause
exit /b 1

:update_failed
echo.
echo Could not update from the official PixelRoyale repository.
echo Check your internet connection and GitHub access. Your previous local commit was not deleted.
pause
exit /b 1

:failed
cd /d "%~dp0"
echo.
echo BUILD FAILED. Read the error above and check desktop\README.md.
pause
exit /b 1
