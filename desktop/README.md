# PixelRoyale desktop builds

## Rust + Tauri Windows installer

The Rust desktop version uses Tauri as its Windows application shell. The game itself remains the existing HTML/CSS/JavaScript project, so browser and desktop builds use the same checked-out game source.

### Build on Windows

1. Install Git for Windows, Node.js LTS, Rust from https://rustup.rs/, and Microsoft C++ Build Tools (Desktop development with C++).
2. Double-click `build-windows-rust.bat`. It can be launched from any folder; it no longer treats the launch folder as the game repository.
3. The script downloads or updates a dedicated clean checkout at `%LOCALAPPDATA%\PixelRoyale-Rust-Build`, then builds from the latest official `main` branch. It does not inspect, reset, or delete files in the folder from which you launched it.

**Output:** `%LOCALAPPDATA%\PixelRoyale-Rust-Build\desktop\src-tauri\target\release\bundle\nsis\`

Run the batch file again whenever you want to rebuild against the latest browser game on `main`.

## Browser parity and cross-play

The Rust app packages the current root game files using `scripts/prepare-tauri-game.mjs`; it does not maintain a separate gameplay implementation. The desktop shell serves those packaged files locally, while the browser loads the same game from GitHub Pages. Both versions use the same multiplayer Worker URL and room/packet protocol, so browser-to-EXE cross-play is supported when both clients are online and the Worker is reachable.

The multiplayer Worker relays player state and shot packets; it is not a server-authoritative combat simulation. A live browser-plus-EXE match is still required to verify the complete network session on real devices.

## Existing Electron portable build

From the `desktop` folder, run:

```powershell
npm install
npm run build:portable
```

The Rust output is an NSIS installer `.exe`, not a single-file portable executable.