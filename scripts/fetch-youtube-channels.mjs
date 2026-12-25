import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROSTER_CATALOG } from "./roster-catalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "youtube_channels.json");

const SHARED_HOLOLIVE_CHANNEL_ID = "UCJFZiqLMntJufDCHc6bQixg";

const EXPLICIT_CHANNELS = {
  sakura_miko: "https://www.youtube.com/@SakuraMiko",
  fuwamoco: "https://www.youtube.com/@FUWAMOCOch",
  yagoo: "https://www.youtube.com/@hololive",
  shigure_ui: "https://www.youtube.com/@ui_shig",
  hanazono_sayaka: "https://www.youtube.com/@holoANroom",
  kazeshiro_yuki: "https://www.youtube.com/@holoANroom",
  iduki_michiru: "https://www.youtube.com/@holoANroom",
};

const HEADERS = {
  "User-Agent": "OozoraPoliceCollector/1.0",
  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
};

async function fetchPage(url, timeoutMs = 12000) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { headers: HEADERS, signal: controller.signal, redirect: "follow" });
      clearTimeout(timer);
      if (res.ok) return await res.text();
      if (res.status === 404) return null;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 500));
    } catch {
      clearTimeout(timer);
      if (attempt === 0) await new Promise((r) => setTimeout(r, 500));
    }
  }
  return null;
}

function extractIndividualChannel(html) {
  if (!html) return null;
  const matches = [
    ...new Set(
      html.match(/https?:\/\/(?:www\.)?youtube\.com\/(?:channel\/[A-Za-z0-9_-]+|@[A-Za-z0-9_.-]+)/gi) || []
    ),
  ];
  for (const raw of matches) {
    const url = raw.replace(/^http:/i, "https:").replace(/\/+$/, "");
    if (url.includes(SHARED_HOLOLIVE_CHANNEL_ID)) continue;
    if (/youtube\.com\/@hololive$/i.test(url)) continue;
    return url;
  }
  return null;
}

async function main() {
  const existing = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : {};
  const result = { ...existing, ...EXPLICIT_CHANNELS };

  const todo = ROSTER_CATALOG.filter((e) => !EXPLICIT_CHANNELS[e.id] && e.hololiveSlug);
  let cursor = 0;
  const ok = [];
  const missing = [];

  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (true) {
        const i = cursor++;
        if (i >= todo.length) return;
        const entry = todo[i];
        if (result[entry.id] && /^https:\/\/www\.youtube\.com\//.test(result[entry.id])) {
          ok.push(entry.id);
          continue;
        }
        const html = await fetchPage(`https://hololive.hololivepro.com/talents/${entry.hololiveSlug}/`);
        const ch = extractIndividualChannel(html);
        if (ch) {
          result[entry.id] = ch;
          ok.push(entry.id);
        } else {
          missing.push(`${entry.id} (${entry.hololiveSlug})`);
        }
      }
    })
  );

  // Sort keys cleanly for deterministic diffs
  const sorted = {};
  for (const entry of ROSTER_CATALOG) {
    if (result[entry.id]) sorted[entry.id] = result[entry.id];
  }

  fs.writeFileSync(outPath, JSON.stringify(sorted, null, 2) + "\n", "utf8");
  console.log(`[fetch:yt] Saved ${Object.keys(sorted).length}/${ROSTER_CATALOG.length} official YouTube channels to ${outPath}`);
  if (missing.length) {
    console.log(`[fetch:yt] Missing (${missing.length}):`, missing);
  }
}

main();
