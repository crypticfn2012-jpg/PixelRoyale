const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const pngToIco = require("png-to-ico");

async function main() {
  const root = path.resolve(__dirname, "..");
  const svgPath = path.join(root, "assets", "PixelRoyale.svg");
  const buildDir = path.join(__dirname, "build");
  const pngPath = path.join(buildDir, "icon.png");
  const icoPath = path.join(buildDir, "icon.ico");
  const tauriIconDir = path.join(__dirname, "src-tauri", "icons");
  const tauriIcoPath = path.join(tauriIconDir, "icon.ico");

  await fs.mkdir(buildDir, { recursive: true });
  const svg = await fs.readFile(svgPath);
  const png = await sharp(svg, { density: 384 })
    .resize(256, 256, { fit: "contain" })
    .png()
    .toBuffer();

  await fs.writeFile(pngPath, png);
  await fs.writeFile(icoPath, await pngToIco(png));
  await fs.mkdir(tauriIconDir, { recursive: true });
  await fs.copyFile(icoPath, tauriIcoPath);
  console.log("Created Electron and Tauri Windows icons from PixelRoyale.svg");
}

main().catch(error => {
  console.error("Could not create PixelRoyale icon:", error);
  process.exitCode = 1;
});
