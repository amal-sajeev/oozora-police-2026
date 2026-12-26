#!/usr/bin/env node
/**
 * Local Ollama pipeline for Oozora Police (any year, zero cloud API quota).
 *
 * Runs up to 3 resumable stages using a local Ollama model (default: qwen3.5:9b):
 *   1. classify  -> <out-dir>/report_classifications.json
 *   2. translate -> <out-dir>/translations_cache_en.json
 *   3. analyze   -> <out-dir>/suspect_attributions.json + <out-dir>/charge_attributions.json
 *
 * Example (previous year dataset):
 *   node scripts/process-local-ollama.mjs \
 *     --input oozora_police_2025_tweets.json \
 *     --out-dir scripts/cache_2025 \
 *     --year 2025
 *
 * Example (quick 5-tweet test):
 *   node scripts/process-local-ollama.mjs --out-dir tmp_test --limit 5
 */

import fs from "node:fs";
import path from "node:path";
import { buildHololiveTranslationContext } from "./hololive-translation-context.mjs";
import { ROSTER_CATALOG } from "./roster-catalog.mjs";

const VALID_KINDS = new Set(["case_report", "talent_plea", "stream_room", "unrelated"]);
const VALID_CATEGORIES = new Set([
  "assault",
  "chaos",
  "charm",
  "fraud",
  "harassment",
  "other",
  "pon",
  "theft",
]);
const VALID_ROSTER_IDS = new Set(ROSTER_CATALOG.map((r) => r.id));
const ROSTER_COMPACT = ROSTER_CATALOG.map(
  (r) => `${r.id}: ${r.nameEn} (${r.nameJa}; ${(r.aliases || []).slice(0, 5).join(", ")})`
).join("\n");

const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;
const URL_RE = /https?:\/\/\S+/g;

function parseArgs(argv) {
  const args = {
    input: "oozora_police_2026_all_2026_tweets.json",
    outDir: "scripts",
    year: 2026,
    model: "qwen3.5:9b",
    url: "http://127.0.0.1:11434",
    stages: ["classify", "translate", "analyze"],
    limit: 0,
    force: false,
    numCtx: 4096,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--input" && argv[i + 1]) args.input = argv[++i];
    else if (a === "--out-dir" && argv[i + 1]) args.outDir = argv[++i];
    else if (a === "--year" && argv[i + 1]) args.year = Number(argv[++i]) || 2026;
    else if (a === "--model" && argv[i + 1]) args.model = argv[++i];
    else if (a === "--url" && argv[i + 1]) args.url = argv[++i].replace(/\/+$/, "");
    else if (a === "--stages" && argv[i + 1]) {
      args.stages = argv[++i]
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
    } else if (a === "--limit" && argv[i + 1]) args.limit = Number(argv[++i]) || 0;
    else if (a === "--num-ctx" && argv[i + 1]) args.numCtx = Number(argv[++i]) || 4096;
    else if (a === "--force") args.force = true;
    else if (a === "--help" || a === "-h") {
      console.log(`Usage: node scripts/process-local-ollama.mjs [options]
  --input <path>      Input tweet JSON (default: oozora_police_2026_all_2026_tweets.json)
  --out-dir <dir>     Output cache directory (default: scripts)
  --year <YYYY>       Oozora Police event year (default: 2026)
  --model <name>      Ollama model name (default: qwen3.5:9b)
  --url <http://...>  Ollama base URL (default: http://127.0.0.1:11434)
  --stages <list>     Comma-separated: classify,translate,analyze (default: all 3)
  --limit <N>         Process at most N tweets (default: 0 = all)
  --num-ctx <N>       Context window tokens (default: 4096)
  --force             Re-process already cached entries`);
      process.exit(0);
    }
  }
  return args;
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, filePath);
}

function loadTweets(inputPath) {
  const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.tweets)) return raw.tweets;
  throw new Error(`Unsupported tweet JSON format in ${inputPath}`);
}

function needsTranslation(text, lang) {
  if (!text || !text.trim()) return false;
  if (CJK_RE.test(text)) return true;
  if (lang && !["en", "und", "qme", "zxx", "qht", "qam"].includes(lang)) return true;
  return false;
}

