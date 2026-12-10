import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const worker = readFileSync(new URL("../multiplayer/src/index.js", import.meta.url), "utf8");
const sanitizeStateSource = extractFunction(worker, "sanitizePlayerState");
const sanitizeShotsSource = extractFunction(worker, "sanitizeShots");

function extractFunction(source, name) {
  const start = source.indexOf("function " + name + "(");
  assert.notEqual(start, -1, "Missing function " + name);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error("Could not extract function " + name);
}

const ensureRemoteSource = extractFunction(html, "mpEnsureRemote");
const advanceRoundSource = extractFunction(html, "advanceBoxRound");
const applyPartyResultSource = extractFunction(html, "mpApplyPartyBoxResult");
const movementSource = extractFunction(html, "mv");
{
  const boundedSource = worker.match(/const bounded = [\s\S]*?;\n/)[0];
  const context = {
    inputState: {
      matchId: "match-123", round: 2, x: 99999, y: -99999, ang: 0,
      hp: 999, mh: 100, sh: 999, alive: 1, sp: 999,
      guns: [{ t: 2, a: 9999, r: 9 }],
      walls: [{ x: 0, y: 0, w: 999, h: 14, hp: 999 }]
    },
    inputShots: Array.from({ length: 15 }, (_, i) => ({ x: i, y: 0, vx: 9999, vy: 0, l: 9, d: 999, knock: 999 }))
  };
  vm.runInNewContext(boundedSource + "\n" + sanitizeStateSource + "\n" + sanitizeShotsSource +
    "\nthis.state = sanitizePlayerState(inputState); this.shots = sanitizeShots(inputShots);", context);
  assert.equal(context.state.x, 3488, "state coordinates must be bounded to the map envelope");
  assert.equal(context.state.hp, 200, "remote health must be bounded");
  assert.equal(context.state.sh, 100, "remote shield must be bounded");
  assert.equal(context.state.guns[0].a, 1000, "weapon ammunition must be bounded");
  assert.equal(context.state.walls[0].w, 250, "remote build dimensions must be bounded");
  assert.equal(context.shots.length, 12, "shot packets must be limited to twelve projectiles");
  assert.equal(context.shots[0].vx, 2500, "projectile velocity must be bounded");
  assert.equal(context.shots[0].d, 150, "projectile damage must be bounded");
  assert.equal(context.shots[0].knock, 150, "projectile knockback must be bounded");
}

const sdkTagStart = html.indexOf("crazygames-sdk-v3.js");
const sdkTag = html.slice(sdkTagStart, html.indexOf("');", sdkTagStart));
assert.ok(sdkTag.includes("<" + "\\" + "/script>"), "CrazyGames SDK injection must write a real closing script tag");
assert.ok(!sdkTag.includes("<" + "\\" + "\\" + "/script>"), "CrazyGames SDK injection must not write a literal backslash into HTML");

function remoteHarness(localX) {
  const user = { x: localX, y: 1680, alive: 1 };
  const staleRemote = { mpId: "friend", alive: 1, bot: 0 };
  const bot = { bot: 1, alive: 1 };
  const context = {
    G: { mode: "box", P: [user, bot], u: user },
    mpRemote: staleRemote,
    mpClientId: "local",
    C: 1680,
    PC: ["", "", "#fff"],
    R: () => 0.25,
    mk: (name, botFlag, x, y, color) => ({ n: name, bot: botFlag, x, y, c: color, alive: 1 })
  };
  vm.runInNewContext(ensureRemoteSource + "\nthis.result = mpEnsureRemote('friend', 'Player');", context);
  return { ...context, staleRemote, bot };
}

{
  const left = remoteHarness(1680 - 475);
  assert.notEqual(left.result, left.staleRemote, "a stale remote from the previous round must be recreated");
  assert.ok(left.G.P.includes(left.result), "the recreated opponent must be in the active player list");
  assert.ok(!left.G.P.includes(left.bot), "the temporary local bot must be removed");
  assert.equal(left.result.x, 1680 + 475, "the opponent must spawn opposite a left-side player");
  assert.equal(left.result.ang, Math.PI, "the right-side opponent must face left toward the host");

  const right = remoteHarness(1680 + 475);
  assert.equal(right.result.x, 1680 - 475, "the opponent must spawn opposite a right-side player");
  assert.equal(right.result.ang, 0, "the left-side opponent must face right toward the guest");
}

function roundHarness(isHost, score = 0) {
  const sent = [];
  let starts = 0;
  let finishes = 0;
  const context = {
    G: { box: { round: 1, playerScore: score, botScore: 0 }, over: 0 },
    mpOnline: true, mpPrivate: true, mpMatchId: "match-123", mpRoundId: 1, mpLobbyHost: isHost,
    mpSend: packet => sent.push(packet),
    startBoxRound: () => { starts++; },
    finishBoxMatch: () => { finishes++; }
  };
  vm.runInNewContext(advanceRoundSource + "\nadvanceBoxRound();", context);
  return { ...context, sent, starts, finishes };
}

