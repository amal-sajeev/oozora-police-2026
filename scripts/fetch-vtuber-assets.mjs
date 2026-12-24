import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROSTER_CATALOG } from "./roster-catalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "public", "vtubers");
fs.mkdirSync(outDir, { recursive: true });

const HEADERS = {
  "User-Agent": "OozoraPoliceCollector/1.0",
  Accept: "application/json,text/html,image/*;q=0.9,*/*;q=0.8",
};

function makeFallbackSvg(entry) {
  const initials = entry.nameEn
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  const color = entry.accentColor || "#0ea5e9";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <rect width="400" height="400" fill="#101820"/>
    <path d="M0 320 L400 180 L400 400 L0 400 Z" fill="${color}" fill-opacity="0.28"/>
    <path d="M0 360 L400 260 L400 280 L0 380 Z" fill="${color}"/>
    <circle cx="200" cy="185" r="108" fill="none" stroke="${color}" stroke-width="6" stroke-dasharray="18 10"/>
    <text x="200" y="218" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="112" font-weight="900" fill="#f8fafc">${initials}</text>
    <text x="200" y="346" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#f8fafc">${entry.nameEn.slice(0, 18)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function fetchWithRetry(url, timeoutMs = 12000, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: HEADERS,
        signal: controller.signal,
        redirect: "follow",
      });
      clearTimeout(timer);
      if (res.ok) return res;
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
        continue;
      }
      return null;
    } catch {
      clearTimeout(timer);
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
      return null;
    }
  }
  return null;
}

function guessExt(contentType, url) {
  const ct = (contentType || "").toLowerCase();
  if (ct.includes("png")) return ".png";
  if (ct.includes("webp")) return ".webp";
  if (ct.includes("gif")) return ".gif";
  if (ct.includes("jpeg") || ct.includes("jpg")) return ".jpg";
  if (/\.png(\?|$)/i.test(url)) return ".png";
  if (/\.webp(\?|$)/i.test(url)) return ".webp";
  return ".jpg";
}

async function downloadImage(url, baseName) {
  const res = await fetchWithRetry(url, 14000, 1);
  if (!res) return null;
  const ct = res.headers.get("content-type") || "";
  if (!ct.startsWith("image/")) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1024) return null;
  const ext = guessExt(ct, url);
  const fileName = `${baseName}${ext}`;
  fs.writeFileSync(path.join(outDir, fileName), buf);
  return { fileName, localPath: `./vtubers/${fileName}`, bytes: buf.length, sourceUrl: url };
}

async function findHololivePortraitUrl(slug) {
  if (!slug) return null;
  const res = await fetchWithRetry(`https://hololive.hololivepro.com/talents/${slug}/`, 12000, 1);
  if (!res) return null;
  const html = await res.text();
  // Prefer square/portrait thumb or og:image
  const thumbMatch = html.match(/https:\/\/hololive\.hololivepro\.com\/wp-content\/uploads\/[^"'\s<>]*thumb[^"'\s<>]*\.(?:png|jpg|jpeg|webp)/i);
  if (thumbMatch) return thumbMatch[0];
  const ogMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
  if (ogMatch && ogMatch[1]) return ogMatch[1];
  const imgMatch = html.match(/https:\/\/hololive\.hololivepro\.com\/wp-content\/uploads\/[^"'\s<>]*\.(?:png|jpg|webp)/i);
  return imgMatch ? imgMatch[0] : null;
}

async function findFxTwitterAvatarUrl(handle) {
  if (!handle) return null;
  const res = await fetchWithRetry(`https://api.fxtwitter.com/${handle}`, 12000, 1);
  if (!res) return null;
  try {
    const data = await res.json();
    const raw = data?.user?.avatar_url;
    if (!raw) return null;
    return raw.replace(/_(normal|bigger|200x200)\.(jpg|jpeg|png|webp)/i, "_400x400.$2");
  } catch {
    return null;
  }
}

async function fetchOne(entry) {
  // Reuse already downloaded file if valid
  for (const ext of [".png", ".jpg", ".webp", ".jpeg"]) {
    const existing = path.join(outDir, `${entry.id}${ext}`);
    if (fs.existsSync(existing) && fs.statSync(existing).size > 2048) {
      return { id: entry.id, path: `./vtubers/${entry.id}${ext}`, source: "cached" };
    }
  }

  let imgUrl = await findHololivePortraitUrl(entry.hololiveSlug);
  if (imgUrl) {
    const dl = await downloadImage(imgUrl, entry.id);
    if (dl) return { id: entry.id, path: dl.localPath, source: "hololive", sourceUrl: dl.sourceUrl, bytes: dl.bytes };
  }

  const fxUrl = await findFxTwitterAvatarUrl(entry.twitterHandle);
  if (fxUrl) {
    const dl = await downloadImage(fxUrl, entry.id);
    if (dl) return { id: entry.id, path: dl.localPath, source: "fxtwitter", sourceUrl: dl.sourceUrl, bytes: dl.bytes };
  }

  return { id: entry.id, path: makeFallbackSvg(entry), source: "svg_fallback" };
}

async function main() {
  console.log(`[fetch:vtubers] Downloading official Oozora Police 2026 recruitment visual...`);
  const bannerExisting = path.join(outDir, "official_banner_2026.jpg");
  let bannerPath = null;
  if (fs.existsSync(bannerExisting) && fs.statSync(bannerExisting).size > 4096) {
    bannerPath = "./vtubers/official_banner_2026.jpg";
  } else {
    const bannerDl = await downloadImage(
      "https://pbs.twimg.com/media/HXkSHpcbgAApX3B.jpg?name=orig",
      "official_banner_2026"
    );
    bannerPath = bannerDl ? bannerDl.localPath : null;
  }
  console.log(`[fetch:vtubers] Official banner:`, bannerPath || "FAILED");

  const manifest = {
    generatedAt: new Date().toISOString(),
    banner: bannerPath,
    avatars: {},
    stats: { hololive: 0, fxtwitter: 0, cached: 0, svg_fallback: 0 },
  };

  let idx = 0;
  const workers = Array.from({ length: 6 }, async () => {
    while (idx < ROSTER_CATALOG.length) {
      const i = idx++;
      const entry = ROSTER_CATALOG[i];
      const result = await fetchOne(entry);
      manifest.avatars[entry.id] = result.path;
      manifest.stats[result.source] = (manifest.stats[result.source] || 0) + 1;
      console.log(`  [${String(i + 1).padStart(2, "0")}/${ROSTER_CATALOG.length}] ${entry.id.padEnd(28)} -> ${result.source}`);
    }
  });

  await Promise.all(workers);

  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log("[fetch:vtubers] Done:", manifest.stats);
}

main();
