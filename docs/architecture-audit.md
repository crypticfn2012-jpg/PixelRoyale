# PixelRoyale architecture and stability audit

**Audit date:** 10 December 2026  
**Scope:** source structure, browser/desktop packaging, game simulation, multiplayer Worker, progression, settings, OG mode and current validation. This is an engineering audit of the checked-in source, not a claim that every runtime scenario has been playtested.

## Existing architecture

| Area | Current implementation | Notes |
|---|---|---|
| Main game | A large inline JavaScript application in `index.html` using a Canvas 2D renderer and DOM overlays | Movement, combat, map, bots, builds, HUD, settings and menu wiring are tightly coupled in one script. |
| Extension layer | `game-upgrade.js` and `quality-overhaul.js` wrap or replace functions from the main script | Script order matters. These layers extend the game without replacing the core, but make ownership and regression tracing harder. |
| Progression | `pixelpass.js` | XP, PixelPass, daily/weekly challenges, cosmetics and rewards are a separate module. |
| Trailer | `pulse-trailer.js` | Separate Canvas animation and procedural audio. |
| OG mode | `og/index.html` | A separate legacy game page, not the same simulation instance as the current main mode. |
| Multiplayer | Cloudflare Worker + Durable Object in `multiplayer/src/index.js` | The Worker owns room membership and relays state/shots. It is not a server-side physics or combat simulation. |
| Windows client | Electron wrapper in `desktop/` | `prepare-game.js` copies the same browser game source into the desktop package and serves it from a local HTTP origin. This is the correct direction for shared browser/desktop gameplay. |
| Saves | CrazyGames data API when available, with localStorage fallback | Main game progress and PixelPass state share the existing save object. |
| Validation | GitHub Actions JavaScript checks and Windows portable packaging | Packaging success is not proof that gameplay, SDK behaviour or two-client networking work at runtime. |

## Confirmed defects addressed in this branch

1. **Stale remote player after a Box Fights round reset.** `startBoxRound()` replaces `G.P`, but the multiplayer cache retained the previous remote object. `mpEnsureRemote()` could then return an object that was no longer part of the active simulation. The remote is now reused only when it is still in the active player list; otherwise it is recreated and the temporary local bot is removed.
2. **Incorrect remote spawn side.** The remote player was always created at the right-hand spawn. It is now placed opposite the local player's side.
3. **Independent party round transitions.** Both clients previously advanced their own local round timer. Private and public Box Fights now use the assigned match host as the round-transition authority; the Worker checks the match ID, requires the next sequential round and validates the cumulative score total before broadcasting a shared round/score snapshot.
4. **Stale network packets.** Private match state and shots now carry the server-issued match/round identity. The Worker rejects mismatched identity or round numbers when the packet carries those fields.
5. **Guest score orientation.** Box Fights scores are local-player-relative, so the guest now inverts the host's score snapshot at every round transition and at match end.
6. **High-speed collision tunnelling.** The shared movement helper previously checked only the final X/Y destination. Large knockback steps could cross a thin build wall. Movement now subdivides large displacements into short collision-checked steps. Bot knockback is accumulated as a capped velocity impulse and decays over several frames instead of teleporting the bot on each hit.
7. **Room lifecycle edge cases.** Duplicate match starts are rejected, late joins into an active private Box Fights match are rejected, host promotion updates stored room ownership, and an empty room releases its previous host assignment.
8. **Initial map extension timing.** The main boot routine creates the map before `quality-overhaul.js` is loaded. The extension previously wrapped future `buildMap()` calls but never polished the already-created first map. The extension now applies its polish pass once to the initial map and retains the wrapper for later rebuilds.
9. **First-to-five deciding round.** The maximum valid match length is nine rounds (4–4 before the decider), not five. The Worker now allows round nine and validates the cumulative score total before accepting the final result.
10. **Public Box Fights matchmaking.** Queue pairs now receive the same server-issued match identity and an assigned host as private parties. Both clients reset to the server's initial round when paired, then use the same round/score protocol.
11. **Host promotion and replay flow.** A promoted host can resume a pending Box Fights transition without reopening the lobby over an active match. The result-screen replay action returns private matches to their party lobby and public matches to matchmaking instead of starting an unsynchronised local game.

