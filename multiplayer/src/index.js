import { DurableObject } from "cloudflare:workers";

const MODES = new Set(["br", "box"]);
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_MESSAGE = 16384;
const MAX_ROOM_PLAYERS = 16;

const FIREBASE_PROJECT_ID = "pixelroyale-4c994";
let firebaseJwkCache = null;
let firebaseJwkCacheUntil = 0;

function base64UrlBytes(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function developerUidAllowed(uid, allowlist) {
  if (typeof uid !== "string" || !uid || typeof allowlist !== "string") return false;
  return allowlist.split(",").map((entry) => entry.trim()).filter(Boolean).includes(uid);
}
function isDeveloperCommand(data) {
  return !!(data && typeof data.type === "string" && data.type.startsWith("dev_"));
}
async function verifyFirebaseIdToken(token) {
  if (typeof token !== "string" || token.length > 8192) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header, claims;
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlBytes(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(base64UrlBytes(parts[1])));
  } catch (_) { return null; }
  const now = Math.floor(Date.now() / 1000);
  if (header.alg !== "RS256" || typeof header.kid !== "string" ||
      claims.aud !== FIREBASE_PROJECT_ID ||
      claims.iss !== "https://securetoken.google.com/" + FIREBASE_PROJECT_ID ||
      typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 128 ||
      !Number.isFinite(claims.exp) || claims.exp <= now ||
      !Number.isFinite(claims.iat) || claims.iat > now + 60 ||
      !Number.isFinite(claims.auth_time) || claims.auth_time > now + 60) return null;
  try {
    if (!firebaseJwkCache || Date.now() >= firebaseJwkCacheUntil) {
      const response = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com", {
        headers: { "cache-control": "no-cache" }
      });
      if (!response.ok) return null;
      const body = await response.json();
      if (!Array.isArray(body.keys)) return null;
      firebaseJwkCache = body.keys;
      firebaseJwkCacheUntil = Date.now() + 60 * 60 * 1000;
    }
    const jwk = firebaseJwkCache.find((key) => key.kid === header.kid && key.kty === "RSA");
    if (!jwk) { firebaseJwkCache = null; firebaseJwkCacheUntil = 0; return null; }
    const key = await crypto.subtle.importKey("jwk", jwk, {
      name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"
    }, false, ["verify"]);
    const valid = await crypto.subtle.verify(
      { name: "RSASSA-PKCS1-v1_5" }, key, base64UrlBytes(parts[2]),
      new TextEncoder().encode(parts[0] + "." + parts[1])
    );
    return valid ? claims.sub : null;
  } catch (_) { return null; }
}


function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization",
      "cache-control": "no-store",
      ...extra,
    },
  });
}
function code(length = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}
function send(ws, data) {
  try { ws.send(JSON.stringify(data)); } catch (_) {}
}
function attachment(ws) {
  try { return ws.deserializeAttachment() || {}; } catch (_) { return {}; }
}

const bounded = (value, min, max, fallback = min) =>
  Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;

