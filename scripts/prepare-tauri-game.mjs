import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = root;
const destination = join(root, "desktop", "src-tauri", "resources", "game");
const excluded = new Set([".git", ".github", "desktop", "multiplayer", "node_modules", "dist"]);
const required = ["index.html", "pixelpass.js", "game-upgrade.js", "og/index.html"];

if (!existsSync(join(source, "index.html"))) {
  throw new Error("Run this from a complete PixelRoyale repository checkout.");
}
rmSync(destination, { recursive: true, force: true });
mkdirSync(destination, { recursive: true });
for (const entry of (await import("node:fs")).readdirSync(source, { withFileTypes: true })) {
  if (excluded.has(entry.name) || (entry.name.startsWith(".") && entry.name !== ".nojekyll")) continue;
  cpSync(join(source, entry.name), join(destination, entry.name), { recursive: true });
}
for (const file of required) {
  if (!existsSync(join(destination, file))) throw new Error("Game staging is incomplete; missing " + file);
}
console.log("Prepared Rust desktop bundle from current repository game files.");
