# PixelRoyale Portable Windows build

This desktop build packages a **local copy of the complete game** inside the EXE. It no longer opens the live GitHub Pages website, so website outages or web cache issues do not replace the files inside an already-built desktop release.

## Build on Windows

1. Download/extract the latest complete PixelRoyale repository from GitHub (do not download only the `desktop` folder).
2. Install **Node.js LTS**.
3. Open PowerShell in the `desktop` folder.
4. Run:

   ```powershell
   npm install
   npm run build:portable
   ```

The build first copies the website, scripts, styles, images, and OG mode into `desktop/game`, then packages that local copy into Electron. The app serves those files from a local HTTP address rather than opening them with `file://`, so browser origin, storage, and embedded-page behaviour work normally.

**Output:** `desktop\dist\PixelRoyale-Portable-1.0.5.exe`

## Desktop features

- Local bundled game files; no GitHub Pages request is needed to launch.
- Responsive layout layer shared with the CrazyGames browser build.
- Cross-play uses the same multiplayer Worker and private-room codes as browser players.
- Windows 11 exclusive skin.
- Persistent desktop save profile.
- Fullscreen toggle with F11.
- Window sizes: 1280×720, 1440×900, and 1920×1080.
- Zoom controls, always-on-top, reload, and developer tools.

## Network-dependent features

- Multiplayer still requires the PixelRoyale multiplayer Worker and an internet connection.
- For the updated Box Fights round synchronisation, deploy `multiplayer/src/index.js` from the same branch to the existing Worker and use matching updated browser/desktop game code on both players. The Worker source is not deployed automatically by the desktop build.
- CrazyGames login and platform-only APIs are unavailable in the itch.io desktop build. Desktop progress saves locally.
- Windows may show an unknown-publisher SmartScreen warning because the EXE is not code-signed.

Upload only `PixelRoyale-Portable-1.0.5.exe` to itch.io. Do not upload `node_modules` or the temporary `game` staging folder.