function sanitizePlayerState(value) {
  if (!value || typeof value !== "object" || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return null;
  const guns = Array.isArray(value.guns)
    ? value.guns.slice(0, 3).filter((g) => g && Number.isInteger(g.t) && g.t >= 0 && g.t < 32)
      .map((g) => ({ t: g.t, a: bounded(g.a, 0, 1000), r: bounded(g.r, 0, 4) }))
    : [];
  const walls = Array.isArray(value.walls)
    ? value.walls.slice(0, 8).filter((w) => w && [w.x, w.y, w.w, w.h].every(Number.isFinite) && w.w > 0 && w.h > 0)
      .map((w) => ({
        x: bounded(w.x, -128, 3488), y: bounded(w.y, -128, 3488),
        w: bounded(w.w, 1, 250), h: bounded(w.h, 1, 250),
        hp: bounded(w.hp, 0, 250), ang: bounded(w.ang, -Math.PI * 2, Math.PI * 2)
      }))
    : [];
  return {
    matchId: typeof value.matchId === "string" ? value.matchId.slice(0, 80) : "",
    round: Number.isInteger(value.round) ? bounded(value.round, 1, 5) : 0,
    x: bounded(value.x, -128, 3488), y: bounded(value.y, -128, 3488),
    ang: bounded(value.ang, -Math.PI * 2, Math.PI * 2),
    hp: bounded(value.hp, 0, 200), mh: bounded(value.mh, 1, 200, 100),
    sh: bounded(value.sh, 0, 100), alive: value.alive === 1 || value.alive === true ? 1 : 0,
    c: typeof value.c === "string" ? value.c.slice(0, 24) : "#ffffff",
    hat: bounded(value.hat, 0, 31), k: bounded(value.k, 0, 999),
    sp: bounded(value.sp, 80, 240, 150), med: bounded(value.med, 0, 5),
    shd: bounded(value.shd, 0, 5), chug: bounded(value.chug, 0, 2),
    cur: bounded(value.cur, 0, Math.max(0, guns.length - 1)),
    guns, walls
  };
}

function sanitizeShots(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).filter((shot) =>
    shot && [shot.x, shot.y, shot.vx, shot.vy].every(Number.isFinite)
  ).map((shot) => ({
    x: bounded(shot.x, -128, 3488), y: bounded(shot.y, -128, 3488),
    vx: bounded(shot.vx, -2500, 2500), vy: bounded(shot.vy, -2500, 2500),
    l: bounded(shot.l, 0.01, 3, 0.5), d: bounded(shot.d, 0, 150),
    c: typeof shot.c === "string" ? shot.c.slice(0, 24) : "#ffffff",
    knock: bounded(shot.knock, 0, 150),
    perk: typeof shot.perk === "string" ? shot.perk.slice(0, 24) : "",
    weapon: bounded(shot.weapon, 0, 31)
  }));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/developer/verify") {
      const origin = request.headers.get("Origin") || "";
      const originAllowed = origin === "https://crypticfn2012-jpg.github.io" ||
        origin === "https://ron-dev.itch.io" || origin.endsWith(".itch.zone");
      const cors = originAllowed ? {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST,OPTIONS",
        "access-control-allow-headers": "Authorization,Content-Type",
        "access-control-max-age": "600",
        "vary": "Origin"
      } : {};
      if (request.method === "OPTIONS") return json({ ok: true }, 200, cors);
      if (!originAllowed) return json({ error: "Origin not allowed." }, 403);
      if (request.method !== "POST") return json({ error: "POST required." }, 405, cors);
      if (!env.PR_DEVELOPER_UIDS) return json({ error: "Developer allowlist is not configured." }, 503, cors);
      const authorization = request.headers.get("Authorization") || "";
      const match = authorization.match(/^Bearer\s+(.+)$/i);
      if (!match) return json({ authorized: false }, 401, cors);
      const uid = await verifyFirebaseIdToken(match[1]);
      if (!uid) return json({ authorized: false }, 401, cors);
      if (!developerUidAllowed(uid, env.PR_DEVELOPER_UIDS)) return json({ authorized: false }, 403, cors);
      return json({ authorized: true }, 200, cors);
    }

    if (request.method === "OPTIONS") return json({ ok: true });
    if (url.pathname === "/health") {
      return json({ ok: true, service: "pixelroyal-multiplayer", timestamp: new Date().toISOString() });
    }
    const id = env.MY_DURABLE_OBJECT.idFromName("pixelroyal-hub");
    return env.MY_DURABLE_OBJECT.get(id).fetch(request);
  },
};

