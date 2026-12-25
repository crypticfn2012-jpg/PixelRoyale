@echo off
setlocal EnableExtensions
set "REPO_URL=https://github.com/crypticfn2012-jpg/PixelRoyale.git"
set "BUILD_DIR=%LOCALAPPDATA%\PixelRoyale-Rust-Build"
set "DESKTOP_DIR=%BUILD_DIR%\desktop"
set "OUTPUT_DIR=%DESKTOP_DIR%\src-tauri\target\release\bundle\nsis"
set "RUST_TOOLCHAIN=stable-x86_64-pc-windows-msvc"
echo ==========================================
echo PixelRoyale - Rust Windows build
echo ==========================================
echo.
where git >nul 2>nul
if errorlevel 1 goto :no_git
where node >nul 2>nul
if errorlevel 1 goto :no_node
where rustup >nul 2>nul
if errorlevel 1 goto :no_rust
echo Using a dedicated clean PixelRoyale build folder:
echo %BUILD_DIR%
echo This works even if this BAT file was launched from another project folder.
echo.
if not exist "%BUILD_DIR%\.git\" goto :clone_repo
echo Checking the saved PixelRoyale build checkout...
git -C "%BUILD_DIR%" remote set-url origin "%REPO_URL%"
if errorlevel 1 goto :git_failed
goto :update_repo
:clone_repo
if exist "%BUILD_DIR%" (
  echo The build folder exists but is not a Git checkout.
  echo Move or rename this folder, then run this file again.
  goto :failed
)
echo Downloading the official PixelRoyale source...
git clone --branch main --single-branch "%REPO_URL%" "%BUILD_DIR%"
if errorlevel 1 goto :git_failed
:update_repo
echo Fetching the latest official main branch...
git -C "%BUILD_DIR%" fetch --prune origin main
if errorlevel 1 goto :git_failed
git -C "%BUILD_DIR%" checkout -B main origin/main
if errorlevel 1 goto :git_failed
git -C "%BUILD_DIR%" reset --hard origin/main
if errorlevel 1 goto :git_failed
git -C "%BUILD_DIR%" clean -fd
if errorlevel 1 goto :git_failed
if not exist "%BUILD_DIR%\index.html" goto :invalid_repo
if not exist "%DESKTOP_DIR%\package.json" goto :invalid_repo
if not exist "%BUILD_DIR%\scripts\prepare-tauri-game.mjs" goto :invalid_repo
echo.
echo Latest PixelRoyale source:
git -C "%BUILD_DIR%" log -1 --oneline
echo.
echo Checking and repairing the Rust MSVC toolchain...
echo This ensures Cargo, rustc and the Windows standard library are installed.
set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
rem The existing toolchain may have a broken rustup component manifest.
rem Remove this one toolchain cleanly, then install a fresh minimal MSVC toolchain.
rustup toolchain uninstall "%RUST_TOOLCHAIN%"
if errorlevel 1 (
  echo Rustup could not uninstall the damaged toolchain normally.
  echo Removing only its broken toolchain directory before reinstalling...
  if not defined RUSTUP_HOME set "RUSTUP_HOME=%USERPROFILE%\.rustup"
  if exist "%RUSTUP_HOME%\toolchains\%RUST_TOOLCHAIN%" rmdir /s /q "%RUSTUP_HOME%\toolchains\%RUST_TOOLCHAIN%"
  if exist "%RUSTUP_HOME%\toolchains\%RUST_TOOLCHAIN%" goto :rust_failed
)
rustup toolchain install "%RUST_TOOLCHAIN%" --profile minimal
if errorlevel 1 goto :rust_failed
set "RUSTUP_TOOLCHAIN=%RUST_TOOLCHAIN%"
cargo --version
if errorlevel 1 goto :rust_failed
rustc --version
if errorlevel 1 goto :rust_failed
echo.
echo Installing desktop build dependencies...
cd /d "%DESKTOP_DIR%"
if errorlevel 1 goto :build_failed
call npm install --no-audit --no-fund
if errorlevel 1 goto :build_failed
echo.
echo Copying the exact current browser game files into the Rust app...
call npm run build:rust
if errorlevel 1 goto :build_failed
if not exist "%OUTPUT_DIR%\" goto :missing_output
echo.
echo ==========================================
echo BUILD COMPLETE
echo ==========================================
echo Rust Windows installer:
echo %OUTPUT_DIR%
echo.
echo The EXE contains the game files from the PixelRoyale main branch shown above.
echo Browser and EXE clients use the same online multiplayer Worker.
explorer "%OUTPUT_DIR%"
pause
exit /b 0
:no_git
echo Git for Windows is required. Install it from https://git-scm.com/download/win
goto :failed
:no_node
echo Node.js LTS is required. Install it from https://nodejs.org/
goto :failed
:no_rust
echo Rustup is required. Install Rust from https://rustup.rs/
echo The installer must include rustup so this script can repair the toolchain.
echo Also install Microsoft C++ Build Tools with the Desktop development with C++ workload.
goto :failed
:rust_failed
echo.
echo Rust toolchain setup failed. Check your internet connection and Rust installation.
echo This script attempts to remove and reinstall the dedicated MSVC toolchain.
echo If it still fails, run this in Command Prompt:
echo rustup toolchain uninstall stable-x86_64-pc-windows-msvc
echo rmdir /s /q "%%USERPROFILE%%\.rustup\toolchains\stable-x86_64-pc-windows-msvc"
echo rustup toolchain install stable-x86_64-pc-windows-msvc --profile minimal
goto :failed
:invalid_repo
echo The downloaded folder does not look like the official PixelRoyale repository.
goto :failed
:missing_output
echo Build completed but the expected NSIS installer folder is missing.
goto :failed
:git_failed
echo.
echo Could not download or update the official PixelRoyale repository.
echo Check your internet connection and GitHub access.
goto :failed
:build_failed
cd /d "%~dp0"
echo.
echo BUILD FAILED. Read the error above.
echo Build source: %BUILD_DIR%
echo See %BUILD_DIR%\desktop\README.md for requirements.
goto :failed
:failed
echo.
pause
exit /b 1
