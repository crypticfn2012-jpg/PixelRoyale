# PixelRoyale multiplayer Worker

This directory contains the Cloudflare Worker and Durable Object used by the browser and Windows desktop builds. Both clients connect to the same Worker URL, so browser-to-EXE crossplay uses the same room and packet protocol.

## Deploy from this repository

Requirements: Node.js LTS, a Cloudflare account and Wrangler authentication.

Open PowerShell in the repository's `multiplayer` directory:

```powershell
cd path\to\PixelRoyale\multiplayer
npx wrangler login
npx wrangler dev
```

In a second PowerShell window, check the local Worker:

```powershell
curl.exe http://127.0.0.1:8787/health
curl.exe -X POST http://127.0.0.1:8787/api/rooms -H "Content-Type: application/json" --data-raw '{"mode":"box"}'
```

Stop the local server with **Ctrl+C**, then deploy:

```powershell
npx wrangler deploy
```

Wrangler prints the deployed `workers.dev` URL. The game currently points to:

`https://pixelroyal-multiplayer.pixelroyal-21513.workers.dev`

If the deployed URL changes, update `MP_WORKER_URL` in the multiplayer section near the bottom of the root `index.html`. The desktop build copies that same file when you run its packaging script.

## Endpoints

- `GET /health`
- `POST /api/rooms` with `{"mode":"br"}` or `{"mode":"box"}`
- `GET /api/rooms/CODE`
- `GET /ws?mode=br` or `GET /ws?mode=box` for public matchmaking
- `GET /ws?room=CODE` for private rooms

## Current protocol and limitations

- Private Box Fights rooms are limited to two players; joining is rejected once a match starts.
- The Worker issues a match ID and round number, accepts consecutive round transitions from the party host, rejects stale match/round packets, and validates the final first-to-five score before broadcasting it.
- The Worker bounds relayed player coordinates, health, weapon data, build dimensions and projectile values, and requires current server-issued match/round tokens for private matches.
- The Worker relays player state and shot packets between connected clients. It is **not** a server-authoritative combat simulation: movement, hit detection and damage are still calculated by clients.
- Public matchmaking currently keeps the existing local bot opponents active while pairing real players. It is not a full dedicated-server Battle Royale simulation.
- A real two-client browser/EXE session is still required to verify live networking, latency and reconnection behaviour before a production release.