export class MyDurableObject extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return json({ ok: true });

    if (url.pathname === "/api/rooms" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "Invalid JSON body." }, 400); }
      const mode = body?.mode === "box" ? "box" : body?.mode === "br" ? "br" : null;
      if (!mode) return json({ error: "Mode must be br or box." }, 400);
      let roomCode;
      for (let i = 0; i < 8; i++) {
        const candidate = code();
        if (!(await this.ctx.storage.get("room:" + candidate))) { roomCode = candidate; break; }
      }
      if (!roomCode) return json({ error: "Could not allocate a room. Try again." }, 503);
      const room = { code: roomCode, mode, private: true, createdAt: Date.now() };
      await this.ctx.storage.put("room:" + roomCode, room);
      return json(room, 201);
    }

    if (url.pathname.startsWith("/api/rooms/") && request.method === "GET") {
      const roomCode = url.pathname.split("/").pop().toUpperCase();
      const room = await this.ctx.storage.get("room:" + roomCode);
      if (!room) return json({ error: "Room not found." }, 404);
      return json({ ...room, players: this.roomSockets(roomCode).length });
    }

    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return json({ error: "WebSocket upgrade required." }, 426);
      }
      const roomCode = (url.searchParams.get("room") || "").trim().toUpperCase();
      const mode = url.searchParams.get("mode");
      if (roomCode) return this.joinRoom(roomCode);
      if (!MODES.has(mode)) return json({ error: "Mode must be br or box." }, 400);
      return this.joinQueue(mode);
    }

    return json({ error: "Not found.", endpoints: ["GET /health", "POST /api/rooms", "GET /api/rooms/:code", "GET /ws?mode=br", "GET /ws?mode=box", "GET /ws?room=CODE"] }, 404);
  }

  roomSockets(roomCode) {
    return this.ctx.getWebSockets().filter((ws) => {
      const a = attachment(ws);
      return a.roomCode === roomCode && a.status === "room";
    });
  }

  createSocket(request, data) {
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(data);
    return new Response(null, { status: 101, webSocket: client });
  }

  async joinQueue(mode) {
    const clientId = crypto.randomUUID();
    const response = this.createSocket(null, { clientId, mode, roomCode: null, status: "waiting", lastStateAt: 0 });
    const current = this.ctx.getWebSockets().find((ws) => attachment(ws).clientId === clientId);
    if (!current) return response;

    const waiting = this.ctx.getWebSockets().find((ws) => {
      const a = attachment(ws);
      return ws !== current && a.status === "waiting" && a.mode === mode;
    });
    if (!waiting) {
      send(current, { type: "queue_waiting", playerId: clientId, mode });
      return response;
    }

    const other = attachment(waiting);
    let roomCode;
    for (let i = 0; i < 8; i++) {
      const candidate = code();
      if (!(await this.ctx.storage.get("room:" + candidate))) { roomCode = candidate; break; }
    }
    if (!roomCode) {
      send(current, { type: "error", message: "Matchmaking is busy. Please retry." });
      return response;
    }
    await this.ctx.storage.put("room:" + roomCode, { code: roomCode, mode, private: false, createdAt: Date.now() });
    current.serializeAttachment({ clientId, mode, roomCode, status: "room", lastStateAt: 0 });
    waiting.serializeAttachment({ ...other, roomCode, status: "room", lastStateAt: 0 });
    send(waiting, { type: "match_found", room: roomCode, mode, playerId: other.clientId, opponentId: clientId });
    send(current, { type: "match_found", room: roomCode, mode, playerId: clientId, opponentId: other.clientId });
    return response;
  }

  async joinRoom(roomCode) {
    const room = await this.ctx.storage.get("room:" + roomCode);
    if (!room) return json({ error: "Room not found. Check the code." }, 404);
    const sockets = this.roomSockets(roomCode);
    if (room.status === "playing") return json({ error: "This match has already started." }, 409);
    const roomCapacity = room.mode === "box" ? 2 : MAX_ROOM_PLAYERS;
    if (sockets.length >= roomCapacity) return json({ error: room.mode === "box" ? "This 1v1 room already has two players." : "This room is full." }, 409);
    const clientId = crypto.randomUUID();
    const isHost = !room.hostClientId;
    if (isHost) {
      room.hostClientId = clientId;
      await this.ctx.storage.put("room:" + roomCode, room);
    }
    const response = this.createSocket(null, { clientId, mode: room.mode, roomCode, status: "room", host: isHost, lastStateAt: 0 });
    const current = this.ctx.getWebSockets().find((ws) => attachment(ws).clientId === clientId);
    if (!current) return response;
    const players = this.roomSockets(roomCode).filter((ws) => ws !== current).map((ws) => ({ playerId: attachment(ws).clientId }));
    send(current, { type: "room_joined", room: roomCode, mode: room.mode, playerId: clientId, isHost, players });
    const lobbyPlayers = this.roomSockets(roomCode).map((ws) => ({ playerId: attachment(ws).clientId }));
    for (const ws of this.roomSockets(roomCode)) {
      if (ws !== current) send(ws, { type: "player_joined", playerId: clientId, mode: room.mode });
      send(ws, { type: "lobby_update", players: lobbyPlayers });
    }
    return response;
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > MAX_MESSAGE) {
      try { ws.close(1009, "Message too large"); } catch (_) {}
      return;
    }
    let data;
    try { data = JSON.parse(message); } catch (_) { send(ws, { type: "error", message: "Invalid message JSON." }); return; }
    const a = attachment(ws);
    if (isDeveloperCommand(data)) { send(ws, { type: "error", message: "Developer commands are disabled in multiplayer sessions." }); return; }
    if (data?.type === "ping") { send(ws, { type: "pong", at: Date.now() }); return; }
    if (!a.roomCode || a.status !== "room") return;
    if (data?.type === "set_mode") {
      if (!a.host) { send(ws, { type: "error", message: "Only the host can change the gamemode." }); return; }
      if (!MODES.has(data.mode)) { send(ws, { type: "error", message: "Invalid gamemode." }); return; }
      const room = await this.ctx.storage.get("room:" + a.roomCode);
      if (!room) { send(ws, { type: "error", message: "Room no longer exists." }); return; }
      room.mode = data.mode;
      await this.ctx.storage.put("room:" + a.roomCode, room);
      for (const peer of this.roomSockets(a.roomCode)) {
        const peerData = attachment(peer);
        peerData.mode = data.mode;
        peer.serializeAttachment(peerData);
        send(peer, { type: "lobby_mode", mode: data.mode });
      }
      return;
    }
    if (data?.type === "kick_player") {
      if (!a.host) { send(ws, { type: "error", message: "Only the host can kick players." }); return; }
      const targetId = typeof data.playerId === "string" ? data.playerId : "";
      const target = this.roomSockets(a.roomCode).find((peer) => {
        const targetData = attachment(peer);
        return targetData.clientId === targetId && targetData.clientId !== a.clientId;
      });
      if (!target) { send(ws, { type: "error", message: "That player is no longer in the room." }); return; }
      send(target, { type: "kicked", message: "The host removed you from this party." });
      try { target.close(4001, "Removed by host"); } catch (_) {}
      return;
    }
    if (data?.type === "start_game") {
      if (!a.host) { send(ws, { type: "error", message: "Only the host can start this match." }); return; }
      const peers = this.roomSockets(a.roomCode);
      if (peers.length < 2) { send(ws, { type: "error", message: "At least two players are required to start." }); return; }
      const room = await this.ctx.storage.get("room:" + a.roomCode);
      if (!room || !MODES.has(room.mode)) { send(ws, { type: "error", message: "Could not start the match." }); return; }
      if (room.mode === "box" && peers.length !== 2) { send(ws, { type: "error", message: "Box Fights party matches require exactly two players." }); return; }
      if (room.status === "playing") { send(ws, { type: "error", message: "This room already has an active match." }); return; }
      room.matchId = crypto.randomUUID();
      room.round = 1;
      room.status = "playing";
      await this.ctx.storage.put("room:" + a.roomCode, room);
      for (const peer of peers) {
        const peerData = attachment(peer);
        peerData.mode = room.mode;
        peerData.matchId = room.matchId;
        peerData.round = 1;
        peer.serializeAttachment(peerData);
        send(peer, { type: "game_start", room: a.roomCode, mode: room.mode, matchId: room.matchId, round: 1 });
      }
      return;
    }
    if (data?.type === "box_round_start") {
      if (!a.host) { send(ws, { type: "error", message: "Only the party host can advance a round." }); return; }
      const room = await this.ctx.storage.get("room:" + a.roomCode);
      const nextRound = Number(data.round);
      if (!room || room.mode !== "box" || room.status !== "playing" || data.matchId !== room.matchId ||
          !Number.isInteger(nextRound) || nextRound !== (room.round || 1) + 1 || nextRound > 5) {
        send(ws, { type: "error", message: "That round transition is stale or invalid." });
        return;
      }
      room.round = nextRound;
      await this.ctx.storage.put("room:" + a.roomCode, room);
      for (const peer of this.roomSockets(a.roomCode)) {
        const peerData = attachment(peer);
        peerData.round = nextRound;
        peer.serializeAttachment(peerData);
        send(peer, { type: "box_round_start", matchId: room.matchId, round: nextRound });
      }
      return;
    }
    if (data?.type === "box_match_end") {
      if (!a.host) { send(ws, { type: "error", message: "Only the party host can finish this match." }); return; }
      const room = await this.ctx.storage.get("room:" + a.roomCode);
      const playerScore = Number(data.playerScore);
      const botScore = Number(data.botScore);
      if (!room || room.mode !== "box" || room.status !== "playing" || data.matchId !== room.matchId ||
          Number(data.round) !== (room.round || 1) ||
          !Number.isInteger(playerScore) || !Number.isInteger(botScore) ||
          playerScore < 0 || playerScore > 5 || botScore < 0 || botScore > 5 ||
          Math.max(playerScore, botScore) !== 5 || playerScore === botScore) {
        send(ws, { type: "error", message: "That match result is stale or invalid." });
        return;
      }
      room.status = "finished";
      room.playerScore = playerScore;
      room.botScore = botScore;
      await this.ctx.storage.put("room:" + a.roomCode, room);
      for (const peer of this.roomSockets(a.roomCode)) {
        if (peer !== ws) send(peer, { type: "box_match_end", matchId: room.matchId, round: room.round, playerScore, botScore });
      }
      return;
    }
    if (!["state", "shots", "build"].includes(data?.type)) return;
    // New clients carry a server-issued match/round token. Drop late packets from old rounds.
    if (a.matchId && (data.matchId !== a.matchId || Number(data.round) !== (a.round || 1))) return;
    if (data.type === "state") {
      const safeState = sanitizePlayerState(data.state);
      if (!safeState) return;
      // Use the room attachment's server-issued identity, never client-supplied nested metadata.
      data = { ...data, state: { ...safeState, matchId: a.matchId || "", round: a.round || 0 } };
      const now = Date.now();
      if (now - (a.lastStateAt || 0) < 65) return;
      a.lastStateAt = now;
      ws.serializeAttachment(a);
    } else if (data.type === "shots") {
      const safeShots = sanitizeShots(data.shots);
      if (!safeShots.length) return;
      data = { ...data, shots: safeShots };
    const packet = { ...data, from: a.clientId };
    for (const peer of this.roomSockets(a.roomCode)) {
      if (peer !== ws) send(peer, packet);
    }
  }

  webSocketClose(ws, code, reason) { return this.removeSocket(ws); }
  webSocketError(ws, error) { return this.removeSocket(ws); }
  async removeSocket(ws) {
    const a = attachment(ws);
    if (!a.roomCode || a.status !== "room") return;
    const roomCode = a.roomCode;
    const remaining = this.roomSockets(roomCode).filter((peer) => peer !== ws);
    for (const peer of remaining) send(peer, { type: "player_left", playerId: a.clientId });
    if (!remaining.length) {
      await this.ctx.storage.delete("room:" + roomCode);
      return;
    }
    if (a.host && remaining.length) {
      const next = remaining[0];
      const nextData = attachment(next);
      nextData.host = true;
      next.serializeAttachment(nextData);
      const saved = await this.ctx.storage.get("room:" + roomCode);
      if (saved) {
        saved.hostClientId = nextData.clientId;
        await this.ctx.storage.put("room:" + roomCode, saved);
      }
      send(next, { type: "host_changed", playerId: nextData.clientId });
    }
    const players = remaining.map((peer) => ({ playerId: attachment(peer).clientId }));
    for (const peer of remaining) send(peer, { type: "lobby_update", players });
  }
}
