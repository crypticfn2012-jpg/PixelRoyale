# PixelRoyale desktop builds

## Rust + Tauri Windows installer

The Rust desktop version uses Tauri as its Windows application shell. The game itself remains the existing HTML/CSS/JavaScript project, so browser and desktop builds use the same checked-out game source.

### Build on Windows

1. Install Git for Windows, Node.js LTS, Rust from https://rustup.rs/, and Microsoft C++ Build Tools (Desktop development with C++).
2. Clone the complete repository and switch to the `main` branch.
3. Double-click `build-windows-rust.bat` in the repository root.

The script corrects the Git remote to the official PixelRoyale repository, safely backs up diverged local commits, updates from `main`, installs desktop dependencies, creates the Windows icon for Tauri, stages the current game files, and builds the Rust/Tauri installer.

**Output:** `desktop\src-tauri\target\release\bundle\nsis\`

You can also build manually from `desktop`:

```powershell
npm install
npm run build:rust
```

The Rust output is an NSIS installer `.exe`, not a single-file portable executable. It includes a local copy of the game; multiplayer still requires an internet connection and the existing PixelRoyale multiplayer Worker. The existing Electron portable build remains available with `npm run build:portable`.

## Existing Electron portable build

From the `desktop` folder, run:

```powershell
npm install
npm run build:portable
```

This packages the local game files into the existing Electron portable client.