Automated regression checks exercise the stale remote reset, both spawn orientations, host-only round progression, guest score inversion, high-speed build-wall collision and Worker protocol guards.

## Important current limitations

### Rust / WebAssembly

There is currently no Rust crate, `Cargo.toml`, WASM build target or shared simulation package in the repository. The current simulation is coupled to browser globals, Canvas/DOM, audio and mutable game state. Porting it wholesale to Rust now would effectively be a game rewrite and would conflict with the requirement to preserve working systems.

**Recommended path:** first extract deterministic, DOM-free functions (movement/collision, weapon rules, damage and bot decision inputs) into a tested shared simulation module. Benchmark those functions. Port only proven performance-critical, deterministic logic to Rust/WASM after that boundary is stable. Browser and Electron should load the same WASM artifact with a tested JavaScript fallback. Do not introduce a superficial Rust wrapper around the existing JavaScript game.

### Multiplayer authority

The Worker is a relay. It validates room/host actions, match IDs, round order and basic state rates, but movement, projectile collision and damage are still computed on clients. This is real-time multiplayer, but not server-authoritative competitive gameplay or anti-cheat. Full authority requires moving the deterministic simulation to a server runtime and is not a safe small patch.

### Settings

The current functional settings include graphics quality, particles, screen shake, sound enable/volume, FPS display, minimap, enemy health bars and key rebinding. The current UI does **not** implement all of the requested controls: FPS caps, V-Sync, resolution scaling, view distance, ADS sensitivity, ping display, per-channel audio, HUD scale or custom interface layout. Those should only be added alongside the systems that consume them; adding inert controls would be misleading.

### Bot navigation and collision

Bots use the same `mv()` and `hit()` collision helpers as player movement, and their AI is extended by `game-upgrade.js`. The swept movement change closes the high-displacement tunnelling path. A complete navigation system (path planning around multi-wall structures, dynamic obstacle costs and stable stuck recovery) is not yet present and needs dedicated simulation tests rather than another isolated steering tweak.

### Rendering and performance

The main game uses a cached offscreen map canvas and a single animation loop, but entity rendering and simulation remain largely in one frame update. There is no formal object pool, spatial index or profiling baseline in the current source. Optimisation should be driven by profiling representative low-end hardware; reducing quality blindly is not a substitute.

### CrazyGames and OG

The main game and OG page initialise the SDK independently when hosted on CrazyGames. OG is a separate legacy page, so its save/lifecycle behaviour must be verified separately from the main game. A local browser/desktop check cannot prove CrazyGames ad, account or platform lifecycle behaviour.

## Verification status

- **Automated source checks:** added for main and OG inline scripts, extension scripts, Worker syntax and the 1v1/collision regression cases.
- **Windows packaging:** the GitHub Actions workflow builds the portable Electron package on Windows. This proves packaging, not that every UI action or gameplay path works in the resulting EXE.
- **Not yet verified here:** real browser/browser, EXE/EXE and browser/EXE sessions; five-round live 1v1; bot navigation around multiple structures; CrazyGames Preview and ads/account lifecycle; physical low-end PC frame-time and memory profiling.
- **Deployment:** Worker source changes require deploying the updated Worker before the live browser game can use the new host-controlled round protocol. The browser and desktop clients must both use the updated source and the same Worker deployment.

## Next engineering sequence

1. Finish automated checks and Windows packaging on the current branch.
2. Deploy the updated Worker and run real two-client tests, especially a full first-to-five match, including a 4–4 ninth-round decider and reconnect/host-leave cases.
3. Add focused simulation tests for bot wall collision, knockback, path recovery and target switching.
4. Profile the browser game on a lower-end machine and fix measured frame-time/memory bottlenecks.
5. Replace the settings UI gaps only as their underlying features are implemented.
6. Extract a shared deterministic simulation module; evaluate Rust/WASM only after the boundary and benchmarks justify it.