async function ollamaChat({ baseUrl, model, system, user, jsonMode = false, numCtx = 4096 }) {
  const body = {
    model,
    stream: false,
    think: false,
    keep_alive: "10m",
    options: {
      temperature: 0.1,
      num_ctx: numCtx,
    },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
  if (jsonMode) body.format = "json";

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ollama HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }
  const data = await res.json();
  let content = (data?.message?.content || "").trim();
  content = content.replace(/<think>[\s\S]*?<\/think>\s*/g, "").trim();
  return content;
}

function parseJsonStrict(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error(`Invalid JSON from model: ${raw.slice(0, 200)}`);
  }
}

function buildClassifySystem(year) {
  return `You classify tweets scraped for the hololive "Oozora Police ${year}" (#大空警察${year} / #OozoraPolice${year}) event.

Return ONLY valid JSON: {"kind": "...", "reason": "short <=12 word English reason"}

Allowed "kind" values:
- "case_report": A fan/viewer submitting an actual comedic tip-off, allegation, crime report, clip, or evidence accusing one or more hololive talents (or YAGOO/staff) of a funny offense.
- "talent_plea": A hololive talent themselves directly pleading for help, self-reporting, or begging Oozora Police to arrest someone.
- "stream_room": Official announcements, call-for-reports tweets by hosts (Subaru/Bae), stream waiting room links, schedule reminders, or live-watch reaction tweets with no specific accusation.
- "unrelated": Fanart, generic praise, meta-commentary ("can't wait!"), spam, or tweets unrelated to accusing someone for Oozora Police.

Be strict: announcements asking fans to submit reports are "stream_room", NOT "case_report".`;
}

function buildAnalyzeSystem(year) {
  return `You extract suspects, mentioned non-suspects, concise charges, and crime categories from an Oozora Police ${year} report.

CANONICAL TALENT ROSTER (use ONLY these exact IDs):
${ROSTER_COMPACT}

ALLOWED CRIME CATEGORIES (pick 1-2 that genuinely fit):
- "assault": violence, murder, arson, bullying, physical threats, Minecraft killing
- "chaos": unhinged comedy, unrestrained mayhem, destructive pranks, breaking rules
- "charm": overly cute/lewd/swoon-worthy appeal, flirting, emotional damage, wholesome pleas
- "fraud": scamming, lying, impersonation, identity fraud, fake alibis, clickbait
- "harassment": creepy remarks, stalking, lewd/sus comments, sniffing, workplace harassment
- "pon": clumsy blunders, mishearing words, slips of the tongue, forgetting things, technical gaffes
- "theft": stealing items/food/money, gambling embezzlement, unpaid debts
- "other": anything that does not clearly fit the 7 categories above

RULES:
1. "suspects": ONLY talents who are actually being ACCUSED / reported in the tweet. Do NOT include Oozora Subaru or Hakos Baelz just because the tweet addresses "@oozorasubaru" or "Chief Subaru" — put hosts/victims/witnesses in "mentioned" instead!
2. "chargesEn": 1-3 short, punchy English charge titles (each <= 28 characters, Title Case, e.g. "Gambling Embezzlement", "Verbal Blunder Spree").
3. "chargesJa": matching concise Japanese charge titles (1-to-1 with chargesEn).
4. If there are 2+ suspects with distinct allegations, also include "chargesBySuspect" mapping each suspect_id to [{"en": "...", "ja": "..."}] and "crimeCategoriesBySuspect" mapping each suspect_id to ["..."].
5. Return ONLY valid JSON with keys: suspects, mentioned, chargesEn, chargesJa, crimeCategories (and optionally chargesBySuspect, crimeCategoriesBySuspect).`;
}

