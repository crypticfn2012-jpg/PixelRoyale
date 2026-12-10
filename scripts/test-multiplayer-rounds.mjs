import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const worker = readFileSync(new URL("../multiplayer/src/index.js", import.meta.url), "utf8");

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
const applyResultSource = extractFunction(html, "mpApplyBoxMatchResult");
const applyRoundSource = extractFunction(html, "mpApplyBoxRoundStart");
const moveSource = extractFunction(html, "mv");
const botKnockbackSource = extractFunction(html, "applyBotKnockback");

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

  const right = remoteHarness(1680 + 475);
  assert.equal(right.result.x, 1680 - 475, "the opponent must spawn opposite a right-side player");
}

function roundHarness(isHost, score = 0, botScore = 0, round = 1, isPrivate = true) {
  const sent = [];
  let starts = 0;
  let finishes = 0;
  const context = {
    G: { mode: "box", box: { round, playerScore: score, botScore }, over: 0 },
    mpOnline: true, mpPrivate: isPrivate, mpMatchId: "match-123", mpRoundId: round, mpLobbyHost: isHost,
    mpSend: packet => sent.push(packet),
    startBoxRound: () => { starts++; },
    finishBoxMatch: () => { finishes++; }
  };
  vm.runInNewContext(advanceRoundSource + "\nadvanceBoxRound();", context);
  return { ...context, sent, starts, finishes };
}

{
  const publicGuest = roundHarness(false, 0, 0, 1, false);
  assert.equal(publicGuest.G.box.round, 1, "public matchmaking guests must also wait for the host round event");
  const publicHost = roundHarness(true, 0, 0, 1, false);
  assert.equal(publicHost.G.box.round, 2, "public matchmaking hosts must advance shared rounds");

  const guest = roundHarness(false);
  assert.equal(guest.G.box.round, 1, "a guest must not independently advance a party round");
  assert.equal(guest.starts, 0);
  assert.equal(guest.sent.length, 0);

  const host = roundHarness(true);
  assert.equal(host.G.box.round, 2);
  assert.equal(host.starts, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(host.sent[0])), {
    type: "box_round_start", matchId: "match-123", round: 2, playerScore: 0, botScore: 0
  });

  const closeGame = roundHarness(true, 4, 4, 8);
  assert.equal(closeGame.G.box.round, 9, "a 4-4 first-to-five match must reach round nine");
  assert.equal(closeGame.sent[0].round, 9);

  const winner = roundHarness(true, 5);
  assert.equal(winner.finishes, 1);
  assert.equal(winner.sent[0].type, "box_match_end");
}


{
  const wall = { x: 50, y: -30, w: 14, h: 60 };
  const context = {
    G: { mode: "box", W: [wall] },
    C: 0,
    IR: 1000,
    hit: (x, y, radius) => x > wall.x - radius && x < wall.x + wall.w + radius &&
      y > wall.y - radius && y < wall.y + wall.h + radius
  };
  vm.runInNewContext(moveSource + "\nthis.player = {x: 0, y: 0}; mv(this.player, 120, 0);", context);
  assert.ok(context.player.x < wall.x - 13, "large knockback must not tunnel through a build wall");
}


{
  let finished = 0;
  const context = {
    G: { run: 1, mode: "box", box: { playerScore: 0, botScore: 0 } },
    mpOnline: true, mpPrivate: false, mpLobbyHost: false, mpMatchId: "match-123", mpRoundId: 5,
    finishBoxMatch: () => { finished++; }
  };
  vm.runInNewContext(applyResultSource + "\nthis.applied = mpApplyBoxMatchResult({matchId:'match-123',round:5,playerScore:5,botScore:2});", context);
  assert.equal(context.applied, true);
  assert.equal(context.G.box.playerScore, 2, "guest score must be the host's opponent score");
  assert.equal(context.G.box.botScore, 5, "guest opponent score must be the host's score");
  assert.equal(finished, 1);
}


{
  let starts = 0;
  const context = {
    G: { run: 1, mode: "box", box: { round: 1, playerScore: 0, botScore: 0 } },
    mpOnline: true, mpPrivate: false, mpLobbyHost: false, mpMatchId: "match-123", mpRoundId: 1,
    startBoxRound: () => { starts++; }
  };
  vm.runInNewContext(applyRoundSource + "\nthis.applied = mpApplyBoxRoundStart({matchId:'match-123',round:2,playerScore:1,botScore:0});", context);
  assert.equal(context.applied, true);
  assert.equal(context.G.box.playerScore, 0, "guest score must be inverted from host perspective");
  assert.equal(context.G.box.botScore, 1, "guest opponent score must match the host's player score");
  assert.equal(starts, 1);
}


