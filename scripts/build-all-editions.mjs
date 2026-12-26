#!/usr/bin/env node
/**
 * Builds enriched static JSON datasets for all Oozora Police editions:
 *   2026 (loaded from build-dataset.mjs output), 2025, 2024, 2023, 2022,
 *   2021_july, 2021_march, plus `all` (Career Rap Sheet 2021-2026),
 *   and writes `public/data/editions.json`.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROSTER_CATALOG } from "./roster-catalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "public", "data");
const histDir = path.join(rootDir, "data_historical");
const manifestPath = path.join(rootDir, "public", "vtubers", "manifest.json");
const youtubeChannelsPath = path.join(__dirname, "youtube_channels.json");

fs.mkdirSync(outDir, { recursive: true });

const DIVISION_EN_MAP = {
  "HOLOLIVE JP": "hololive JP",
  "ReGLOSS & FLOW GLOW": "DEV_IS",
  "アソビ☆まわり隊！": "Asobi Mawaritai!",
  holoAN: "holoAN",
  "HOLOLIVE EN": "hololive EN",
  "HOLOLIVE ID": "hololive ID",
  SPECIAL: "Special",
};

const UNIT_EN_MAP = {
  "アソビ☆まわり隊！": "Asobi Mawaritai!",
  "Gen 2 / Chief": "Gen 2 · Chief",
  "Promise / Officer": "Promise · Officer",
  "COVER Corp. CEO": "COVER CEO",
  "Illustrator / VTuber": "Artist · VTuber",
};

const CRIME_CATEGORIES = [
  { id: "fraud", labelJa: "詐欺・ぼったくり", labelEn: "Fraud & Scams", color: "#f59e0b" },
  { id: "assault", labelJa: "殺人・暴行・凶行", labelEn: "Assault & Mayhem", color: "#f03c2e" },
  { id: "harassment", labelJa: "セクハラ・匂い嗅ぎ", labelEn: "Harassment & Sus", color: "#ec4899" },
  { id: "theft", labelJa: "窃盗・横領", labelEn: "Theft", color: "#8b5cf6" },
  { id: "chaos", labelJa: "放火・爆破・衛生違反", labelEn: "Arson & Chaos", color: "#ea580c" },
  { id: "pon", labelJa: "失言・PON・棒読み", labelEn: "PON & Gaffes", color: "#0ea5e9" },
  { id: "charm", labelJa: "てぇてぇ・涙腺崩壊", labelEn: "Wholesome", color: "#14b8a6" },
  { id: "other", labelJa: "その他事情聴取", labelEn: "Other", color: "#64748b" },
];
const VALID_CRIME_CATS = new Set(CRIME_CATEGORIES.map((c) => c.id));

const EDITION_CONFIGS = [
  {
    id: "2025",
    label: "2025",
    labelJa: "2025",
    year: "2025",
    shortDateEn: "DEC 29",
    shortDateJa: "12/29",
    liveFullEn: "STREAM DEC 29 · 21:00 JST",
    liveFullJa: "配信 12/29 21:00 JST",
    liveShortEn: "DEC 29 ARCHIVE",
    liveShortJa: "12/29 配信",
    dateRangeEn: "Dec 1 – Dec 29, 2025",
    dateRangeJa: "2025/12/01 – 12/29",
    eventEn: "OOZORA POLICE 2025",
    eventJa: "大空警察2025",
    officialStreamUrl: "https://www.youtube.com/watch?v=PnV6_-jqd20",
    officialStreamId: "PnV6_-jqd20",
    officialStreamDateJst: "2025-12-29T21:00:00+09:00",
    officialTweetUrl: "https://x.com/oozorasubaru/status/1995470583690334359",
    officialBanner: "./vtubers/banner_2025.jpg",
    badgeTime: "21:00 JST",
    badgeLinkLabel: "YouTube",
    barcode: "OP-2025-1229",
    hasBaeOfficer: true,
    minYear: 2025,
    maxYear: 2026,
    annotations: { "2025-12-01": "OPEN", "2025-12-29": "LIVE" },
  },
  {
    id: "2024",
    label: "2024",
    labelJa: "2024",
    year: "2024",
    shortDateEn: "DEC 28",
    shortDateJa: "12/28",
    liveFullEn: "STREAM DEC 28 · 21:00 JST",
    liveFullJa: "配信 12/28 21:00 JST",
    liveShortEn: "DEC 28 ARCHIVE",
    liveShortJa: "12/28 配信",
    dateRangeEn: "Dec 9 – Dec 28, 2024",
    dateRangeJa: "2024/12/09 – 12/28",
    eventEn: "OOZORA POLICE 2024",
    eventJa: "大空警察2024",
    officialStreamUrl: "https://www.youtube.com/watch?v=F1uSNR8-oTo",
    officialStreamId: "F1uSNR8-oTo",
    officialStreamDateJst: "2024-12-28T21:00:00+09:00",
    officialTweetUrl: "https://x.com/oozorasubaru/status/1866070782461476953",
    officialBanner: "./vtubers/banner_2024.jpg",
    badgeTime: "21:00 JST",
    badgeLinkLabel: "YouTube",
    barcode: "OP-2024-1228",
    hasBaeOfficer: true,
    minYear: 2024,
    maxYear: 2025,
    annotations: { "2024-12-09": "OPEN", "2024-12-12": "EN", "2024-12-28": "LIVE" },
  },
  {
    id: "2023",
    label: "2023",
    labelJa: "2023",
    year: "2023",
    shortDateEn: "FEB 13",
    shortDateJa: "2/13",
    liveFullEn: "STREAM FEB 13 · 21:00 JST",
    liveFullJa: "配信 2/13 21:00 JST",
    liveShortEn: "FEB 13 ARCHIVE",
    liveShortJa: "2/13 配信",
    dateRangeEn: "Feb 10 – Feb 13, 2023 (Delayed '22)",
    dateRangeJa: "2023/02/10 – 02/13（2022延期回）",
    eventEn: "OOZORA POLICE 2023",
    eventJa: "大空警察2023",
    officialStreamUrl: "https://www.youtube.com/watch?v=kGCJuuSFpbM",
    officialStreamId: "kGCJuuSFpbM",
    officialStreamDateJst: "2023-02-13T21:00:00+09:00",
    officialTweetUrl: "https://x.com/oozorasubaru/status/1624005262507139074",
    officialBanner: "./vtubers/banner_2023.jpg",
    badgeTime: "21:00 JST",
    badgeLinkLabel: "YouTube",
    barcode: "OP-2023-0213",
    hasBaeOfficer: true,
    minYear: 2023,
    maxYear: 2023,
    annotations: { "2023-02-10": "OPEN", "2023-02-13": "LIVE" },
  },
  {
    id: "2022",
    label: "2022",
    labelJa: "2022",
    year: "2022",
    shortDateEn: "POSTPONED",
    shortDateJa: "開催延期",
    liveFullEn: "2022 ANNOUNCEMENT POST",
    liveFullJa: "2022 募集告知ポスト",
    liveShortEn: "2022 NOTICE",
    liveShortJa: "2022 告知",
    dateRangeEn: "Aug 16 – Aug 31, 2022 (Postponed → Feb '23)",
    dateRangeJa: "2022/08/16 – 08/31（2023年2月へ延期）",
    eventEn: "OOZORA POLICE 2022",
    eventJa: "大空警察2022",
    officialStreamUrl: "https://x.com/oozorasubaru/status/1559467727546331136",
    officialStreamId: "",
    officialStreamDateJst: "2022-08-16T18:10:00+09:00",
    officialTweetUrl: "https://x.com/oozorasubaru/status/1559467727546331136",
    officialBanner: "./vtubers/banner_2022.jpg",
    badgeTime: "DELAYED",
    badgeLinkLabel: "X Notice",
    barcode: "OP-2022-HOLD",
    hasBaeOfficer: false,
    minYear: 2022,
    maxYear: 2022,
    annotations: { "2022-08-16": "OPEN", "2022-08-31": "LIVE" },
  },
  {
    id: "2021_july",
    label: "2021 JUL",
    labelJa: "2021 夏",
    year: "2021",
    shortDateEn: "JUL 09",
    shortDateJa: "7/9",
    liveFullEn: "STREAM JUL 09 · 21:00 JST",
    liveFullJa: "配信 7/9 21:00 JST",
    liveShortEn: "JUL 09 ARCHIVE",
    liveShortJa: "7/9 配信",
    dateRangeEn: "Jun 23 – Jul 20, 2021",
    dateRangeJa: "2021/06/23 – 07/20",
    eventEn: "OOZORA POLICE 2021 (JUL)",
    eventJa: "第2回 大空警察 (2021夏)",
    officialStreamUrl: "https://www.youtube.com/watch?v=N16A2XNu0L4",
    officialStreamId: "N16A2XNu0L4",
    officialStreamDateJst: "2021-07-09T21:00:00+09:00",
    officialTweetUrl: "https://x.com/oozorasubaru/status/1407690990245216263",
    officialBanner: "./vtubers/banner_2021_july.jpg",
    badgeTime: "21:00 JST",
    badgeLinkLabel: "YouTube",
    barcode: "OP-2021-0709",
    hasBaeOfficer: false,
    minYear: 2021,
    maxYear: 2021,
    annotations: { "2021-06-23": "OPEN", "2021-07-09": "LIVE" },
  },
  {
    id: "2021_march",
    label: "2021 MAR",
    labelJa: "2021 春",
    year: "2021",
    shortDateEn: "MAR 24",
    shortDateJa: "3/24",
    liveFullEn: "STREAM MAR 24 · 21:00 JST",
    liveFullJa: "配信 3/24 21:00 JST",
    liveShortEn: "MAR 24 ARCHIVE",
    liveShortJa: "3/24 配信",
    dateRangeEn: "Mar 22 – Mar 24, 2021",
    dateRangeJa: "2021/03/22 – 03/24",
    eventEn: "OOZORA POLICE 2021 (MAR)",
    eventJa: "第1回 大空警察 (2021春)",
    officialStreamUrl: "https://www.youtube.com/watch?v=lVxMMjDpJVs",
    officialStreamId: "lVxMMjDpJVs",
    officialStreamDateJst: "2021-03-24T21:00:00+09:00",
    officialTweetUrl: "https://x.com/oozorasubaru/status/1373988900197134336",
    officialBanner: "./vtubers/banner_2021_march.jpg",
    badgeTime: "21:00 JST",
    badgeLinkLabel: "YouTube",
    barcode: "OP-2021-0324",
    hasBaeOfficer: false,
    minYear: 2021,
    maxYear: 2021,
    annotations: { "2021-03-22": "OPEN", "2021-03-24": "LIVE" },
  },
];

function toRelPath(p) {
  return typeof p === "string" && p.startsWith("/") ? `.${p}` : p;
}

function cleanExcerpt(text, maxLen = 118) {
  const s = String(text || "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/@(?:oozorasubaru|hakosbaelz)\b/gi, "")
    .replace(/#(?:oozorapolice\d*|oozora_police|大空警察\d*)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/\s+\S*$/, "") + "…";
}

function parseSecondsParam(val) {
  if (!val) return null;
  const cleaned = decodeURIComponent(String(val)).trim().replace(/\s+/g, "");
  if (/^\d+s?$/i.test(cleaned)) {
    const n = parseInt(cleaned, 10);
    return Number.isFinite(n) && n >= 0 && n < 86400 * 3 ? n : null;
  }
  const hms = cleaned.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (hms && (hms[1] || hms[2] || hms[3])) {
    const sec =
      parseInt(hms[1] || "0", 10) * 3600 +
      parseInt(hms[2] || "0", 10) * 60 +
      parseInt(hms[3] || "0", 10);
    return sec >= 0 && sec < 86400 * 3 ? sec : null;
  }
  return null;
}

function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function parseYouTubeUrl(rawUrl, officialStreamId = "") {
  const cleaned = String(rawUrl || "")
    .trim()
    .replace(/(?:%0A|%0D)+$/gi, "")
    .replace(/[^\x21-\x7E].*$/, ""); // strip glued Japanese text like `...4cQq-7QQHq0の2:27:28`
  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^(?:www\.|m\.)/, "").toLowerCase();
  if (host !== "youtube.com" && host !== "youtu.be") return null;

  let videoId = null;
  let kind = "video";
  const pathParts = parsed.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" && pathParts[0]) {
    videoId = pathParts[0];
  } else if (pathParts[0] === "shorts" && pathParts[1]) {
    videoId = pathParts[1];
    kind = "shorts";
  } else if (pathParts[0] === "live" && pathParts[1]) {
    videoId = pathParts[1];
    kind = "live";
  } else if (pathParts[0] === "embed" && pathParts[1]) {
    videoId = pathParts[1];
  } else if (parsed.searchParams.get("v")) {
    videoId = parsed.searchParams.get("v");
  }

  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;

  const tRaw =
    parsed.searchParams.get("t") ||
    parsed.searchParams.get("start") ||
    parsed.searchParams.get("time_continue");
  const startSeconds = parseSecondsParam(tRaw);

  return {
    url: cleaned,
    videoId,
    kind,
    startSeconds,
    isOfficialStreamRoom: Boolean(officialStreamId && videoId === officialStreamId),
  };
}

function extractTextTimestamps(normText) {
  const found = [];
  const seen = new Set();

  const jpRe = /(?:(\d{1,2})\s*時間\s*)?(\d{1,2})\s*分(?:\s*(\d{1,2})\s*秒)?/g;
  for (const m of normText.matchAll(jpRe)) {
    const h = parseInt(m[1] || "0", 10);
    const min = parseInt(m[2] || "0", 10);
    const sec = parseInt(m[3] || "0", 10);
    if (min > 59 || sec > 59) continue;
    const total = h * 3600 + min * 60 + sec;
    if (total === 0) continue;
    const idx = m.index || 0;
    const ctx = normText.slice(Math.max(0, idx - 6), Math.min(normText.length, idx + m[0].length + 6));
    if (/\d+分(?:間|くらい|ほど)/.test(ctx) && !m[1] && !m[3]) continue;
    if (!seen.has(total)) {
      seen.add(total);
      found.push({ seconds: total, label: formatSeconds(total), source: "text" });
    }
  }

  const colRe = /(?<![/\d])(\d{1,2}):(\d{2})(?::(\d{2}))?(?![:\d])/g;
  for (const m of normText.matchAll(colRe)) {
    const idx = m.index || 0;
    const before = normText.slice(Math.max(0, idx - 12), idx);
    const after = normText.slice(idx + m[0].length, idx + m[0].length + 8);
    if (/\d{1,2}\/\d{1,2}\s*$/.test(before)) continue;
    if (/^\s*(?:〜|~|から|JST|jst|開始|放送|配信)/.test(after)) continue;
    if (/(?:本日|明日|今日|夜|午前|午後|予定)\s*$/.test(before) && !m[3]) continue;

    let total;
    if (m[3] !== undefined) {
      const h = parseInt(m[1], 10);
      const min = parseInt(m[2], 10);
      const sec = parseInt(m[3], 10);
      if (min > 59 || sec > 59) continue;
      total = h * 3600 + min * 60 + sec;
    } else {
      const a = parseInt(m[1], 10);
      const b = parseInt(m[2], 10);
      if (b > 59 || a > 120) continue;
      total = a * 60 + b;
    }
    if (total === 0) continue;
    if (!seen.has(total)) {
      seen.add(total);
      found.push({ seconds: total, label: formatSeconds(total), source: "text" });
    }
  }

  return found.sort((a, b) => a.seconds - b.seconds);
}

function unwrapMediaList(media) {
  if (!media) return [];
  if (Array.isArray(media)) return media;
  if (Array.isArray(media.all)) return media.all;
  const combined = [];
  if (Array.isArray(media.videos)) combined.push(...media.videos);
  if (Array.isArray(media.photos)) combined.push(...media.photos);
  return combined;
}

function loadResources() {
  let manifest = { banner: null, avatars: {} };
  if (fs.existsSync(manifestPath)) {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    manifest.banner = toRelPath(manifest.banner);
    for (const k of Object.keys(manifest.avatars || {})) {
      manifest.avatars[k] = toRelPath(manifest.avatars[k]);
    }
  }
  const youtubeChannels = fs.existsSync(youtubeChannelsPath)
    ? JSON.parse(fs.readFileSync(youtubeChannelsPath, "utf8"))
    : {};
  return { manifest, youtubeChannels };
}

function buildHistoricalEdition(cfg, { manifest, youtubeChannels }) {
  const rawPath = path.join(histDir, `oozora_police_${cfg.id}_tweets.json`);
  const cacheDir = path.join(histDir, `cache_${cfg.id}`);
  const rawAll = JSON.parse(fs.readFileSync(rawPath, "utf8"));
  const classifications = JSON.parse(fs.readFileSync(path.join(cacheDir, "report_classifications.json"), "utf8"));
  const transCache = JSON.parse(fs.readFileSync(path.join(cacheDir, "translations_cache_en.json"), "utf8"));
  const suspectAttributions = JSON.parse(fs.readFileSync(path.join(cacheDir, "suspect_attributions.json"), "utf8"));
  const chargeAttributions = JSON.parse(fs.readFileSync(path.join(cacheDir, "charge_attributions.json"), "utf8"));

  const pickEn = (txt) => (txt && transCache[txt] ? transCache[txt] : txt || "");
  const rosterById = new Map(ROSTER_CATALOG.map((r) => [r.id, r]));
  const talentHandleMap = new Map(
    ROSTER_CATALOG.filter((r) => r.twitterHandle).map((r) => [r.twitterHandle.toLowerCase(), r.id])
  );

  const suspectAgg = new Map();
  for (const r of ROSTER_CATALOG) {
    suspectAgg.set(r.id, {
      ...r,
      avatar: manifest.avatars[r.id] || null,
      reportCount: 0,
      clipCount: 0,
      youtubeCount: 0,
      totalLikes: 0,
      totalViews: 0,
      topLikes: 0,
      charges: new Map(),
      crimeCounts: new Map(),
      accomplices: new Map(),
      editions: new Map(),
    });
  }

  const enrichedReports = [];
  const evidenceItems = [];
  const seenEvidenceKey = new Set();
  const dailyMap = new Map();
  const hourlyJst = new Array(24).fill(0);
  const crimeCounts = new Map(CRIME_CATEGORIES.map((c) => [c.id, 0]));
  const langCounts = new Map();

  let caseReportCount = 0;
  let talentPleaCount = 0;
  let streamRoomCount = 0;
  let unrelatedCount = 0;
  let totalLikes = 0;
  let totalViews = 0;
  let skippedNecro = 0;

  // Deduplicate standalone tweets that are already absorbed as continuation_tweets of another verified report
  const absorbedContIds = new Set();
  for (const rec of rawAll.tweets || []) {
    const rid = String(rec.id);
    const kind = classifications[rid]?.kind;
    if (kind !== "case_report" && kind !== "talent_plea") continue;
    for (const c of rec.continuation_tweets || []) {
      const cid = String(c?.id || "");
      if (cid && cid !== rid) absorbedContIds.add(cid);
    }
  }

  for (const rec of rawAll.tweets || []) {
    const id = String(rec.id);
    if (absorbedContIds.has(id)) continue;
    const jstStr = rec.created_at_jst || "";
    const yr = Number(jstStr.slice(0, 4)) || 0;
    if (yr && (yr < cfg.minYear || yr > cfg.maxYear)) {
      skippedNecro++;
      continue;
    }

    const clsEntry = classifications[id];
    const recordKind = clsEntry?.kind || "unrelated";
    const classificationReason = clsEntry?.reason || null;
    const isActualReport = recordKind === "case_report" || recordKind === "talent_plea";

    if (recordKind === "case_report") caseReportCount++;
    else if (recordKind === "talent_plea") talentPleaCount++;
    else if (recordKind === "stream_room") streamRoomCount++;
    else unrelatedCount++;

    const baseText = rec.text || "";
    const contList = Array.isArray(rec.continuation_tweets) ? rec.continuation_tweets : [];
    const contText = contList.map((c) => c.text || "").filter(Boolean).join("\n\n");
    const quotedRaw = rec.quoted_status || null;
    const quotedText = quotedRaw?.text || "";
    const normBase = `${baseText}\n${contText}`.normalize("NFKC");
    const normCombined = `${baseText}\n${contText}\n${quotedText}`.normalize("NFKC");
    const authorHandle = (rec.author?.screen_name || rec.author_handle || "").toLowerCase();
    const authorTalentId = talentHandleMap.get(authorHandle) || null;

    // URLs & YouTube
    const urlPool = new Set(rec.urls || []);
    for (const c of contList) {
      for (const u of c.urls || []) urlPool.add(u);
    }
    if (quotedRaw?.url) urlPool.add(quotedRaw.url);
    for (const m of normCombined.match(/https?:\/\/[^\s)\]<>"']+/g) || []) {
      urlPool.add(m.replace(/[、。.,]+$/, ""));
    }
    const youtubeLinks = [];
    const seenVid = new Set();
    for (const rawUrl of urlPool) {
      const yt = parseYouTubeUrl(rawUrl, cfg.officialStreamId);
      if (!yt) continue;
      const key = `${yt.videoId}:${yt.startSeconds ?? "none"}`;
      if (!seenVid.has(key)) {
        seenVid.add(key);
        youtubeLinks.push(yt);
      }
    }

    // Media (unwrap FxTwitter dict)
    const mediaPool = [];
    const seenMedia = new Set();
    const addMedia = (m, from) => {
      if (!m || !m.url || seenMedia.has(m.url)) return;
      seenMedia.add(m.url);
      mediaPool.push({
        type: m.type,
        url: m.url,
        thumbnailUrl: m.thumbnail_url || m.url,
        width: m.width || null,
        height: m.height || null,
        duration: m.duration || null,
        from,
      });
    };
    for (const m of unwrapMediaList(rec.media)) addMedia(m, "root");
    for (const c of contList) {
      for (const m of unwrapMediaList(c.media)) addMedia(m, "thread");
    }
    for (const m of unwrapMediaList(quotedRaw?.media)) addMedia(m, "quote");

    const videos = mediaPool.filter((m) => m.type === "video" || m.type === "gif");
    const photos = mediaPool.filter((m) => m.type === "photo" || m.type === "image");
    const substantiveYt = youtubeLinks.filter((y) => !y.isOfficialStreamRoom);
    const hasStreamRoomLink = youtubeLinks.some((y) => y.isOfficialStreamRoom);

    // Timestamps
    const timestamps = [];
    const seenSec = new Set();
    for (const yt of substantiveYt) {
      if (yt.startSeconds !== null && yt.startSeconds > 0 && !seenSec.has(yt.startSeconds)) {
        seenSec.add(yt.startSeconds);
        timestamps.push({
          seconds: yt.startSeconds,
          label: formatSeconds(yt.startSeconds),
          source: "url",
          videoId: yt.videoId,
        });
      }
    }
    for (const ts of extractTextTimestamps(normBase)) {
      if (!seenSec.has(ts.seconds)) {
        seenSec.add(ts.seconds);
        timestamps.push({ ...ts, videoId: substantiveYt[0]?.videoId || null });
      }
    }
    timestamps.sort((a, b) => a.seconds - b.seconds);

    // Suspects & charges
    const attrEntry = suspectAttributions[id];
    const suspects = Array.isArray(attrEntry?.suspects)
      ? [...new Set(attrEntry.suspects.filter((sid) => rosterById.has(sid)))]
      : [];
    const suspectSet = new Set(suspects);
    const mentioned = Array.isArray(attrEntry?.mentioned)
      ? [...new Set(attrEntry.mentioned.filter((sid) => rosterById.has(sid) && !suspectSet.has(sid)))]
      : [];

    const chAttr = chargeAttributions[id];
    const chargesEn = Array.isArray(chAttr?.chargesEn)
      ? chAttr.chargesEn.map((c) => String(c).trim()).filter(Boolean)
      : [];
    const charges = Array.isArray(chAttr?.chargesJa)
      ? chAttr.chargesJa.map((c) => String(c).trim()).filter(Boolean)
      : [...chargesEn];
    const crimeCategories = Array.isArray(chAttr?.crimeCategories)
      ? [...new Set(chAttr.crimeCategories.filter((c) => VALID_CRIME_CATS.has(c)))]
      : ["other"];
    if (!crimeCategories.length) crimeCategories.push("other");

    const chargePairs = chargesEn.map((en, i) => ({ ja: charges[i] || en, en }));
    const chargesBySuspect = {};
    const crimeCategoriesBySuspect = {};
    for (const sid of suspects) {
      const attributedPairs = chAttr?.chargesBySuspect?.[sid];
      if (Array.isArray(attributedPairs)) {
        chargesBySuspect[sid] = attributedPairs
          .filter((pair) => pair && (pair.en || pair.ja))
          .map((pair) => ({ ja: String(pair.ja || pair.en), en: String(pair.en || pair.ja) }));
      }
      const attributedCats = chAttr?.crimeCategoriesBySuspect?.[sid];
      if (Array.isArray(attributedCats)) {
        crimeCategoriesBySuspect[sid] = [...new Set(attributedCats.filter((c) => VALID_CRIME_CATS.has(c)))];
      }
    }
    const uniqueChargesEn = [...new Set(chargesEn)];

    const likes = rec.metrics?.likes || 0;
    const views = rec.metrics?.views || 0;
    const lang = rec.lang || "unknown";
    const dayKey = jstStr.slice(0, 10);

    if (isActualReport) {
      totalLikes += likes;
      totalViews += views;
      langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
      if (dayKey) {
        if (!dailyMap.has(dayKey)) {
          dailyMap.set(dayKey, { date: dayKey, total: 0, cases: 0, clips: 0, likes: 0 });
        }
        const d = dailyMap.get(dayKey);
        d.total++;
        d.cases++;
        if (substantiveYt.length > 0 || videos.length > 0) d.clips++;
        d.likes += likes;
      }
      const hourMatch = jstStr.match(/T(\d{2}):/);
      if (hourMatch) {
        const h = parseInt(hourMatch[1], 10);
        if (h >= 0 && h < 24) hourlyJst[h]++;
      }
    }

    const primaryYt = substantiveYt[0] || null;
    const primaryStartSeconds =
      (primaryYt && primaryYt.startSeconds) || (timestamps[0] && timestamps[0].seconds) || 0;
    const hasPlayableVideo = Boolean(primaryYt || videos.length > 0);
    const hasEvidence = Boolean(hasPlayableVideo || photos.length > 0);
    const textEn = pickEn(baseText);
    const continuationsEn = contList.map((c) => {
      const cText = c.text || "";
      return {
        id: String(c.id || ""),
        createdAtJst: c.created_at_jst || "",
        text: cText,
        textEn: pickEn(cText),
        media: unwrapMediaList(c.media),
        urls: c.urls || [],
      };
    });
    const fullText = [baseText, ...contList.map((c) => c.text || "").filter(Boolean)].join("\n\n---\n\n");
    const fullTextEn = [textEn, ...continuationsEn.map((c) => c.textEn).filter(Boolean)].join("\n\n---\n\n");
    const quotedTextEn = quotedRaw ? pickEn(quotedText) : null;
    const summaryEn = cleanExcerpt(textEn, 118) || uniqueChargesEn[0] || null;
    const previewTextEn = cleanExcerpt(textEn, 140);

    const enriched = {
      id,
      edition: cfg.id,
      editionLabel: cfg.label,
      url: rec.url,
      createdAtJst: jstStr,
      createdTs: rec.created_timestamp || 0,
      dateKey: dayKey,
      author: {
        screenName: rec.author?.screen_name || rec.author_handle || "unknown",
        name: rec.author?.name || rec.author?.screen_name || rec.author_handle || "unknown",
        avatarUrl: rec.author?.avatar_url || null,
        followers: rec.author?.followers || null,
        verified: Boolean(rec.author?.verified),
        isTalent: Boolean(authorTalentId),
        talentId: authorTalentId,
      },
      text: baseText,
      textEn,
      ...(continuationsEn.length > 0 ? { fullText, fullTextEn } : {}),
      summaryEn,
      continuations: continuationsEn,
      quotedStatus: quotedRaw
        ? {
            id: String(quotedRaw.id || ""),
            url: quotedRaw.url || "",
            createdAtJst: quotedRaw.created_at || "",
            authorScreenName: quotedRaw.author?.screen_name || "",
            authorName: quotedRaw.author?.name || quotedRaw.author?.screen_name || "",
            text: quotedText,
            textEn: quotedTextEn,
            media: unwrapMediaList(quotedRaw.media),
          }
        : null,
      lang,
      hashtags: rec.hashtags || [],
      metrics: {
        likes,
        reposts: rec.metrics?.retweets || rec.metrics?.reposts || 0,
        replies: rec.metrics?.replies || 0,
        quotes: rec.metrics?.quotes || 0,
        views,
      },
      recordKind,
      classificationReason,
      suspects,
      mentioned,
      charges,
      chargesEn: uniqueChargesEn,
      chargesBySuspect,
      crimeCategoriesBySuspect,
      crimeCategories,
      youtubeLinks: substantiveYt,
      hasStreamRoomLink,
      timestamps,
      primaryStartSeconds,
      videos,
      photos,
      hasPlayableVideo,
      hasTimestampedYt: Boolean(primaryYt && timestamps.length > 0),
      hasEvidence,
    };

    enrichedReports.push(enriched);

    if (isActualReport) {
      for (const cid of crimeCategories) {
        crimeCounts.set(cid, (crimeCounts.get(cid) || 0) + 1);
      }
      for (const sid of suspects) {
        const agg = suspectAgg.get(sid);
        if (!agg) continue;
        agg.reportCount++;
        agg.totalLikes += likes;
        agg.totalViews += views;
        if (likes > agg.topLikes) agg.topLikes = likes;
        if (videos.length > 0) agg.clipCount++;
        if (substantiveYt.length > 0) agg.youtubeCount++;
        agg.editions.set(cfg.id, (agg.editions.get(cfg.id) || 0) + 1);
        const suspectChargePairs = chargesBySuspect[sid] || (suspects.length === 1 ? chargePairs : []);
        for (const pair of suspectChargePairs) {
          const cur = agg.charges.get(pair.en) || { label: pair.ja, count: 0 };
          cur.count++;
          agg.charges.set(pair.en, cur);
        }
        const suspectCats = crimeCategoriesBySuspect[sid] || (suspects.length === 1 ? crimeCategories : []);
        for (const cid of suspectCats) {
          agg.crimeCounts.set(cid, (agg.crimeCounts.get(cid) || 0) + 1);
        }
        for (const other of suspects) {
          if (other !== sid) {
            agg.accomplices.set(other, (agg.accomplices.get(other) || 0) + 1);
          }
        }
      }

      if (primaryYt) {
        const eKey = `yt:${primaryYt.videoId}:${id}`;
        if (!seenEvidenceKey.has(eKey)) {
          seenEvidenceKey.add(eKey);
          evidenceItems.push({
            id: `ev-yt-${id}`,
            reportId: id,
            edition: cfg.id,
            editionLabel: cfg.label,
            mediaKind:
              timestamps.length > 0
                ? "yt_timestamped"
                : primaryYt.kind === "shorts"
                  ? "yt_shorts"
                  : "youtube",
            videoId: primaryYt.videoId,
            youtubeKind: primaryYt.kind,
            youtubeUrl: primaryYt.url,
            startSeconds: primaryStartSeconds,
            timestamps,
            thumbnailUrl: `https://i.ytimg.com/vi/${primaryYt.videoId}/hqdefault.jpg`,
            suspects,
            charges,
            chargesEn: uniqueChargesEn,
            summaryEn,
            crimeCategories,
            likes,
            views,
            createdTs: enriched.createdTs,
            createdAtJst: jstStr,
            authorName: enriched.author.name,
            authorScreenName: enriched.author.screenName,
            previewText: baseText.replace(/\s+/g, " ").slice(0, 140),
            previewTextEn,
          });
        }
      } else if (videos.length > 0) {
        const v = videos[0];
        evidenceItems.push({
          id: `ev-xvid-${id}`,
          reportId: id,
          edition: cfg.id,
          editionLabel: cfg.label,
          mediaKind: "x_video",
          videoUrl: v.url,
          duration: v.duration,
          thumbnailUrl: v.thumbnailUrl,
          timestamps: [],
          startSeconds: 0,
          suspects,
          charges,
          chargesEn: uniqueChargesEn,
          summaryEn,
          crimeCategories,
          likes,
          views,
          createdTs: enriched.createdTs,
          createdAtJst: jstStr,
          authorName: enriched.author.name,
          authorScreenName: enriched.author.screenName,
          previewText: baseText.replace(/\s+/g, " ").slice(0, 140),
          previewTextEn,
        });
      } else if (photos.length > 0 && recordKind === "case_report") {
        const p = photos[0];
        evidenceItems.push({
          id: `ev-photo-${id}`,
          reportId: id,
          edition: cfg.id,
          editionLabel: cfg.label,
          mediaKind: "photo",
          photoUrl: p.url,
          photoCount: photos.length,
          thumbnailUrl: p.thumbnailUrl || p.url,
          timestamps: [],
          startSeconds: 0,
          suspects,
          charges,
          chargesEn: uniqueChargesEn,
          summaryEn,
          crimeCategories,
          likes,
          views,
          createdTs: enriched.createdTs,
          createdAtJst: jstStr,
          authorName: enriched.author.name,
          authorScreenName: enriched.author.screenName,
          previewText: baseText.replace(/\s+/g, " ").slice(0, 140),
          previewTextEn,
        });
      }
    }
  }

  const suspectsList = [...suspectAgg.values()]
    .map((s) => ({
      id: s.id,
      nameJa: s.nameJa,
      nameEn: s.nameEn,
      division: s.division,
      divisionEn: DIVISION_EN_MAP[s.division] || s.division,
      unit: s.unit,
      unitEn: UNIT_EN_MAP[s.unit] || s.unit,
      officerRole:
        s.id === "oozora_subaru"
          ? "Chief"
          : s.id === "hakos_baelz" && cfg.hasBaeOfficer
            ? "Officer"
            : null,
      accentColor: s.accentColor,
      twitterHandle: s.twitterHandle,
      youtubeUrl: youtubeChannels[s.id] || null,
      avatar: s.avatar,
      reportCount: s.reportCount,
      clipCount: s.clipCount,
      youtubeCount: s.youtubeCount,
      playableCount: s.clipCount + s.youtubeCount,
      totalLikes: s.totalLikes,
      totalViews: s.totalViews,
      topLikes: s.topLikes,
      topCharges: [...s.charges.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 16)
        .map(([en, v]) => ({ label: v.label, labelEn: en, count: v.count })),
      crimeBreakdown: [...s.crimeCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([cid, count]) => ({ id: cid, count })),
      accomplices: [...s.accomplices.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([aid, count]) => {
          const other = rosterById.get(aid);
          return {
            id: aid,
            count,
            nameJa: other?.nameJa || aid,
            nameEn: other?.nameEn || aid,
            avatar: manifest.avatars[aid] || null,
            accentColor: other?.accentColor || "#64748b",
          };
        }),
    }))
    .filter((s) => s.reportCount > 0 || s.officerRole)
    .sort((a, b) => b.reportCount - a.reportCount || b.totalLikes - a.totalLikes);

  const divisionMap = new Map();
  for (const s of suspectsList) {
    if (!divisionMap.has(s.division)) {
      divisionMap.set(s.division, {
        division: s.division,
        divisionEn: DIVISION_EN_MAP[s.division] || s.division,
        suspects: 0,
        reports: 0,
        clips: 0,
        likes: 0,
      });
    }
    const d = divisionMap.get(s.division);
    if (s.reportCount > 0) d.suspects++;
    d.reports += s.reportCount;
    d.clips += s.playableCount;
    d.likes += s.totalLikes;
  }

  const dailyTimeline = [...dailyMap.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({
      ...d,
      annotation: cfg.annotations?.[d.date] || null,
    }));

  evidenceItems.sort((a, b) => b.likes - a.likes || b.createdTs - a.createdTs);

  const output = {
    meta: {
      editionId: cfg.id,
      label: cfg.label,
      labelJa: cfg.labelJa,
      year: cfg.year,
      event: cfg.eventEn,
      eventJa: cfg.eventJa,
      shortDateEn: cfg.shortDateEn,
      shortDateJa: cfg.shortDateJa,
      liveFullEn: cfg.liveFullEn,
      liveFullJa: cfg.liveFullJa,
      liveShortEn: cfg.liveShortEn,
      liveShortJa: cfg.liveShortJa,
      dateRangeEn: cfg.dateRangeEn,
      dateRangeJa: cfg.dateRangeJa,
      barcode: cfg.barcode,
      hasBaeOfficer: cfg.hasBaeOfficer,
      officialStreamUrl: cfg.officialStreamUrl,
      officialStreamDateJst: cfg.officialStreamDateJst,
      officialTweetUrl: cfg.officialTweetUrl,
      officialBanner: cfg.officialBanner || manifest.banner,
      badgeTime: cfg.badgeTime || "21:00 JST",
      badgeLinkLabel: cfg.badgeLinkLabel || "Subaru Ch.",
    },
    officialTweets: [],
    kpis: {
      totalReports: enrichedReports.length,
      caseReports: caseReportCount,
      talentPleas: talentPleaCount,
      verifiedReports: caseReportCount + talentPleaCount,
      streamRoomShares: streamRoomCount,
      unrelatedFiltered: unrelatedCount,
      filteredOut: streamRoomCount + unrelatedCount,
      accusedSuspects: suspectsList.filter((s) => s.reportCount > 0).length,
      playableVideos: evidenceItems.filter((e) => e.mediaKind !== "photo").length,
      timestampedYt: evidenceItems.filter((e) => e.mediaKind === "yt_timestamped").length,
      youtubeItems: evidenceItems.filter((e) => e.mediaKind.startsWith("yt") || e.mediaKind === "youtube").length,
      xVideoClips: evidenceItems.filter((e) => e.mediaKind === "x_video").length,
      photoExhibits: evidenceItems.filter((e) => e.mediaKind === "photo").length,
      totalLikes,
      totalViews,
      threadReports: enrichedReports.filter(
        (r) => (r.recordKind === "case_report" || r.recordKind === "talent_plea") && r.continuations.length > 0
      ).length,
    },
    crimeCategories: CRIME_CATEGORIES.map((c) => ({
      ...c,
      count: crimeCounts.get(c.id) || 0,
    })).sort((a, b) => b.count - a.count),
    divisions: [...divisionMap.values()].sort((a, b) => b.reports - a.reports),
    languages: [...langCounts.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
    dailyTimeline,
    hourlyJst,
    suspects: suspectsList,
    evidenceItems,
    reports: enrichedReports.sort((a, b) => b.metrics.likes - a.metrics.likes || b.createdTs - a.createdTs),
  };

  const outPath = path.join(outDir, `oozora_police_${cfg.id}_enriched.json`);
  fs.writeFileSync(outPath, JSON.stringify(output), "utf8");
  console.log(
    `[editions] ${cfg.id.padEnd(10)} -> verified=${output.kpis.verifiedReports} suspects=${output.kpis.accusedSuspects} videos=${output.kpis.playableVideos} (timed=${output.kpis.timestampedYt}) photos=${output.kpis.photoExhibits} skipped_necro=${skippedNecro}`
  );
  return output;
}

function buildAllYearsEdition(editionDatasets, { manifest, youtubeChannels }) {
  const rosterById = new Map(ROSTER_CATALOG.map((r) => [r.id, r]));
  const suspectAgg = new Map();
  for (const r of ROSTER_CATALOG) {
    suspectAgg.set(r.id, {
      ...r,
      avatar: manifest.avatars[r.id] || null,
      reportCount: 0,
      clipCount: 0,
      youtubeCount: 0,
      totalLikes: 0,
      totalViews: 0,
      topLikes: 0,
      charges: new Map(),
      crimeCounts: new Map(),
      accomplices: new Map(),
      editions: new Map(),
    });
  }

  const allReports = [];
  const seenReportIds = new Set();
  const allEvidence = [];
  const seenEvIds = new Set();
  const hourlyJst = new Array(24).fill(0);
  const crimeCounts = new Map(CRIME_CATEGORIES.map((c) => [c.id, 0]));
  const langCounts = new Map();
  const editionTimeline = [];

  let caseReports = 0;
  let talentPleas = 0;
  let streamRoomShares = 0;
  let unrelatedFiltered = 0;
  let totalLikes = 0;
  let totalViews = 0;
  let threadReports = 0;

  // Chronological order for timeline bars (oldest -> newest)
  const chronological = [...editionDatasets].reverse();
  for (const ds of chronological) {
    const edId = ds.meta.editionId;
    const edLabel = ds.meta.label;
    editionTimeline.push({
      date: ds.meta.shortTimelineKey || edLabel,
      total: ds.kpis.verifiedReports,
      cases: ds.kpis.verifiedReports,
      clips: ds.kpis.playableVideos,
      likes: ds.kpis.totalLikes,
      annotation: edLabel,
    });

    for (let h = 0; h < 24; h++) {
      hourlyJst[h] += ds.hourlyJst?.[h] || 0;
    }

    for (const r of ds.reports || []) {
      if (seenReportIds.has(r.id)) continue;
      seenReportIds.add(r.id);
      const tagged = r.edition ? r : { ...r, edition: edId, editionLabel: edLabel };

      const isActual = tagged.recordKind === "case_report" || tagged.recordKind === "talent_plea";
      if (tagged.recordKind === "case_report") caseReports++;
      else if (tagged.recordKind === "talent_plea") talentPleas++;
      else if (tagged.recordKind === "stream_room") streamRoomShares++;
      else unrelatedFiltered++;

      if (!isActual) continue;
      allReports.push(tagged);
      if ((tagged.continuations || []).length > 0) threadReports++;
      const likes = tagged.metrics?.likes || 0;
      const views = tagged.metrics?.views || 0;
      totalLikes += likes;
      totalViews += views;
      langCounts.set(tagged.lang || "unknown", (langCounts.get(tagged.lang || "unknown") || 0) + 1);

      for (const cid of tagged.crimeCategories || []) {
        if (VALID_CRIME_CATS.has(cid)) crimeCounts.set(cid, (crimeCounts.get(cid) || 0) + 1);
      }

      const suspects = tagged.suspects || [];
      const chargePairs = (tagged.chargesEn || []).map((en, i) => ({
        ja: tagged.charges?.[i] || en,
        en,
      }));
      for (const sid of suspects) {
        const agg = suspectAgg.get(sid);
        if (!agg) continue;
        agg.reportCount++;
        agg.totalLikes += likes;
        agg.totalViews += views;
        if (likes > agg.topLikes) agg.topLikes = likes;
        if ((tagged.videos || []).length > 0) agg.clipCount++;
        if ((tagged.youtubeLinks || []).length > 0) agg.youtubeCount++;
        agg.editions.set(edId, (agg.editions.get(edId) || 0) + 1);

        const sPairs = tagged.chargesBySuspect?.[sid] || (suspects.length === 1 ? chargePairs : []);
        for (const pair of sPairs) {
          const cur = agg.charges.get(pair.en) || { label: pair.ja, count: 0 };
          cur.count++;
          agg.charges.set(pair.en, cur);
        }
        const sCats = tagged.crimeCategoriesBySuspect?.[sid] || (suspects.length === 1 ? tagged.crimeCategories : []);
        for (const cid of sCats || []) {
          if (VALID_CRIME_CATS.has(cid)) agg.crimeCounts.set(cid, (agg.crimeCounts.get(cid) || 0) + 1);
        }
        for (const other of suspects) {
          if (other !== sid) agg.accomplices.set(other, (agg.accomplices.get(other) || 0) + 1);
        }
      }
    }

    for (const ev of ds.evidenceItems || []) {
      if (seenEvIds.has(ev.id)) continue;
      seenEvIds.add(ev.id);
      allEvidence.push(ev.edition ? ev : { ...ev, edition: edId, editionLabel: edLabel });
    }
  }

  const suspectsList = [...suspectAgg.values()]
    .map((s) => ({
      id: s.id,
      nameJa: s.nameJa,
      nameEn: s.nameEn,
      division: s.division,
      divisionEn: DIVISION_EN_MAP[s.division] || s.division,
      unit: s.unit,
      unitEn: UNIT_EN_MAP[s.unit] || s.unit,
      officerRole: s.officerRole || null,
      accentColor: s.accentColor,
      twitterHandle: s.twitterHandle,
      youtubeUrl: youtubeChannels[s.id] || null,
      avatar: s.avatar,
      reportCount: s.reportCount,
      clipCount: s.clipCount,
      youtubeCount: s.youtubeCount,
      playableCount: s.clipCount + s.youtubeCount,
      totalLikes: s.totalLikes,
      totalViews: s.totalViews,
      topLikes: s.topLikes,
      editionsBreakdown: [...s.editions.entries()].map(([id, count]) => ({ id, count })),
      topCharges: [...s.charges.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 16)
        .map(([en, v]) => ({ label: v.label, labelEn: en, count: v.count })),
      crimeBreakdown: [...s.crimeCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([cid, count]) => ({ id: cid, count })),
      accomplices: [...s.accomplices.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([aid, count]) => {
          const other = rosterById.get(aid);
          return {
            id: aid,
            count,
            nameJa: other?.nameJa || aid,
            nameEn: other?.nameEn || aid,
            avatar: manifest.avatars[aid] || null,
            accentColor: other?.accentColor || "#64748b",
          };
        }),
    }))
    .filter((s) => s.reportCount > 0 || s.officerRole)
    .sort((a, b) => b.reportCount - a.reportCount || b.totalLikes - a.totalLikes);

  const divisionMap = new Map();
  for (const s of suspectsList) {
    if (!divisionMap.has(s.division)) {
      divisionMap.set(s.division, {
        division: s.division,
        divisionEn: DIVISION_EN_MAP[s.division] || s.division,
        suspects: 0,
        reports: 0,
        clips: 0,
        likes: 0,
      });
    }
    const d = divisionMap.get(s.division);
    if (s.reportCount > 0) d.suspects++;
    d.reports += s.reportCount;
    d.clips += s.playableCount;
    d.likes += s.totalLikes;
  }

  allEvidence.sort((a, b) => b.likes - a.likes || b.createdTs - a.createdTs);
  allReports.sort((a, b) => (b.metrics?.likes || 0) - (a.metrics?.likes || 0) || b.createdTs - a.createdTs);

  const output = {
    meta: {
      editionId: "all",
      label: "ALL (2021–26)",
      labelJa: "全期間 (2021–26)",
      year: "2021–26",
      event: "OOZORA POLICE · ALL YEARS",
      eventJa: "大空警察 全期間アーカイブ",
      shortDateEn: "7 EDITIONS",
      shortDateJa: "全7回",
      liveFullEn: "CAREER ARCHIVE · 2021–2026",
      liveFullJa: "全7回アーカイブ 2021–2026",
      liveShortEn: "2021–2026 LIVE",
      liveShortJa: "2021–26 配信",
      dateRangeEn: "Mar 2021 – Dec 2026 (7 Editions)",
      dateRangeJa: "2021年3月 – 2026年12月（全7回）",
      barcode: "OP-ALL-2021-2026",
      hasBaeOfficer: true,
      officialStreamUrl: "https://www.youtube.com/live/Cw94Sr0El3M",
      officialStreamDateJst: "2026-12-28T21:00:00+09:00",
      officialTweetUrl: "https://x.com/oozorasubaru/status/2123748746974708113",
      officialBanner: manifest.banner,
    },
    officialTweets: [],
    kpis: {
      totalReports: allReports.length,
      caseReports,
      talentPleas,
      verifiedReports: caseReports + talentPleas,
      streamRoomShares,
      unrelatedFiltered,
      filteredOut: streamRoomShares + unrelatedFiltered,
      accusedSuspects: suspectsList.filter((s) => s.reportCount > 0).length,
      playableVideos: allEvidence.filter((e) => e.mediaKind !== "photo").length,
      timestampedYt: allEvidence.filter((e) => e.mediaKind === "yt_timestamped").length,
      youtubeItems: allEvidence.filter((e) => e.mediaKind.startsWith("yt") || e.mediaKind === "youtube").length,
      xVideoClips: allEvidence.filter((e) => e.mediaKind === "x_video").length,
      photoExhibits: allEvidence.filter((e) => e.mediaKind === "photo").length,
      totalLikes,
      totalViews,
      threadReports,
    },
    crimeCategories: CRIME_CATEGORIES.map((c) => ({
      ...c,
      count: crimeCounts.get(c.id) || 0,
    })).sort((a, b) => b.count - a.count),
    divisions: [...divisionMap.values()].sort((a, b) => b.reports - a.reports),
    languages: [...langCounts.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
    dailyTimeline: editionTimeline,
    hourlyJst,
    suspects: suspectsList,
    evidenceItems: allEvidence,
    reports: allReports,
  };

  const outPath = path.join(outDir, "oozora_police_all_enriched.json");
  fs.writeFileSync(outPath, JSON.stringify(output), "utf8");
  console.log(
    `[editions] ALL        -> verified=${output.kpis.verifiedReports} suspects=${output.kpis.accusedSuspects} videos=${output.kpis.playableVideos} (timed=${output.kpis.timestampedYt}) photos=${output.kpis.photoExhibits}`
  );
  console.log(
    "[editions] ALL-TIME TOP 10 MOST WANTED:",
    output.suspects
      .slice(0, 10)
      .map((s) => `${s.nameEn}: ${s.reportCount} cases (${s.playableCount} vid)`)
      .join(" | ")
  );
  return output;
}

function main() {
  const resources = loadResources();

  // Load 2026 enriched JSON and ensure edition metadata fields are populated
  const path2026 = path.join(outDir, "oozora_police_2026_enriched.json");
  const ds2026 = JSON.parse(fs.readFileSync(path2026, "utf8"));
  ds2026.meta = {
    ...ds2026.meta,
    editionId: "2026",
    label: "2026",
    labelJa: "2026",
    year: "2026",
    event: "OOZORA POLICE 2026",
    eventJa: "大空警察2026",
    shortDateEn: "DEC 28",
    shortDateJa: "12/28",
    liveFullEn: "LIVE DEC 28 · 21:00 JST",
    liveFullJa: "配信 12/28 21:00 JST",
    liveShortEn: "DEC 28 LIVE",
    liveShortJa: "12/28 配信",
    dateRangeEn: "Nov 20 – Dec 24, 2026",
    dateRangeJa: "2026/11/20 – 12/24",
    barcode: "OP-2026-1228",
    hasBaeOfficer: true,
  };
  fs.writeFileSync(path2026, JSON.stringify(ds2026), "utf8");

  const editionDatasets = [ds2026];
  for (const cfg of EDITION_CONFIGS) {
    editionDatasets.push(buildHistoricalEdition(cfg, resources));
  }

  const dsAll = buildAllYearsEdition(editionDatasets, resources);

  const editionsIndex = [
    {
      id: "all",
      label: "ALL",
      labelJa: "全期間",
      fullLabel: "ALL (2021–26)",
      fullLabelJa: "全期間 (2021–26)",
      file: "./data/oozora_police_all_enriched.json",
      verifiedReports: dsAll.kpis.verifiedReports,
      playableVideos: dsAll.kpis.playableVideos,
      accusedSuspects: dsAll.kpis.accusedSuspects,
    },
    ...editionDatasets.map((ds) => ({
      id: ds.meta.editionId,
      label: ds.meta.label,
      labelJa: ds.meta.labelJa,
      fullLabel: ds.meta.event,
      fullLabelJa: ds.meta.eventJa,
      file: `./data/oozora_police_${ds.meta.editionId}_enriched.json`,
      verifiedReports: ds.kpis.verifiedReports,
      playableVideos: ds.kpis.playableVideos,
      accusedSuspects: ds.kpis.accusedSuspects,
    })),
  ];

  fs.writeFileSync(path.join(outDir, "editions.json"), JSON.stringify(editionsIndex, null, 2) + "\n", "utf8");
  console.log("[editions] Wrote public/data/editions.json with", editionsIndex.length, "editions!");
}

main();
