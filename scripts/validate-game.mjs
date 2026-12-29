import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), "pixelroyale-check-"));
const files = [
  "pixelpass.js",
  "game-upgrade.js",
  "quality-overhaul.js",
  "accessibility-input.js",
  "pulse-trailer.js",
  "multiplayer/src/index.js",
  "scripts/test-multiplayer-rounds.mjs",
  "desktop/main.js",
  "desktop/preload.js",
  "desktop/prepare-game.js",
  "desktop/make-icon.js",
  "scripts/prepare-tauri-game.mjs",
  "account-auth.js",
  "cosmetics.js"
];
let checked = 0;
try {
  for (const file of files) {
    execFileSync(process.execPath, ["--check", join(root, file)], { stdio: "inherit" });
    checked++;
  }
  const mainHtml = readFileSync(join(root, "index.html"), "utf8");
  const upgrade = readFileSync(join(root, "game-upgrade.js"), "utf8");
  const accessibility = readFileSync(join(root, "accessibility-input.js"), "utf8");
  const desktopPackage = JSON.parse(readFileSync(join(root, "desktop/package.json"), "utf8"));
  const qualityCss = readFileSync(join(root, "quality-overhaul.css"), "utf8");
  const accountModule = readFileSync(join(root, "account-auth.js"), "utf8");
  if (!mainHtml.includes('src="account-auth.js?v=1"')) throw new Error("Browser account module must be loaded.");
  if (!accountModule.includes('signInWithPopup') || !accountModule.includes('getFirestore')) throw new Error("Google authentication and cloud saves must both be configured.");
  if (!accountModule.includes('window.PIXELROYALE_DESKTOP')) throw new Error("Google sign-in must be disabled in the desktop build.");
  if (!readFileSync(join(root, "firestore.rules"), "utf8").includes("request.auth.uid == userId")) throw new Error("Cloud saves must be restricted to their owner.");
  const cosmeticsSource = readFileSync(join(root, "cosmetics.js"), "utf8");
  if (/\bHT\b|\bhatd\s*\(|kind\s*:\s*["']hat["']/.test(mainHtml + upgrade + cosmeticsSource)) throw new Error("Removed headwear system must not be present.");
  const pixelPassSource = readFileSync(join(root, "pixelpass.js"), "utf8");
  if (!cosmeticsSource.includes("Signal Vanguard") || !cosmeticsSource.includes("Circuit Breaker") || !cosmeticsSource.includes("Ion Wake")) throw new Error("New cosmetic catalog entries are missing.");
  if (!/level===16\)item=\{kind:"skin",index:SK\.findIndex\(x=>x\[0\]==="Signal Vanguard"/.test(pixelPassSource)) throw new Error("Tier 16 must grant the new exclusive Signal Vanguard skin.");
  if (/kind\s*:\s*["']hat["']|\bHT\b/.test(pixelPassSource)) throw new Error("Pixel Pass must not contain headwear rewards.");
  if (!/else if\(offset===1\)item=\{kind:"build",index:18\+section/.test(pixelPassSource) || !/else if\(offset===6\)item=\{kind:"trail",index:25\+section/.test(pixelPassSource)) throw new Error("Headwear replacement rewards must use the fixed pass build and trail catalogues.");
  if (!mainHtml.includes("Signal Vanguard") || !mainHtml.includes("i>=32&&i<=41")) throw new Error("Pixel Pass skins must remain unavailable in the shop.");
  if (!/S\.own=SK\.map\(\(\)=>1\);S\.ot=TR\.map\(\(\)=>1\);S\.ow=WL\.map\(\(\)=>1\)/.test(mainHtml)) throw new Error("Developer accounts must automatically receive every current skin, trail and build cosmetic.");
  if (!upgrade.includes("Desktop Royal") || !mainHtml.includes("item[0]===")) throw new Error("Desktop exclusive ownership must not depend on the last cosmetic index.");
  if (!mainHtml.includes("pchar(ctx,SK[32][1],0,large?4.5:1,0)")) throw new Error("Emote preview character arguments are invalid.");
  if (!/b\.separationCheckAt=G\.T\+\.12/.test(mainHtml)) throw new Error("Bot separation work must be throttled.");
  if (!/enabled:false,bossesPerMatch:0/.test(mainHtml)) throw new Error("Pulse bosses must remain disabled.");
  if (!/G\.B=\[\];G\.eb=\[\]/.test(mainHtml)) throw new Error("Boss and boss-projectile state must start empty.");
  if (!/Collision-aware stuck recovery/.test(upgrade) || !/b\.stuckRecoverAt/.test(upgrade)) throw new Error("Bot stuck recovery is missing.");
  if (!/b\.tg= null/.test(mainHtml) && !/b\.tg=null/.test(mainHtml)) throw new Error("Bot target reset guard is missing.");
  if (!/\$\('hud'\)\.classList\.add\('h'\)/.test(mainHtml)) throw new Error("Menu must hide the gameplay HUD.");
  if (/while\(performance\.now\(\)-t0<2400\)/.test(mainHtml)) throw new Error("The forced 2.4-second startup delay must stay removed.");
  if (!/function scheduleMenuFrame\(delay\)/.test(mainHtml)) throw new Error("The menu renderer must remain throttled.");
  if (mainHtml.includes("pc.ellipse(pw*.48,ph*.76")) throw new Error("Lobby preview must not draw the disconnected extra shadow.");
  if (!mainHtml.includes("lootRenderRadius=720") || !mainHtml.includes("dx*dx+dy*dy>lootRenderRadiusSq")) throw new Error("Ground weapons must be distance-culled before drawing.");
  if (!mainHtml.includes("l.k==='g'&&G.T-(l.droppedAt??G.T)>=28")) throw new Error("Player-dropped weapons must expire after 28 seconds.");
  if (!mainHtml.includes("l.k!=='g'&&G.T-(l.droppedAt??G.T)>=60")) throw new Error("Other dropped loot must retain its existing lifetime.");

  if (!/function togglePulseNews\(open\)\{[\s\S]*?panel\.setAttribute\('aria-hidden'/.test(mainHtml)) throw new Error("Pulse news must keep its accessibility state in sync when opened or closed.");
  if (!/btn\.focus\(\{preventScroll:true\}\)/.test(mainHtml)) throw new Error("Closing Pulse news must return focus to its launcher.");
  if (/news&&!news\.classList\.contains\('h'\)/.test(mainHtml)) throw new Error("Pulse news must not stop the animated lobby background.");
  if (!qualityCss.includes("PULSE NEWS SIDE DOCK") || !qualityCss.includes("#mn #pulseNewsPanel")) throw new Error("Pulse news must use the non-centred menu side dock.");
  if (!/paths\[i&3\]\.rect/.test(mainHtml)) throw new Error("Map ground texture must use batched drawing paths.");
  if (!/MAP_BITMAP_SCALE=MAP_LOW_END \? 0\.62 : 0\.74/.test(mainHtml)) throw new Error("Island map must use a reduced backing resolution on lower-end devices.");
  if (!/MAP_GRASS_COUNT=MAP_LOW_END \? 4600 : 7600/.test(mainHtml)) throw new Error("Island grass density must be capped for lower-end devices.");
  if (!/drawImage\(MAP,0,0,W,W\)/.test(mainHtml)) throw new Error("The scaled island map must be drawn at world dimensions.");
  if (!/scheduleMenuFrame\(1000\/24\)/.test(mainHtml)) throw new Error("The lobby renderer must remain capped to reduce idle CPU usage.");
  if (!/menuScale=MAP_LOW_END \? 0\.62 : 0\.78/.test(mainHtml)) throw new Error("The idle lobby must render below native resolution to limit browser GPU load.");
  if (!/BOX_MAP\.width=w\+pad\*2/.test(mainHtml)) throw new Error("Box Fights must keep its compact arena canvas.");
  if (!/function schedulePadPoll\(delay\)/.test(accessibility)) throw new Error("Gamepad polling must remain throttled.");
  if (desktopPackage.version !== "1.0.9") throw new Error("Desktop version and portable artifact must be bumped together.");
  const upgradeSource = readFileSync(join(root, "game-upgrade.js"), "utf8");
  if (!upgradeSource.includes('src="assets/weaponroulette.jpg"')) throw new Error("Weapon Roulette must use its dedicated mode icon.");
  if (!readFileSync(join(root, "assets/weaponroulette.jpg")).byteLength) throw new Error("Weapon Roulette icon asset is missing or empty.");
  if (!mainHtml.includes("assets/BattleRoyal.jpg") || !mainHtml.includes("assets/BoxFights.jpg")) throw new Error("Mode selection image paths must use the assets directory.");
  for (const page of ["index.html", "og/index.html"]) {
    const html = readFileSync(join(root, page), "utf8");
    const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
      .filter((match) => !/\bsrc\s*=/.test(match[1]) && match[2].trim());
    for (let i = 0; i < inlineScripts.length; i++) {
      const file = join(temp, page.replace(/[^a-z0-9]/gi, "-") + "-inline-" + i + ".js");
      writeFileSync(file, inlineScripts[i][2]);
      execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
      checked++;
    }
  }
  execFileSync(process.execPath, [join(root, "scripts/test-multiplayer-rounds.mjs")], { stdio: "inherit" });
  console.log("PixelRoyale syntax and multiplayer regression checks passed: " + checked + " JavaScript files/blocks.");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
