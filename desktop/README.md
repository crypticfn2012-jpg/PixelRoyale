# PixelRoyale desktop builds

## Recommended: Rust + Tauri Windows build

The Rust desktop version uses **Tauri (Rust)** as its Windows application shell. The actual PixelRoyale game remains the existing HTML/CSS/JavaScript project. No game mechanics, maps, weapons, bots, menus, saves, or multiplayer code are rewritten for the Rust port.

The Rust build script copies the current repository game files into the Tauri bundle before compiling. This means the desktop app packages the same game source as the browser build at the checked-out commit.

### One-click rebuild after an update

1. Install Git for Windows, Node.js LTS, and Rust using https://rustup.rs/.
2. Install Microsoft C++ Build Tools (Visual Studio Build Tools workload **Desktop development with C++**) if Rust reports a missing linker.
3. Clone the complete repository, or update your existing clean checkout.
4. Double-click `build-windows-rust.bat` in the repository root.

The batch file pulls the latest `main` branch, installs the Tauri CLI dependencies, stages the latest game files, and runs the Rust release build. The Windows installer is created under:

```
desktop\\src-tauri\\target\\release\\bundle\\nsis\\
```

You can also build manually from `desktop`:

```powershell
npm install
npm run build:rust
```

### Important build notes

- Run the batch file from a clean Git checkout on the `main` branch. It uses `git pull --ff-only` and stops rather than overwriting local changes or merging divergent history.
- The first build downloads Rust crates and Tauri tooling and can take several minutes. Later builds are usually quicker.
- The Rust app includes a local copy of the game; it does not need GitHub Pages to launch.
- Multiplayer still requires an internet connection and the existing PixelRoyale multiplayer Worker.
- The Windows WebView2 runtime is required. It is included on most supported Windows 10/11 installations.
- The generated NSIS `.exe` is a Windows installer, not a single-file portable executable. It installs the Rust/Tauri app normally.
- GitHub Actions also builds this installer and keeps the artifact for 14 days.

## Existing Electron portable build

The previous Electron portable build remains available and its scripts are preserved. It is not the Rust build. Use `npm run build:portable` from `desktop` if you specifically need the older portable EXE.
