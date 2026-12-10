# PixelRoyale multiplayer Worker

This is the existing Cloudflare Worker and Durable Object room service used by both the browser game and the Electron/Windows build. Keep this service: both clients connect to the same Worker URL and room protocol.

## Deploy

From a checkout of this repository:

```powershell
cd multiplayer
npx wrangler deploy
```

To update an already configured local Worker project, copy the current source from the correct repository:

```powershell
curl.exe -L "https://raw.githubusercontent.com/crypticfn2012-jpg/PixelRoyale/main/multiplayer/src/index.js" -o src/index.js
npx wrangler deploy
```

The deployed URL is configured as `MP_WORKER_URL` in the main game's multiplayer section in `index.html`. The current project URL is:

```
https://pixelroyal-multiplayer.pixelroyal-21513.workers.dev
```

Do not replace it with a placeholder or deploy a second, unrelated Worker for desktop.

## HTTP endpoints

- `GET /health` — Worker health.
- `POST /api/rooms` with `{"mode":"br"}` or `{"mode":"box"}` — create a private room.
- `GET /api/rooms/CODE` — inspect a room before joining.
- `GET /ws?room=CODE` — join a private room.
- `GET /ws?mode=br` or `GET /ws?mode=box` — join public matchmaking.

## Room and match protocol

- The room host controls lobby mode changes, kicks and match start.
- Starting a private match or pairing a public queue creates a server-issued `matchId` and initial round number. The Worker assigns a host to public queue pairs as well.
- For Box Fights, only the current room host (or the assigned public-queue host) can advance the round. The Worker checks the match ID, requires the next sequential round, validates the cumulative score total and broadcasts the same round and score snapshot to the whole room. First-to-five allows up to nine rounds (4–4 before the deciding round). The guest converts the host-relative score to its own perspective.
- Match-end results are broadcast from the host to the guest.
- State and shot packets carry match/round identity when sent by the current client, allowing stale packets from a previous round to be discarded.
- Host disconnects promote a remaining member. An empty room releases its old host assignment so it can be claimed again. The active-match join lock is specific to private Box Fights; Battle Royale retains its existing room behaviour.

## Important authority boundary

The Worker is still a real-time relay, not a dedicated authoritative game simulation. It validates room ownership, match identity, round order and basic message rates, but player movement, projectile collision, damage and most gameplay outcomes are still simulated by clients. Do not describe this as server-side anti-cheat or authoritative hit validation. A fully authoritative simulation would require a separate server-side gameplay implementation and is a later architectural phase.

## Cross-platform testing

Use the same deployed Worker for:
1. browser + browser,
2. Windows + Windows,
3. browser + Windows.

For party Box Fights, test at least five consecutive rounds and verify both clients remain in the same arena and agree on the winner. The automated regression checks in `scripts/test-multiplayer-rounds.mjs` cover the client round-reset logic and Worker protocol guards, but do not replace a real two-client session.