{
  const guest = roundHarness(false);
  assert.equal(guest.G.box.round, 1, "a guest must not independently advance a party round");
  assert.equal(guest.starts, 0);
  assert.equal(guest.sent.length, 0);

  const host = roundHarness(true);
  assert.equal(host.G.box.round, 2);
  assert.equal(host.starts, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(host.sent[0])), {
    type: "box_round_start", matchId: "match-123", round: 2
  });

  const winner = roundHarness(true, 5);
  assert.equal(winner.finishes, 1);
  assert.equal(winner.sent[0].type, "box_match_end");
}

{
  const wall = { x: 50, y: -100, w: 14, h: 200 };
  const context = {
    C: 0, IR: 10000,
    hit: (x, y, radius) => x > wall.x - radius && x < wall.x + wall.w + radius &&
      y > wall.y - radius && y < wall.y + wall.h + radius
  };
  const player = { x: 0, y: 0 };
  vm.runInNewContext(movementSource + "\nthis.move = (p, dx, dy) => mv(p, dx, dy);", context);
  context.move(player, 100, 0);
  assert.ok(player.x < 38, "large knockback must stop before passing through a thin build wall");
  assert.ok(player.x > 0, "collision should preserve movement up to the wall rather than freezing the player");
}

{
  let finished = 0;
  const context = {
    G: { run: 1, mode: "box", box: { playerScore: 0, botScore: 0 } },
    mpPrivate: true, mpLobbyHost: false, mpMatchId: "match-123", mpRoundId: 5,
    finishBoxMatch: () => { finished++; }
  };
  vm.runInNewContext(applyPartyResultSource + "\nthis.applied = mpApplyPartyBoxResult({matchId:'match-123',round:5,playerScore:5,botScore:3});", context);
  assert.equal(context.applied, true, "the guest must accept the current match result");
  assert.equal(context.G.box.playerScore, 3, "the guest's own score must be reversed from the host perspective");
  assert.equal(context.G.box.botScore, 5, "the host's score must become the guest's opponent score");
  assert.equal(finished, 1, "the guest must finish exactly once");

  const stale = { ...context, G: { run: 1, mode: "box", box: { playerScore: 0, botScore: 0 } }, mpRoundId: 4, finishBoxMatch: () => { finished++; } };
  vm.runInNewContext(applyPartyResultSource + "\nthis.applied = mpApplyPartyBoxResult({matchId:'match-123',round:5,playerScore:5,botScore:3});", stale);
  assert.equal(stale.applied, false, "a delayed result from another round must be ignored");
  assert.equal(stale.G.box.playerScore, 0, "stale results must not mutate the current score");
  assert.equal(finished, 1, "stale results must not finish the match");
}

assert.match(worker, /sanitizePlayerState\(data\.state\)/, "the Worker must sanitise relayed player state");
assert.match(worker, /sanitizeShots\(data\.shots\)/, "the Worker must sanitise relayed projectile packets");
assert.match(worker, /a\.matchId && \(data\.matchId !== a\.matchId \|\| Number\(data\.round\) !== \(a\.round \|\| 1\)\)/, "private match packets must carry the current server-issued match and round tokens");
assert.match(worker, /state: \{ \.\.\.safeState, matchId: a\.matchId \|\| "", round: a\.round \|\| 0 \}/, "the Worker must stamp relayed state with server-owned match metadata");
assert.match(worker, /room\.mode === "box" \? 2 : MAX_ROOM_PLAYERS/, "Box Fights private rooms must be capped at exactly two players");
assert.match(worker, /room\.status === "playing".*already started/s, "new players must not join an active match");
assert.match(worker, /room\.mode === "box" && peers\.length !== 2/, "the Worker must refuse to start Box Fights with anything other than two players");
assert.match(worker, /room\.matchId = crypto\.randomUUID\(\)/, "the Worker must issue a unique match ID");
assert.match(worker, /data\?\.type === "box_round_start"/, "the Worker must accept host round transitions");
assert.match(worker, /nextRound !== \(room\.round \|\| 1\) \+ 1/, "the Worker must reject skipped or stale rounds");
assert.match(worker, /peerData\.round = nextRound/, "the Worker must advance every party member together");
assert.match(worker, /Math\.max\(playerScore, botScore\) !== 5/, "the Worker must reject a Box Fights result unless one side reaches five");
assert.match(worker, /!Number\.isInteger\(playerScore\).*!Number\.isInteger\(botScore\)/s, "the Worker must reject non-integer final scores");
assert.match(worker, /if \(!remaining\.length\)[\s\S]*storage\.delete\("room:" \+ roomCode\)/, "empty rooms must be deleted after the final player disconnects");

console.log("Party 1v1 regression tests passed: stale remote recreation, mirrored spawns, host-only round advance, guest score perspective, swept build collision, bounded network packets and Worker round validation.");
