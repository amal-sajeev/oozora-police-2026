import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HOLOLIVE_TRANSLATION_CONTEXT } from "./hololive-translation-context.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const enrichedPath = path.join(rootDir, "public", "data", "oozora_police_2026_enriched.json");
const cachePath = path.join(__dirname, "translations_cache_en.json");
const llmProgressPath = path.join(__dirname, "translations_llm_en.json");
const classificationsPath = path.join(__dirname, "report_classifications.json");
const LEFTOVER_CJK_RE = /[\u3040-\u309e\u30a1-\u30fa\u4e00-\u9fff\uac00-\ud7af]/;
const URL_RE = /https?:\/\/[^\s)>"']+/g;

function needsTranslation(text, lang) {
  if (!text || !text.trim()) return false;
  if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(text)) return true;
  if (lang && !["en", "unknown", "und", "zxx", "qme"].includes(lang)) return true;
  return false;
}

function getDroppedUrls(src, en) {
  const srcUrls = src.match(URL_RE) || [];
  if (!srcUrls.length) return [];
  return srcUrls.filter((u) => !en.includes(u));
}

async function translateBatchOpenAI(items, apiKey, model = "gpt-4o-mini", baseUrl = "https://api.openai.com/v1", opts = {}) {
  const endpoint = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const payload = items.map((text, i) => ({ i, text }));
  const cleanupNote = opts.cleanup
    ? "IMPORTANT CLEANUP PASS: Some previous attempts left non-English characters or dropped https:// URLs. Translate EVERY remaining non-English word, kanji, kana, hangul, or hashtag into natural English, leave ZERO non-English words behind, and copy EVERY https:// URL from the source EXACTLY verbatim.\n"
    : "";

  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 90000);
      const res = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: opts.cleanup ? 0.1 : 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: HOLOLIVE_TRANSLATION_CONTEXT },
            {
              role: "user",
              content:
                cleanupNote +
                'Translate each item in this JSON array into English. Return JSON object {"translations": [{"i": number, "en": string}, ...]}.\n' +
                JSON.stringify(payload),
            },
          ],
        }),
      });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        const errText = await res.text();
        throw new Error(`OpenAI HTTP ${res.status}: ${errText.slice(0, 200)}`);
      }
      if (!res.ok) {
        const errText = await res.text();
        const fatal = new Error(`OpenAI HTTP ${res.status}: ${errText.slice(0, 200)}`);
        fatal.noRetry = true;
        throw fatal;
      }
      const data = await res.json();
      const rawContent = data.choices?.[0]?.message?.content || "{}";
      const parsed = JSON.parse(rawContent);
      const out = new Map();
      for (const row of parsed.translations || []) {
        if (typeof row.i === "number" && typeof row.en === "string" && row.en.trim()) {
          out.set(row.i, row.en.trim());
        }
      }
      return out;
    } catch (err) {
      lastErr = err;
      if (err.noRetry || attempt === 3) break;
      const delayMs = 1500 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 500);
      console.warn(`  [RETRY ${attempt}/3] ${err.message} (waiting ${delayMs}ms)`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastErr;
}

async function runPool(items, concurrency, worker) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) return;
      await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
}

async function googleTranslateFallback(text) {
  const body = new URLSearchParams({ q: text }).toString();
  const res = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "Mozilla/5.0" },
    body,
  });
  if (!res.ok) return null;
  const json = await res.json();
  return Array.isArray(json?.[0]) ? json[0].map((seg) => seg?.[0] || "").join("").trim() : null;
}