async function translateWithValidation({ baseUrl, model, system, text, numCtx }) {
  const origUrls = text.match(URL_RE) || [];
  let translated = await ollamaChat({
    baseUrl,
    model,
    system,
    user: `Translate this tweet into English:\n\n${text}`,
    jsonMode: false,
    numCtx,
  });

  // Strip accidental surrounding quotes
  if (
    translated.length >= 2 &&
    ((translated.startsWith('"') && translated.endsWith('"')) ||
      (translated.startsWith("'") && translated.endsWith("'")))
  ) {
    translated = translated.slice(1, -1).trim();
  }

  const missingUrls = origUrls.filter((u) => !translated.includes(u));
  const hasCjk = CJK_RE.test(translated);

  if (missingUrls.length > 0 || hasCjk) {
    const fixHints = [];
    if (missingUrls.length > 0) {
      fixHints.push(`Include these exact URLs verbatim: ${missingUrls.join(", ")}`);
    }
    if (hasCjk) {
      fixHints.push("Remove ALL Japanese/Chinese/Korean characters (do not put original words in parentheses).");
    }
    const retry = await ollamaChat({
      baseUrl,
      model,
      system,
      user: `Fix this English translation of the tweet below.\nFixes needed: ${fixHints.join(" ")}\nOutput ONLY the fixed English translation.\n\nOriginal tweet:\n${text}\n\nDraft translation:\n${translated}`,
      jsonMode: false,
      numCtx,
    });
    if (retry) translated = retry.replace(/^["']|["']$/g, "").trim();
  }
  return translated;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const inputPath = path.resolve(args.input);
  const outDir = path.resolve(args.outDir);

  // Quick health check against Ollama
  try {
    const ping = await fetch(`${args.url}/api/tags`);
    if (!ping.ok) throw new Error(`HTTP ${ping.status}`);
  } catch (err) {
    console.error(`Cannot reach Ollama at ${args.url}: ${err.message}`);
    console.error("Make sure Ollama is running (`ollama serve`).");
    process.exit(1);
  }

  let tweets = loadTweets(inputPath);
  if (args.limit > 0) tweets = tweets.slice(0, args.limit);

  const clsPath = path.join(outDir, "report_classifications.json");
  const trPath = path.join(outDir, "translations_cache_en.json");
  const suspPath = path.join(outDir, "suspect_attributions.json");
  const chgPath = path.join(outDir, "charge_attributions.json");

  const classifications = readJsonSafe(clsPath, {});
  const translations = readJsonSafe(trPath, {});
  const suspects = readJsonSafe(suspPath, {});
  const charges = readJsonSafe(chgPath, {});

  const classifySystem = buildClassifySystem(args.year);
  const translateSystem = buildHololiveTranslationContext(args.year);
  const analyzeSystem = buildAnalyzeSystem(args.year);

  console.log(
    `[local-ollama] model=${args.model} year=${args.year} tweets=${tweets.length} stages=${args.stages.join(",")} out=${outDir}`
  );

  // Stage 1: Classify
  if (args.stages.includes("classify")) {
    let done = 0;
    let skipped = 0;
    for (const t of tweets) {
      const id = String(t.id);
      if (!args.force && classifications[id]) {
        skipped++;
        continue;
      }
      const author = t.author_handle || t.author || "unknown";
      const prompt = `Author: @${author}\nLang: ${t.lang || "unknown"}\nTweet:\n${t.text || ""}`;
      const raw = await ollamaChat({
        baseUrl: args.url,
        model: args.model,
        system: classifySystem,
        user: prompt,
        jsonMode: true,
        numCtx: args.numCtx,
      });
      const parsed = parseJsonStrict(raw);
      const kind = VALID_KINDS.has(parsed.kind) ? parsed.kind : "unrelated";
      const reason = String(parsed.reason || "").slice(0, 140);
      classifications[id] = { kind, reason };
      writeJsonAtomic(clsPath, classifications);
      done++;
      console.log(`  [classify ${done}/${tweets.length - skipped}] ${id} -> ${kind} (${reason})`);
    }
    console.log(`[classify] processed=${done} skipped=${skipped}`);
  }

  // Filter to verified reports for translate & analyze stages
  const verifiedTweets = tweets.filter((t) => {
    const c = classifications[String(t.id)];
    if (!c) return !args.stages.includes("classify"); // if classify wasn't run, process all input tweets
    return c.kind === "case_report" || c.kind === "talent_plea";
  });

  // Stage 2: Translate
  if (args.stages.includes("translate")) {
    let done = 0;
    let skipped = 0;
    for (const t of verifiedTweets) {
      const textsToTranslate = [];
      if (needsTranslation(t.text, t.lang)) textsToTranslate.push(t.text);
      if (Array.isArray(t.thread_replies)) {
        for (const r of t.thread_replies) {
          const rText = typeof r === "string" ? r : r?.text;
          if (needsTranslation(rText, t.lang)) textsToTranslate.push(rText);
        }
      }
      for (const src of textsToTranslate) {
        if (!args.force && translations[src]) {
          skipped++;
          continue;
        }
        const en = await translateWithValidation({
          baseUrl: args.url,
          model: args.model,
          system: translateSystem,
          text: src,
          numCtx: args.numCtx,
        });
        translations[src] = en;
        writeJsonAtomic(trPath, translations);
        done++;
        console.log(`  [translate ${done}] ${t.id} (${t.lang || "?"}) -> ${en.replace(/\s+/g, " ").slice(0, 90)}`);
      }
    }
    console.log(`[translate] processed=${done} skipped=${skipped}`);
  }

  // Stage 3: Suspect & Charge Attribution
  if (args.stages.includes("analyze")) {
    let done = 0;
    let skipped = 0;
    for (const t of verifiedTweets) {
      const id = String(t.id);
      if (!args.force && suspects[id] && charges[id]) {
        skipped++;
        continue;
      }
      const enText = translations[t.text] || t.text || "";
      const author = t.author_handle || t.author || "unknown";
      const prompt = `Author: @${author}\nOriginal:\n${t.text || ""}\n\nEnglish:\n${enText}`;
      const raw = await ollamaChat({
        baseUrl: args.url,
        model: args.model,
        system: analyzeSystem,
        user: prompt,
        jsonMode: true,
        numCtx: Math.max(args.numCtx, 6144),
      });
      const parsed = parseJsonStrict(raw);

      const cleanSuspects = [...new Set((parsed.suspects || []).filter((x) => VALID_ROSTER_IDS.has(x)))];
      const cleanMentioned = [
        ...new Set((parsed.mentioned || []).filter((x) => VALID_ROSTER_IDS.has(x) && !cleanSuspects.includes(x))),
      ];
      suspects[id] = { suspects: cleanSuspects, mentioned: cleanMentioned };

      const cleanChargesEn = (parsed.chargesEn || [])
        .map((s) => String(s).trim())
        .filter(Boolean)
        .slice(0, 4);
      const cleanChargesJa = (parsed.chargesJa || [])
        .map((s) => String(s).trim())
        .filter(Boolean)
        .slice(0, 4);
      const cleanCats = [...new Set((parsed.crimeCategories || []).filter((c) => VALID_CATEGORIES.has(c)))];
      if (cleanCats.length === 0) cleanCats.push("other");

      const chargeEntry = {
        chargesEn: cleanChargesEn.length ? cleanChargesEn : ["General Misconduct"],
        chargesJa: cleanChargesJa.length ? cleanChargesJa : ["迷惑行為罪"],
        crimeCategories: cleanCats,
        notAReport: false,
      };

      if (cleanSuspects.length > 1 && parsed.chargesBySuspect && typeof parsed.chargesBySuspect === "object") {
        const bySusp = {};
        for (const sid of cleanSuspects) {
          const arr = parsed.chargesBySuspect[sid];
          if (Array.isArray(arr) && arr.length) {
            bySusp[sid] = arr
              .map((item) => ({
                ja: String(item?.ja || "").trim(),
                en: String(item?.en || "").trim(),
              }))
              .filter((item) => item.en);
          }
        }
        if (Object.keys(bySusp).length) chargeEntry.chargesBySuspect = bySusp;
      }

      if (
        cleanSuspects.length > 1 &&
        parsed.crimeCategoriesBySuspect &&
        typeof parsed.crimeCategoriesBySuspect === "object"
      ) {
        const catsBySusp = {};
        for (const sid of cleanSuspects) {
          const arr = parsed.crimeCategoriesBySuspect[sid];
          if (Array.isArray(arr)) {
            const valid = [...new Set(arr.filter((c) => VALID_CATEGORIES.has(c)))];
            if (valid.length) catsBySusp[sid] = valid;
          }
        }
        if (Object.keys(catsBySusp).length) chargeEntry.crimeCategoriesBySuspect = catsBySusp;
      }

      charges[id] = chargeEntry;
      writeJsonAtomic(suspPath, suspects);
      writeJsonAtomic(chgPath, charges);
      done++;
      console.log(
        `  [analyze ${done}/${verifiedTweets.length - skipped}] ${id} -> suspects=[${cleanSuspects.join(",")}] charges=[${chargeEntry.chargesEn.join("; ")}] cats=[${cleanCats.join(",")}]`
      );
    }
    console.log(`[analyze] processed=${done} skipped=${skipped}`);
  }

  console.log("[local-ollama] All requested stages complete!");
}

main().catch((err) => {
  console.error("[local-ollama] Fatal:", err);
  process.exit(1);
});