{
  const bot = { bot: 1, x: 0, y: 0, kx: 800, ky: 0 };
  const context = { mv: (p, dx, dy) => { p.x += dx; p.y += dy; } };
  vm.runInNewContext(botKnockbackSource + "\napplyBotKnockback(bot, 0.05);", { ...context, bot });
  assert.ok(bot.x > 0 && bot.x < 50, "bot knockback should be applied as a bounded movement step, not a teleport");
  assert.ok(bot.kx > 0 && bot.kx < 800, "bot knockback velocity should decay smoothly");
  const player = { bot: 0, x: 0, y: 0, kx: 800, ky: 0 };
  vm.runInNewContext(botKnockbackSource + "\napplyBotKnockback(player, 0.05);", { ...context, player });
  assert.equal(player.x, 0, "the bot-only smoothing helper must not change player movement");
}

assert.match(worker, /room\.matchId = crypto\.randomUUID\(\)/, "the Worker must issue a unique match ID");
assert.match(worker, /const matchId = crypto\.randomUUID\(\)/, "public matchmaking must also receive a server-issued match ID");
assert.match(worker, /host: true, matchId, round: 1/, "the public match creator must be the round host");
const publicResetAt = html.indexOf('if (!mpPrivate && G && G.run && G.mode === "box" && G.box) {');
assert.ok(publicResetAt >= 0 && html.indexOf("startBoxRound();", publicResetAt) > publicResetAt, "public Box Fights must reset to the server-issued first round when paired");
assert.match(html, /if \(mpLobbyHost && G && G\.mode === "box" && G\.box && G\.box\.roundEndedAt != null\) G\.box\.transitioning = false/, "a promoted host must resume a pending round transition");
const hostChangedAt = html.indexOf('packet.type === "host_changed"');
const liveHostStatusAt = html.indexOf('mpSetStatus(mpLobbyHost ? "The previous host left', hostChangedAt);
const hostLobbyShowAt = html.indexOf("mpShowLobby(mpLobbyHost)", hostChangedAt);
assert.ok(hostChangedAt >= 0 && liveHostStatusAt > hostChangedAt && hostLobbyShowAt > liveHostStatusAt, "host promotion must handle an active match before the lobby-only branch");
assert.match(worker, /data\?\.type === "box_round_start"/, "the Worker must accept host round transitions");
assert.match(worker, /nextRound !== \(room\.round \|\| 1\) \+ 1/, "the Worker must reject skipped or stale rounds");
assert.match(worker, /nextRound > 9/, "the Worker must allow a deciding ninth round in first-to-five");
assert.doesNotMatch(worker, /nextRound > 5/, "the Worker must not retain the old five-round cap");
assert.match(worker, /Math\.max\(hostScore, guestScore\) !== 5/, "the Worker must only accept a first-to-five match result when someone reaches five");
assert.match(worker, /peerData\.round = nextRound/, "the Worker must advance every party member together");
assert.match(worker, /hostScore \+ guestScore !== nextRound - 1/, "the Worker must validate the score total against the round number");
assert.match(html, /quality-overhaul\.css/, "the responsive quality stylesheet must be linked from the main page");
const qualityLayer = readFileSync(new URL("../quality-overhaul.js", import.meta.url), "utf8");
const mapWrapperAt = qualityLayer.indexOf("buildMap=function(){originalBuildMap();polishMap()};");
assert.ok(mapWrapperAt >= 0 && qualityLayer.indexOf("polishMap();", mapWrapperAt) > mapWrapperAt, "the first generated map must receive the polish pass");
assert.match(worker, /room\.status === "playing".*already in a match/, "late joiners must not enter a live party match");
assert.match(html, /room\.status === "playing"\) throw new Error\("This room is already in a match\."/ , "the client must explain why an active-room invite cannot be joined");
const playAgainAt = html.indexOf("function playAgain()");
const privateReplayAt = html.indexOf("mpShowLobby(mpLobbyHost)", playAgainAt);
const publicReplayAt = html.indexOf("mpDisconnect();", playAgainAt);
assert.ok(playAgainAt >= 0 && privateReplayAt > playAgainAt && publicReplayAt > privateReplayAt, "multiplayer replay must route private rooms to lobby and public matches back to matchmaking");
assert.match(worker, /saved\.hostClientId = null/, "an empty room must release its disconnected host assignment");

console.log("Party 1v1 regression tests passed: stale remote recreation, mirrored spawns, host-only round advance, swept build collision, smoothed bot knockback, guest score inversion and Worker round validation.");
