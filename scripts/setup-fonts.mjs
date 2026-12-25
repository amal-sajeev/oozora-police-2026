import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const srcAssets = path.join(rootDir, "demo-html-in-canvas-bot-dashboard", "assets");
const outFonts = path.join(rootDir, "public", "demo-fonts");

fs.rmSync(outFonts, { recursive: true, force: true });
fs.mkdirSync(outFonts, { recursive: true });

const cssPath = path.join(srcAssets, "index-DDcqcOj0.css");
const rawCss = fs.readFileSync(cssPath, "utf8");
const fontFaces = rawCss.match(/@font-face\s*\{[^}]*\}/g) || [];
const KEEP_FAMILIES = new Set([
  "Anton",
  "Inter Tight Variable",
  "JetBrains Mono Variable",
  "Saira Condensed",
  "Noto Sans JP Variable",
  "Dela Gothic One",
]);

// Keep only modern .woff2 sources for actually used families and guarantee font-display:swap
const referencedFiles = new Set();
const fixedFaces = fontFaces
  .filter((block) => {
    const fam = block.match(/font-family:\s*['"]?([^'";}]+)/)?.[1]?.trim();
    return fam && KEEP_FAMILIES.has(fam);
  })
  .map((block) => {
    let out = block
      .replace(/,url\(\.\/[^)]+\.woff\)\s*format\("woff"\)/g, "")
      .replace(/url\(\.\/([^)]+)\.woff\)\s*format\("woff"\),?/g, "")
      .replace(/url\(\.\/([^)]+)\)/g, (_, file) => {
        if (file.endsWith(".woff2")) referencedFiles.add(file);
        return `url("./${file}")`;
      });
    if (!/font-display\s*:/i.test(out)) {
      out = out.replace(/\}$/, ";font-display:swap}");
    }
    return out;
  })
  .filter((block) => block.includes(".woff2"));

let copied = 0;
for (const file of referencedFiles) {
  const src = path.join(srcAssets, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(outFonts, file));
    copied++;
  }
}

const header = `/* Extracted self-hosted WOFF2 fonts (${fixedFaces.length} @font-face rules, ${copied} files) */\n`;
fs.writeFileSync(path.join(outFonts, "fonts.css"), header + fixedFaces.join("\n") + "\n", "utf8");

console.log(`[setup:fonts] Copied ${copied} .woff2 font files and extracted ${fixedFaces.length} @font-face rules to public/demo-fonts/fonts.css`);
