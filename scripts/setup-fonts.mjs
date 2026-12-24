import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const srcAssets = path.join(rootDir, "demo-html-in-canvas-bot-dashboard", "assets");
const outFonts = path.join(rootDir, "public", "demo-fonts");

fs.rmSync(outFonts, { recursive: true, force: true });
fs.mkdirSync(outFonts, { recursive: true });

const files = fs.readdirSync(srcAssets);
let copied = 0;
for (const file of files) {
  if (file.endsWith(".woff2")) {
    fs.copyFileSync(path.join(srcAssets, file), path.join(outFonts, file));
    copied++;
  }
}

const cssPath = path.join(srcAssets, "index-DDcqcOj0.css");
const rawCss = fs.readFileSync(cssPath, "utf8");
const fontFaces = rawCss.match(/@font-face\s*\{[^}]*\}/g) || [];

// Keep only modern .woff2 sources and drop legacy IE11 .woff fallback files
const fixedFaces = fontFaces
  .map((block) =>
    block
      .replace(/,url\(\.\/[^)]+\.woff\)\s*format\("woff"\)/g, "")
      .replace(/url\(\.\/([^)]+)\.woff\)\s*format\("woff"\),?/g, "")
      .replace(/url\(\.\/([^)]+)\)/g, 'url("./$1")')
  )
  .filter((block) => block.includes(".woff2"));

const header = `/* Extracted self-hosted WOFF2 fonts (${fixedFaces.length} @font-face rules) */\n`;
fs.writeFileSync(path.join(outFonts, "fonts.css"), header + fixedFaces.join("\n") + "\n", "utf8");

console.log(`[setup:fonts] Copied ${copied} .woff2 font files and extracted ${fixedFaces.length} @font-face rules to public/demo-fonts/fonts.css`);
