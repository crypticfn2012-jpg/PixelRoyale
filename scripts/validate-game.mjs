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
  "pulse-trailer.js",
  "multiplayer/src/index.js",
  "scripts/test-multiplayer-rounds.mjs",
  "desktop/main.js",
  "desktop/preload.js",
  "desktop/prepare-game.js",
  "desktop/make-icon.js"
];
let checked = 0;
try {
  for (const file of files) {
    execFileSync(process.execPath, ["--check", join(root, file)], { stdio: "inherit" });
    checked++;
  }
  for (const page of ["index.html", "og/index.html"]) {
    const html = readFileSync(join(root, page), "utf8");
    const inlineScripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script\\s*>/gi)]
      .filter((match) => !/\\bsrc\\s*=/.test(match[1]) && match[2].trim());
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