async function main() {
  const forceAll = process.argv.includes("--force");
  const includeFiltered = process.argv.includes("--include-filtered");
  const modelArgIdx = process.argv.indexOf("--model");
  const apiKey = process.env.OPENAI_API_KEY || "";
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const model = (modelArgIdx >= 0 && process.argv[modelArgIdx + 1]) || process.env.OPENAI_MODEL || "gpt-4o-mini";

  const data = JSON.parse(fs.readFileSync(enrichedPath, "utf8"));
  let classifications = null;
  if (!includeFiltered && fs.existsSync(classificationsPath)) {
    try {
      classifications = JSON.parse(fs.readFileSync(classificationsPath, "utf8"));
      console.log(`[translate:en] Filtering via ${path.basename(classificationsPath)} (pass --include-filtered to include non-reports)`);
    } catch {
      classifications = null;
    }
  }
  const allStrings = new Set();
  const addAll = (text, lang) => {
    if (!text || !text.trim() || !needsTranslation(text, lang)) return;
    allStrings.add(text);
  };

  for (const r of data.reports || []) {
    if (classifications && classifications[r.id]) {
      const kind = classifications[r.id].kind;
      if (kind !== "case_report" && kind !== "talent_plea") continue;
    }
    addAll(r.text, r.lang);
    for (const c of r.continuations || []) addAll(c.text, r.lang);
    if (r.quotedStatus?.text) addAll(r.quotedStatus.text, null);
    for (const ch of r.charges || []) addAll(ch, null);
  }
  for (const o of data.officialTweets || []) addAll(o.text, o.lang);

  // Seed strictly from scripts/translations_llm_en.json when using OpenAI (never old Google Translate cache).
  let cache = {};
  if (!forceAll) {
    const seedPath = apiKey && fs.existsSync(llmProgressPath) ? llmProgressPath : !apiKey && fs.existsSync(cachePath) ? cachePath : null;
    if (seedPath) {
      try {
        cache = JSON.parse(fs.readFileSync(seedPath, "utf8"));
        console.log(`[translate:en] Seeded ${Object.keys(cache).length} entries from ${path.basename(seedPath)}`);
      } catch {
        cache = {};
      }
    }
  }

  const allList = [...allStrings];
  const todo = allList.filter((text) => forceAll || !cache[text]);
  const saveProgress = () => {
    fs.writeFileSync(apiKey ? llmProgressPath : cachePath, JSON.stringify(cache, null, 2), "utf8");
  };

  console.log(
    `[translate:en] Mode: ${
      apiKey ? `OpenAI (${model} @ ${baseUrl}) with Hololive context` : "Google Translate fallback (no OPENAI_API_KEY)"
    } | Total unique: ${allList.length} | Remaining: ${todo.length}`
  );

  let ok = 0;
  let fail = 0;

  if (apiKey) {
    const batchSize = 25;
    const batches = [];
    for (let start = 0; start < todo.length; start += batchSize) {
      batches.push(todo.slice(start, start + batchSize));
    }

    let doneBatches = 0;
    await runPool(batches, 4, async (batch, bIdx) => {
      try {
        const resMap = await translateBatchOpenAI(batch, apiKey, model, baseUrl);
        batch.forEach((src, idx) => {
          const en = resMap.get(idx);
          if (en) {
            cache[src] = en;
            ok++;
          } else {
            fail++;
          }
        });
      } catch (err) {
        console.error(`  [WARN] Batch ${bIdx + 1}/${batches.length} failed:`, err.message);
        fail += batch.length;
      }
      doneBatches++;
      saveProgress();
      console.log(`[translate:en] Main ${doneBatches}/${batches.length} batches done (cached=${Object.keys(cache).length}, ok=${ok}, fail=${fail})`);
    });

    // Validation & Cleanup Pass: missing entries, leftover CJK/kana, or dropped URLs.
    const flagged = allList.filter((src) => {
      const en = cache[src];
      if (!en || !en.trim()) return true;
      if (LEFTOVER_CJK_RE.test(en)) return true;
      if (getDroppedUrls(src, en).length > 0) return true;
      return false;
    });

    if (flagged.length > 0) {
      console.log(`[translate:en] Cleanup pass: ${flagged.length} flagged item(s) (missing / leftover CJK / dropped URL)...`);
      const cleanupBatches = [];
      for (let start = 0; start < flagged.length; start += batchSize) {
        cleanupBatches.push(flagged.slice(start, start + batchSize));
      }
      let cleanupOk = 0;
      let cleanupFail = 0;
      await runPool(cleanupBatches, 4, async (batch, bIdx) => {
        try {
          const resMap = await translateBatchOpenAI(batch, apiKey, model, baseUrl, { cleanup: true });
          batch.forEach((src, idx) => {
            const en = resMap.get(idx);
            if (en) {
              // Accept if previously missing, or if strictly cleaner/equal without dropping URLs.
              const prev = cache[src] || "";
              const prevCjk = (prev.match(new RegExp(LEFTOVER_CJK_RE.source, "g")) || []).length;
              const newCjk = (en.match(new RegExp(LEFTOVER_CJK_RE.source, "g")) || []).length;
              const prevDrop = getDroppedUrls(src, prev).length;
              const newDrop = getDroppedUrls(src, en).length;
              if (!prev || newCjk < prevCjk || (newCjk === prevCjk && newDrop <= prevDrop)) {
                cache[src] = en;
                cleanupOk++;
              }
            } else {
              cleanupFail++;
            }
          });
        } catch (err) {
          console.error(`  [WARN] Cleanup batch ${bIdx + 1}/${cleanupBatches.length} failed:`, err.message);
          cleanupFail += batch.length;
        }
        saveProgress();
      });
      console.log(`[translate:en] Cleanup done (updated=${cleanupOk}, fail=${cleanupFail})`);
    }

    const stillMissing = allList.filter((src) => !cache[src] || !cache[src].trim());
    const stillCjk = allList.filter((src) => cache[src] && LEFTOVER_CJK_RE.test(cache[src]));
    const stillDroppedUrl = allList.filter((src) => cache[src] && getDroppedUrls(src, cache[src]).length > 0);
    console.log(
      `[translate:en] Final check: cached=${allList.length - stillMissing.length}/${allList.length}, missing=${stillMissing.length}, leftoverCJK=${stillCjk.length}, droppedUrls=${stillDroppedUrl.length}`
    );
    if (stillCjk.length) {
      for (const s of stillCjk.slice(0, 10)) {
        console.log(`  [CJK] ${cache[s].slice(0, 120)}`);
      }
    }
    if (stillDroppedUrl.length) {
      for (const s of stillDroppedUrl.slice(0, 5)) {
        console.log(`  [URL] missing=${getDroppedUrls(s, cache[s]).join(", ")}`);
      }
    }

    if (stillMissing.length === 0) {
      fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), "utf8");
      if (fs.existsSync(llmProgressPath)) {
        fs.unlinkSync(llmProgressPath);
      }
      console.log(`[translate:en] Finalized ${cachePath} and removed ${path.basename(llmProgressPath)}.`);
    } else {
      console.error(`[translate:en] Kept ${path.basename(llmProgressPath)} because ${stillMissing.length} item(s) are still missing.`);
      process.exitCode = 1;
    }
  } else {
    for (let i = 0; i < todo.length; i++) {
      const src = todo[i];
      const tr = await googleTranslateFallback(src);
      if (tr) {
        cache[src] = tr;
        ok++;
      } else {
        fail++;
      }
      if ((i + 1) % 50 === 0 || i + 1 === todo.length) {
        saveProgress();
        console.log(`[translate:en] Progress ${i + 1}/${todo.length} (ok=${ok}, fail=${fail})`);
      }
      await new Promise((r) => setTimeout(r, 90));
    }
    saveProgress();
    console.log(`[translate:en] Done! Cached=${Object.keys(cache).length}, ok=${ok}, fail=${fail}`);
  }
}

main();
