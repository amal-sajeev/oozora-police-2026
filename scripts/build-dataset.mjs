import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROSTER_CATALOG } from "./roster-catalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const allTweetsPath = path.join(rootDir, "oozora_police_2026_all_2026_tweets.json");
const manifestPath = path.join(rootDir, "public", "vtubers", "manifest.json");
const transCachePath = path.join(__dirname, "translations_cache_en.json");
const classificationsPath = path.join(__dirname, "report_classifications.json");
const suspectAttributionsPath = path.join(__dirname, "suspect_attributions.json");
const chargeAttributionsPath = path.join(__dirname, "charge_attributions.json");
const youtubeChannelsPath = path.join(__dirname, "youtube_channels.json");
const outDir = path.join(rootDir, "public", "data");
const outPath = path.join(outDir, "oozora_police_2026_enriched.json");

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

const CHARGE_EN_EXACT = {
  "後輩使用後のトイレ匂い嗅ぎ罪": "Bathroom Sniffing",
  "窃盗罪": "Theft",
  "殺人罪": "Murder",
  "詐欺罪": "Fraud",
  "詐欺": "Fraud",
  "スバ友身代わり罪": "Fan Human Shield",
  "カカオ窃盗罪": "Cocoa Theft",
  "恐喝未遂罪": "Attempted Extortion",
  "脅迫罪": "Intimidation",
  "過剰防衛と放火罪": "Excessive Force & Arson",
  "やーらし!濡れ衣罪": "False Lewd Accusation",
  "やーらし！濡れ衣罪": "False Lewd Accusation",
  "ぼったくり詐欺罪": "Price-Gouging Scam",
  "コロシ★まわり罪": "Minecraft Killing Spree",
  "食品衛生法違反": "Health Code Violation",
  "ラーメン屋のお金横領罪": "Ramen Shop Embezzlement",
  "ぼいんぼいん罪": "Excessive Boing-Boing",
  "暗殺未遂(?)、テロリズム(??)": "Attempted Assassination",
  "暗殺未遂(？)、テロリズム(？？)": "Attempted Assassination",
  "虚偽告訴等罪": "False Accusation",
  "セクハラ": "Harassment",
  "クローン量産罪": "Illegal Cloning",
  "先輩後輩ホロメンへの脅迫罪": "Intimidating Holomems",
  "後輩をツーキル罪": "Double-Killing a Junior",
  "下ネタ強要罪": "Forcing Lewd Jokes",
  "本物の森カリオペを生成した疑い": "Summoning Real Calliope",
  "下ネタ共同行為罪": "Joint Lewd Jokes",
  "猥褻行為配信罪": "Lewd Broadcast",
  "国家錬金法違反の疑い": "Forbidden Alchemy",
  "望遠鏡無断覗き見罪、クレームネズミ罪、および勝手な評論罪": "Peeping & Unsolicited Critique",
  "勝手に産卵捏造罪・悪徳ぼったくり商法罪": "Fake Egg Price-Gouging",
  "業務上横領罪": "Embezzlement",
  "横領": "Embezzlement",
  "つまみ食い罪": "Snacking Theft",
  "MVエッッッッッ罪": "Too Spicy MV",
  "わいせつ強要罪": "Coerced Lewdness",
  "マイクラ内殺人と殺人未遂": "Minecraft Murder",
  "限界飯ハラスメント罪": "Cursed Meal Harassment",
  "妄想暴走罪": "Runaway Delusions",
  "五十歩百歩罪": "Pot Calling Kettle",
  "競馬場においてたくさんのホロメンのスカートを覗いていた容疑": "Racetrack Peeping",
  "ラーメンバイト中にてレジの中のお金を盗み、ギャンブルを行った容疑": "Register Theft for Gambling",
  "食品文化毀損罪": "Food Culture Crime",
  "ダイナミックPP罪": "Dynamic PP",
  "無限連鎖講防止法違反": "Pyramid Scheme Violation",
  "犯行宣言罪": "Declaring Crimes",
  "脅迫罪、傷害罪": "Intimidation & Assault",
  "金策優先・DV彼氏ムーブ罪": "Toxic Boyfriend Moves",
  "自演罪": "Sockpuppet Self-Call",
  "じった先輩を斧を持って脅した脅迫罪": "Axe Intimidation",
  "外部コラボでのGartic Phoneにてゴールデンシャワー(2:09:14)": "Gartic Phone Golden Shower",
  "傷害、及び監禁罪": "Assault & Confinement",
  "オホ声配信罪": "Wild Noises on Stream",
  "頭の中がやーらし過ぎ罪": "Down-Bad Thoughts",
  "パンチラ行為": "Indecent Peek",
  "拉致・監禁": "Kidnapping & Confinement",
  "為了討獎勵而自導自演(假自首)罪": "Staged Confession",
  "隱瞞貓咪身份詐欺,和誘發社內修羅場罪": "Catfish Fraud & Drama",
  "犯罪予告と銅のダジャレ": "Crime Threats & Copper Puns",
  "フィッシングショート動画罪": "Bait Shorts Scam",
  "棒読み罪": "Deadpan Script Reading",
  "ラキハラ罪": "Lucky-Phrase Harassment",
  "女児だから無罪": "\"Too Young\" Defense",
  "ブッキー放置罪": "Leaving Bukky Unchecked",
  "○人教唆、○人企図": "Murder Incitement",
  "●人罪": "Murder",
  "無自覚主人公": "Oblivious Protagonist",
  "葬送のおかーレン罪": "Frieren Parody Crime",
  "人体実験罪、○人推奨罪": "Human Experiments",
  "暴行罪、横領罪": "Assault & Embezzlement",
  "あそび★まわり隊の子に圧をかける": "Pressuring Juniors",
  "業務上横領(ギャンブル)": "Gambling Embezzlement",
  "オカズTier表でホロライブ全土を困惑させる": "Curated Tier List Chaos",
  "バナナをセンシティブに扱い35Pを困惑させ、逆ギレ": "Banana Bit & Rage",
};

function translateChargeEn(raw, transCache = {}) {
  const clean = String(raw || "").trim();
  if (!clean) return null;
  if (CHARGE_EN_EXACT[clean]) return CHARGE_EN_EXACT[clean];
  // Already mostly English
  if (/^[A-Za-z0-9\s'".,!?()/:&\-]+$/.test(clean)) return clean;
  if (transCache[clean]) return transCache[clean].replace(/[."]+$/, "").trim();
  if (/詐欺|ぼったくり/.test(clean)) return "Fraud";
  if (/横領/.test(clean)) return "Embezzlement";
  if (/窃盗|盗み/.test(clean)) return "Theft";
  if (/殺人|殺害|コロシ|○人|●人/.test(clean)) return "Murder";
  if (/放火|マグマ/.test(clean)) return "Arson";
  if (/脅迫|恐喝/.test(clean)) return "Intimidation";
  if (/傷害|暴行/.test(clean)) return "Assault";
  if (/監禁|拉致|誘拐/.test(clean)) return "Kidnapping";
  if (/セクハラ|下ネタ|猥褻|わいせつ|やーらし/.test(clean)) return "Harassment";
  if (/衛生/.test(clean)) return "Health Violation";
  if (/自演/.test(clean)) return "Self-Staging";
  if (/未遂/.test(clean)) return "Attempted Offense";
  return null;
}

function cleanExcerpt(text, maxLen = 110) {
  const s = String(text || "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/@oozorasubaru\b/gi, "")
    .replace(/#(?:oozorapolice2026|oozorapolice|大空警察2026|大空警察)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/\s+\S*$/, "") + "…";
}

const CURATED_SUMMARIES_EN = {
  "2123898706613399896": "Kaela begs Subaru directly for help",
  "2129184058366382162": "Fanart: Subaru calls out Raden's loud outfit",
  "2123795507458056323": "Akirose shocks the cast with her New Year's comedy bit",
  "2124482260686741533": "Riona sniffs the bathroom right after junior Mela leaves",
  "2124290230174056776": "Tsuzuri eats gifted meat; Kyoko commits Minecraft murder",
  "2124378110405771349": "Roboco checks 'I am not a robot' to launch a game",
  "2125623091598684410": "Subaru uses her own fans as a shield against Kronii",
  "2126528987908477084": "Noel and Vivi mishear Okayu identically — twice",
  "2123992245003243687": "Pekora accused of stealing cocoa in Minecraft",
  "2128556144750916022": "Vivi wraps up a year of questionable moments on stream",
  "2123753006298775585": "YAGOO reads his cue cards deadpan while Fubuki runs wild",
  "2127896007967142279": "Baelz makes fans cry during REGALIA live",
  "2123981042684228082": "Mela demands 51% of COVER Corp. stock during a quiz",
  "2123773348945784922": "Su intimidates Tsuzuri, Mela & Sopia in Minecraft",
  "2124062169172209815": "Firefighter Mela snaps and fills the area with magma",
  "2124758071599915095": "Vivi accuses seniors and chat after her own mishearings",
  "2123786880869335542": "Subaru posts silent Shorts to bait a 'seiso' image",
  "2123794401751396813": "Biboo drops a baby off a cliff right in front of its mom",
  "2123986634568012200": "Miko steals a grandma's scooter and takes a selfie",
  "2129927111783923819": "Subaru resells Ina's gifted egg as 'Official Ina's Egg'",
  "2124813432604233828": "Subaru wrecks Chihaya's car trying to park it",
  "2124336935795884460": "Kyoko claims to be a 'pro puppy killer' on stream",
  "2123817941628252559": "Su goes on a 5-member Minecraft killing spree",
  "2124130199809954084": "Korone serves day-old tonkatsu with a marshmallow hat",
  "2124409862629343377": "Mela admits: 'I can't put out fires unless there's fire'",
  "2124102134774071640": "Fubuki embezzles cash from the ramen shop register",
  "2124041097903247856": "Gigi exposes Calliope's real-world look on stream",
  "2124129426409738584": "Korone lures viewers with blatant 'boing-boing' bait",
  "2127059727251333364": "Subaru & Kanade clip too incriminating to air",
  "2123751443333316941": "Akirose's unhinged New Year's morning broadcast",
  "2124367705398731218": "Kanata visits holomems to fix PCs after graduation",
  "2123834861152854517": "Ollie makes wild demands on No-Bra Day",
  "2123958810675122321": "Noel clones herself in Tomodachi Life",
  "2124064631459365058": "Tsuzuri & Kyoko frame Sopia over stolen Minecraft food",
};

const CURATED_CHARGES = {
  "2123753006298775585": ["棒読み罪", "ブッキー放置罪"],
};

const CRIME_CATEGORIES = [
  {
    id: "fraud",
    labelJa: "詐欺・ぼったくり",
    labelEn: "Fraud & Scams",
    color: "#f59e0b",
    patterns: [/詐欺/, /ぼったくり/, /詐称/, /捏造/, /虚偽/, /偽装/, /釣りショート/, /釣って/, /騙/, /冤罪/, /濡れ衣/, /scam/i, /fraud/i, /fake/i, /lie/i],
  },
  {
    id: "assault",
    labelJa: "殺人・暴行・凶行",
    labelEn: "Assault & Mayhem",
    color: "#f03c2e",
    patterns: [/殺人/, /殺害/, /暗殺/, /テロ/, /コロシ/, /ツーキル/, /〇し/, /○し/, /殺し/, /殺す/, /殴/, /暴行/, /虐待/, /傷害/, /誘拐/, /軟禁/, /脅迫/, /恐喝/, /murder/i, /kill/i, /kidnap/i, /beat/i, /abuse/i, /threat/i, /assault/i, /crime/i],
  },
  {
    id: "harassment",
    labelJa: "セクハラ・匂い嗅ぎ",
    labelEn: "Harassment & Sus",
    color: "#ec4899",
    patterns: [/セクハラ/, /匂い嗅ぎ/, /ｸﾝｸﾝ/, /クンクン/, /下ネタ/, /ノーブラ/, /ぼいんぼいん/, /やーらし/, /ピンク脳/, /変態/, /盗撮/, /痴漢/, /ラキハラ/, /胸に顔/, /トイレ/, /harass/i, /perv/i, /lewd/i, /nsfw/i, /sus/i],
  },
  {
    id: "theft",
    labelJa: "窃盗・横領",
    labelEn: "Theft",
    color: "#8b5cf6",
    patterns: [/窃盗/, /横領/, /盗み/, /盗んだ/, /泥棒/, /奪/, /パク/, /食い逃げ/, /無銭/, /steal/i, /stole/i, /theft/i, /rob/i, /embezzl/i],
  },
  {
    id: "chaos",
    labelJa: "放火・爆破・衛生違反",
    labelEn: "Arson & Chaos",
    color: "#ea580c",
    patterns: [/放火/, /爆発/, /大破/, /火種/, /マッチポンプ/, /食品衛生/, /不法/, /違法/, /闇討ち/, /器物損壊/, /破壊/, /ピンボール/, / arson/i, /fire/i, /bomb/i, /explode/i, /chaos/i],
  },
  {
    id: "pon",
    labelJa: "失言・PON・棒読み",
    labelEn: "PON & Gaffes",
    color: "#0ea5e9",
    patterns: [/PON/i, /失言/, /棒読み/, /忘却/, /聞き間違い/, /噛み/, /誤訳/, /ギャンブル/, /公営/, /自演/, /カンペ/, /遅刻/, /身代わり/],
  },
  {
    id: "charm",
    labelJa: "てぇてぇ・涙腺崩壊",
    labelEn: "Wholesome",
    color: "#14b8a6",
    patterns: [/てぇてぇ/, /涙腺/, /感動/, /可愛すぎ/, /かわいすぎ/, /善行/, /天使/, /メロ/, /尊い/, /cute/i, /wholesome/i, /cry/i],
  },
  {
    id: "other",
    labelJa: "その他事情聴取",
    labelEn: "Other",
    color: "#64748b",
    patterns: [],
  },
];

const OFFICER_ACCUSATION_CUES = {
  oozora_subaru: [
    /内部告発/,
    /署長を/,
    /所長を/,
    /スバ友身代わり/,
    /イナの卵/,
    /Inaのたまご/i,
    /釣りショート/,
    /公営ギャンブル/,
    /失言王/,
    /ピンボール/,
    /公務員はバイト禁止/,
    /産卵捏造/,
    /ぼったくり商法/,
    /詐欺/,
    /脅迫/,
    /自首/,
  ],
  hakos_baelz: [
    /REGALIA/i,
    /涙腺/,
    /計画的犯行/,
    /容疑者はべーちゃん/,
    /容疑者はベーちゃん/,
    /容疑者はハコス/,
    /ハコス.{0,6}逮捕/,
    /ベーちゃん.{0,6}逮捕/,
    /べーちゃん.{0,6}逮捕/,
  ],
};

function stripNoise(s) {
  return (s || "")
    .normalize("NFKC")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/@oozorasubaru\b/gi, " ")
    .replace(/#(?:oozorapolice2026|大空警察2026|大空警察)\b/gi, " ");
}

function hasAlias(cleanText, alias) {
  const normAlias = alias.normalize("NFKC");
  if (/^[A-Za-z0-9_'.+\s-]+$/.test(normAlias)) {
    const esc = normAlias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![A-Za-z0-9_])${esc}(?![A-Za-z0-9_])`, "i").test(cleanText);
  }
  return cleanText.includes(normAlias);
}

function extractSuspectFieldText(normText) {
  const chunks = [];
  const re = /(?:容疑者|被告人?|対象者?|犯人|Suspect|Accused|Target)\s*(?:[:：=＝・【】\]\s]+|は\s*)([^\n\r]{1,60})/gi;
  for (const m of normText.matchAll(re)) {
    chunks.push(m[1]);
  }
  return chunks.join(" ");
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
      (parseInt(hms[1] || "0", 10) * 3600) +
      (parseInt(hms[2] || "0", 10) * 60) +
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

function parseYouTubeUrl(rawUrl) {
  const cleaned = String(rawUrl || "").trim().replace(/(?:%0A|%0D)+$/gi, "");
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
    kind = "video";
  } else if (pathParts[0] === "shorts" && pathParts[1]) {
    videoId = pathParts[1];
    kind = "shorts";
  } else if (pathParts[0] === "live" && pathParts[1]) {
    videoId = pathParts[1];
    kind = "live";
  } else if (pathParts[0] === "embed" && pathParts[1]) {
    videoId = pathParts[1];
    kind = "video";
  } else if (parsed.searchParams.get("v")) {
    videoId = parsed.searchParams.get("v");
    kind = "video";
  }

  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;

  const tRaw = parsed.searchParams.get("t") || parsed.searchParams.get("start") || parsed.searchParams.get("time_continue");
  const startSeconds = parseSecondsParam(tRaw);

  return {
    url: cleaned,
    videoId,
    kind,
    startSeconds,
    isOfficialStreamRoom: videoId === "Cw94Sr0El3M",
  };
}

function extractTextTimestamps(normText) {
  const found = [];
  const seen = new Set();

  // 1. Japanese: 1時間23分45秒 / 22分32秒 / 8分52秒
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

  // 2. Colon timestamps: 1:23:45 or 50:57 (exclude dates like 12/28 21:00 or 2026/12/07 21:00)
  const colRe = /(?<![/\d])(\d{1,2}):(\d{2})(?::(\d{2}))?(?![:\d])/g;
  for (const m of normText.matchAll(colRe)) {
    const idx = m.index || 0;
    const before = normText.slice(Math.max(0, idx - 12), idx);
    const after = normText.slice(idx + m[0].length, idx + m[0].length + 8);
    // Skip clock times attached to dates or JST announcements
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

function extractCharges(normText) {
  const charges = [];
  const seen = new Set();
  const addCharge = (raw) => {
    const clean = raw
      .replace(/#[^\s#]+/g, "")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/^[\s:：=＝【\[「『・]+|[\s、。,\.】\]」』…]+$/g, "")
      .replace(/\s+(?:被告|被害|概要|内容|詳細|証拠|元配信).*$/, "")
      .trim()
      .slice(0, 42);
    if (!clean || clean.length < 2) return;
    if (!seen.has(clean)) {
      seen.add(clean);
      charges.push(clean);
    }
  };

  const labelRe = /(?:罪状|容疑|罪名|嫌疑|Crime|Charge|Offense)\s*(?:[:：=＝・】\]]+|(?=\s+))\s*([^\n\r]+)/gi;
  for (const m of normText.matchAll(labelRe)) {
    const val = m[1].trim();
    if (/^(?:大空|白上|さくら|兎田|水宮|綺々羅々|百灯|鈴鳴|宙科|熱千|響咲|一条|ロボ子|戌神|猫又|花園|風白|クレイジー|ラオーラ|ジジ|セシリア|古石)/.test(val)) {
      continue;
    }
    addCharge(val);
  }

  const quoteRe = /[「『]([^「『」』]{2,26}(?:罪|違反|未遂|教唆))[」』]/g;
  for (const m of normText.matchAll(quoteRe)) {
    addCharge(m[1]);
  }

  const inlineCrimeRe = /([一-龠ぁ-んァ-ヴー]{0,14}(?:詐欺罪|窃盗罪|殺人罪|脅迫罪|横領罪|放火罪|強要罪|濡れ衣罪|身代わり罪|自演罪|棒読み罪|匂い嗅ぎ罪|ぼったくり罪|告訴等罪|暗殺未遂))/g;
  for (const m of normText.matchAll(inlineCrimeRe)) {
    const candidate = m[1];
    if (charges.some((existing) => existing.includes(candidate))) continue;
    addCharge(candidate);
  }

  return charges;
}

function classifyCrimes(normText, charges) {
  const hay = `${charges.join(" ")} ${normText}`;
  const matched = [];
  for (const cat of CRIME_CATEGORIES) {
    if (cat.id === "other") continue;
    if (cat.patterns.some((p) => p.test(hay))) {
      matched.push(cat.id);
    }
  }
  return matched.length ? matched : ["other"];
}

function main() {
  const toRelPath = (p) => (typeof p === "string" && p.startsWith("/") ? `.${p}` : p);

  const rawAll = JSON.parse(fs.readFileSync(allTweetsPath, "utf8"));
  let manifest = { banner: null, avatars: {} };
  if (fs.existsSync(manifestPath)) {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    manifest.banner = toRelPath(manifest.banner);
    if (manifest.avatars && typeof manifest.avatars === "object") {
      for (const k of Object.keys(manifest.avatars)) {
        manifest.avatars[k] = toRelPath(manifest.avatars[k]);
      }
    }
  }

  let transCache = {};
  if (fs.existsSync(transCachePath)) {
    try {
      transCache = JSON.parse(fs.readFileSync(transCachePath, "utf8"));
    } catch {
      transCache = {};
    }
  }
  let reportClassifications = {};
  if (fs.existsSync(classificationsPath)) {
    try {
      reportClassifications = JSON.parse(fs.readFileSync(classificationsPath, "utf8"));
    } catch {
      reportClassifications = {};
    }
  }
  let suspectAttributions = {};
  if (fs.existsSync(suspectAttributionsPath)) {
    try {
      suspectAttributions = JSON.parse(fs.readFileSync(suspectAttributionsPath, "utf8"));
    } catch {
      suspectAttributions = {};
    }
  }
  let chargeAttributions = {};
  if (fs.existsSync(chargeAttributionsPath)) {
    try {
      chargeAttributions = JSON.parse(fs.readFileSync(chargeAttributionsPath, "utf8"));
    } catch {
      chargeAttributions = {};
    }
  }
  const chargeJaToEn = new Map();
  for (const entry of Object.values(chargeAttributions)) {
    if (Array.isArray(entry?.chargesJa) && Array.isArray(entry?.chargesEn)) {
      for (let i = 0; i < Math.min(entry.chargesJa.length, entry.chargesEn.length); i++) {
        if (entry.chargesJa[i] && entry.chargesEn[i] && !chargeJaToEn.has(entry.chargesJa[i])) {
          chargeJaToEn.set(entry.chargesJa[i], entry.chargesEn[i]);
        }
      }
    }
  }
  const VALID_CRIME_CATS = new Set(CRIME_CATEGORIES.map((c) => c.id));
  let youtubeChannels = {};
  if (fs.existsSync(youtubeChannelsPath)) {
    try {
      youtubeChannels = JSON.parse(fs.readFileSync(youtubeChannelsPath, "utf8"));
    } catch {
      youtubeChannels = {};
    }
  }
  const pickEn = (txt) => (txt && transCache[txt] ? transCache[txt] : txt || "");

  const rosterById = new Map(ROSTER_CATALOG.map((r) => [r.id, r]));
  const talentHandleMap = new Map(
    ROSTER_CATALOG.filter((r) => r.twitterHandle).map((r) => [r.twitterHandle.toLowerCase(), r.id])
  );

  const officialTweets = rawAll.tweets
    .filter((t) => t.category === "official_announcement")
    .map((t) => ({
      id: t.id,
      url: t.url,
      createdAtJst: t.created_at_jst,
      text: t.text,
      textEn: pickEn(t.text),
      lang: t.lang,
      metrics: t.metrics,
      media: t.media || [],
    }));

  const rawReports = rawAll.tweets.filter((t) => t.category === "report");

  const suspectAgg = new Map();
  for (const r of ROSTER_CATALOG) {
    suspectAgg.set(r.id, {
      ...r,
      avatar: manifest.avatars[r.id] || null,
      reportCount: 0,
      allMentionCount: 0,
      clipCount: 0,
      youtubeCount: 0,
      totalLikes: 0,
      totalViews: 0,
      topLikes: 0,
      charges: new Map(),
      crimeCounts: new Map(),
      accomplices: new Map(),
      sampleReportIds: [],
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
  let translatedReports = 0;
  let translatedContinuations = 0;
  let translatedQuotes = 0;
  let translatedChargesTotal = 0;
  let attrMatched = 0;
  let attrSuspectTotal = 0;
  let attrMentionedTotal = 0;
  let chargeAttrApplied = 0;

  for (const rec of rawReports) {
    const baseText = rec.full_report_text || rec.text || "";
    const quotedText = rec.quoted_status?.text || "";
    const hashText = (rec.hashtags || []).join(" ");
    const normBase = baseText.normalize("NFKC");
    const normCombined = `${baseText}\n${quotedText}\n${hashText}`.normalize("NFKC");
    const cleanText = stripNoise(`${baseText}\n${quotedText}\n${hashText}`);
    const suspectFieldText = extractSuspectFieldText(normBase);
    const authorHandle = (rec.author?.screen_name || "").toLowerCase();
    const authorTalentId = talentHandleMap.get(authorHandle) || null;

    // Collect URLs across root, continuations, quoted_status, and inline text
    const urlPool = new Set(rec.urls || []);
    for (const c of rec.continuation_tweets || []) {
      for (const u of c.urls || []) urlPool.add(u);
    }
    if (rec.quoted_status?.url) urlPool.add(rec.quoted_status.url);
    for (const m of normCombined.match(/https?:\/\/[^\s)\]<>"']+/g) || []) {
      urlPool.add(m.replace(/[、。.,]+$/, ""));
    }

    const youtubeLinks = [];
    const seenVid = new Set();
    for (const rawUrl of urlPool) {
      const yt = parseYouTubeUrl(rawUrl);
      if (!yt) continue;
      const key = `${yt.videoId}:${yt.startSeconds ?? "none"}`;
      if (!seenVid.has(key)) {
        seenVid.add(key);
        youtubeLinks.push(yt);
      }
    }

    // Collect media across root, continuations, quoted_status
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
    for (const m of rec.media || []) addMedia(m, "root");
    for (const c of rec.continuation_tweets || []) {
      for (const m of c.media || []) addMedia(m, "thread");
    }
    for (const m of rec.quoted_status?.media || []) addMedia(m, "quote");

    const videos = mediaPool.filter((m) => m.type === "video" || m.type === "gif");
    const photos = mediaPool.filter((m) => m.type === "photo" || m.type === "image");
    const substantiveYt = youtubeLinks.filter((y) => !y.isOfficialStreamRoom);
    const hasStreamRoomLink = youtubeLinks.some((y) => y.isOfficialStreamRoom);

    // Extract timestamps (URL + text)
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
        timestamps.push({
          ...ts,
          videoId: substantiveYt[0]?.videoId || null,
        });
      }
    }
    timestamps.sort((a, b) => a.seconds - b.seconds);

    // Disambiguate suspects (prefer LLM attribution output when present)
    const attrEntry = suspectAttributions[rec.id];
    let suspects;
    let mentioned = [];

    if (attrEntry && Array.isArray(attrEntry.suspects)) {
      suspects = [...new Set(attrEntry.suspects.filter((id) => rosterById.has(id)))];
      const suspectSet = new Set(suspects);
      mentioned = Array.isArray(attrEntry.mentioned)
        ? [...new Set(attrEntry.mentioned.filter((id) => rosterById.has(id) && !suspectSet.has(id)))]
        : [];
      attrMatched++;
      attrSuspectTotal += suspects.length;
      attrMentionedTotal += mentioned.length;
    } else {
      const nonOfficerSuspects = [];
      const officerMentions = { oozora_subaru: false, hakos_baelz: false };

      for (const entry of ROSTER_CATALOG) {
        const matchedText = entry.aliases.some((a) => hasAlias(cleanText, a));
        const matchedAuthor = authorTalentId === entry.id;
        if (!matchedText && !matchedAuthor) continue;

        if (entry.id === "oozora_subaru" || entry.id === "hakos_baelz") {
          officerMentions[entry.id] = true;
        } else {
          nonOfficerSuspects.push(entry.id);
        }
      }

      suspects = [...nonOfficerSuspects];
      for (const officerId of ["oozora_subaru", "hakos_baelz"]) {
        if (!officerMentions[officerId]) continue;
        const entry = rosterById.get(officerId);
        const inSuspectField = entry.aliases.some((a) => hasAlias(suspectFieldText, a));
        const hasAccusationCue = OFFICER_ACCUSATION_CUES[officerId].some((re) => re.test(normBase));
        if (inSuspectField || (hasAccusationCue && !/お疲れ様|ありがとうございます/.test(suspectFieldText))) {
          suspects.push(officerId);
        } else if (suspects.length === 0 && hasAccusationCue) {
          suspects.push(officerId);
        }
      }
    }

    const extractedCharges = extractCharges(normBase);
    let charges = extractedCharges.length > 0 ? extractedCharges : (CURATED_CHARGES[rec.id] || []);
    let chargesEn = charges.map((c) => translateChargeEn(c, transCache) || chargeJaToEn.get(c) || null).filter(Boolean);
    let crimeCategories = classifyCrimes(normCombined, charges);

    // Authoritative audited charges (full 458-report sweep) override regex extraction
    const chAttr = chargeAttributions[rec.id];
    if (
      chAttr &&
      Array.isArray(chAttr.chargesEn) &&
      Array.isArray(chAttr.chargesJa) &&
      chAttr.chargesEn.length > 0 &&
      chAttr.chargesEn.length === chAttr.chargesJa.length
    ) {
      chargesEn = chAttr.chargesEn.map((c) => String(c).trim());
      charges = chAttr.chargesJa.map((c) => String(c).trim());
      const valid = [...new Set((chAttr.crimeCategories || []).filter((c) => VALID_CRIME_CATS.has(c)))];
      if (valid.length > 0) crimeCategories = valid;
      chargeAttrApplied++;
    }
    if (chAttr) {
      for (const extracted of extractedCharges) {
        if (charges.some((existing) => existing === extracted)) continue;
        charges.push(extracted);
        chargesEn.push(translateChargeEn(extracted, transCache) || chargeJaToEn.get(extracted) || null);
      }
    }
    const chargePairs = charges.map((ja, i) => ({
      ja,
      en: chargesEn[i] || translateChargeEn(ja, transCache) || ja,
    }));
    const chargesBySuspect = {};
    const crimeCategoriesBySuspect = {};
    for (const sid of suspects) {
      const attributedPairs = chAttr?.chargesBySuspect?.[sid];
      if (Array.isArray(attributedPairs)) {
        chargesBySuspect[sid] = attributedPairs
          .filter((pair) => pair && (pair.en || pair.ja))
          .map((pair) => ({ ja: String(pair.ja || pair.en), en: String(pair.en || pair.ja) }));
      }
      const attributedCategories = chAttr?.crimeCategoriesBySuspect?.[sid];
      if (Array.isArray(attributedCategories)) {
        crimeCategoriesBySuspect[sid] = [...new Set(attributedCategories.filter((cid) => VALID_CRIME_CATS.has(cid)))];
      }
    }

    translatedChargesTotal += chargesEn.length;
    const uniqueChargesEn = [...new Set(chargesEn)];

    // Classify recordKind (prefer Gemini decision model output when present)
    const VALID_KINDS = new Set(["case_report", "talent_plea", "stream_room", "unrelated"]);
    const clsEntry = reportClassifications[rec.id];
    let recordKind = "case_report";
    let classificationReason = null;

    if (clsEntry && VALID_KINDS.has(clsEntry.kind)) {
      recordKind = clsEntry.kind;
      classificationReason = clsEntry.reason || null;
    } else {
      const isTcgRestock = /再入荷|ホロライブカードゲーム|デッキレシピ|ショップ大会/.test(normBase) && !/大空警察/.test(normBase);
      const isPureWaitingRoom =
        hasStreamRoomLink &&
        substantiveYt.length === 0 &&
        videos.length === 0 &&
        photos.length === 0 &&
        suspects.length === 0 &&
        charges.length === 0;
      const isPureHype =
        suspects.length === 0 &&
        charges.length === 0 &&
        substantiveYt.length === 0 &&
        videos.length === 0 &&
        photos.length === 0 &&
        baseText.length < 95 &&
        /(?:楽しみ|リアタイ|待機|配信日|きちゃ|大空警察だ|通報しよう)/.test(normBase);

      if (authorTalentId) {
        recordKind = "talent_plea";
      } else if (isTcgRestock) {
        recordKind = "unrelated";
      } else if (isPureWaitingRoom || isPureHype) {
        recordKind = "stream_room";
      }
    }

    const isActualReport = recordKind === "case_report" || recordKind === "talent_plea";

    if (recordKind === "case_report") caseReportCount++;
    else if (recordKind === "talent_plea") talentPleaCount++;
    else if (recordKind === "stream_room") streamRoomCount++;
    else unrelatedCount++;

    const likes = rec.metrics?.likes || 0;
    const views = rec.metrics?.views || 0;
    const lang = rec.lang || "unknown";
    const jstStr = rec.created_at_jst || "";
    const dayKey = jstStr.slice(0, 10);

    if (isActualReport) {
      totalLikes += likes;
      totalViews += views;
      langCounts.set(lang, (langCounts.get(lang) || 0) + 1);

      // Timeline aggregation (JST) — verified reports only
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
      (primaryYt && primaryYt.startSeconds) ||
      (timestamps[0] && timestamps[0].seconds) ||
      0;

    const hasPlayableVideo = Boolean(primaryYt || videos.length > 0);
    const hasEvidence = Boolean(hasPlayableVideo || photos.length > 0);

    const textEn = pickEn(rec.text || "");
    if (rec.text && transCache[rec.text]) translatedReports++;
    const continuationsEn = (rec.continuation_tweets || []).map((c) => {
      const cText = c.text || "";
      if (cText && transCache[cText]) translatedContinuations++;
      return {
        id: c.id,
        createdAtJst: c.created_at_jst,
        text: cText,
        textEn: pickEn(cText),
        media: c.media || [],
        urls: c.urls || [],
      };
    });
    const fullTextEn = [textEn, ...continuationsEn.map((c) => c.textEn).filter(Boolean)].join("\n\n---\n\n");
    const quotedTextEn = rec.quoted_status ? pickEn(rec.quoted_status.text || "") : null;
    if (rec.quoted_status?.text && transCache[rec.quoted_status.text]) translatedQuotes++;

    const summaryEn =
      CURATED_SUMMARIES_EN[rec.id] ||
      cleanExcerpt(textEn, 118) ||
      (uniqueChargesEn[0] || null);

    const previewTextEn = cleanExcerpt(CURATED_SUMMARIES_EN[rec.id] || textEn, 140);

    const enriched = {
      id: rec.id,
      url: rec.url,
      createdAtJst: rec.created_at_jst,
      createdTs: rec.created_timestamp || 0,
      dateKey: dayKey,
      author: {
        screenName: rec.author?.screen_name || "unknown",
        name: rec.author?.name || rec.author?.screen_name || "unknown",
        avatarUrl: rec.author?.avatar_url || null,
        followers: rec.author?.followers || null,
        verified: Boolean(rec.author?.verified),
        isTalent: Boolean(authorTalentId),
        talentId: authorTalentId,
      },
      text: rec.text || "",
      textEn,
      ...(continuationsEn.length > 0 ? { fullText: baseText, fullTextEn } : {}),
      summaryEn,
      continuations: continuationsEn,
      quotedStatus: rec.quoted_status
        ? {
            id: rec.quoted_status.id,
            url: rec.quoted_status.url,
            createdAtJst: rec.quoted_status.created_at_jst,
            authorScreenName: rec.quoted_status.author_screen_name,
            authorName: rec.quoted_status.author_name,
            text: rec.quoted_status.text || "",
            textEn: quotedTextEn,
            media: rec.quoted_status.media || [],
          }
        : null,
      lang,
      hashtags: rec.hashtags || [],
      metrics: rec.metrics || { likes: 0, reposts: 0, replies: 0, quotes: 0, views: 0 },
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

    // Update aggregate stats for verified reports + talent pleas only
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
        const suspectChargePairs = chargesBySuspect[sid] || (suspects.length === 1 ? chargePairs : []);
        for (const pair of suspectChargePairs) {
          const cur = agg.charges.get(pair.en) || { label: pair.ja, count: 0 };
          cur.count++;
          agg.charges.set(pair.en, cur);
        }
        const suspectCrimeCategories = crimeCategoriesBySuspect[sid] || (suspects.length === 1 ? crimeCategories : []);
        for (const cid of suspectCrimeCategories) {
          agg.crimeCounts.set(cid, (agg.crimeCounts.get(cid) || 0) + 1);
        }
        for (const other of suspects) {
          if (other !== sid) {
            agg.accomplices.set(other, (agg.accomplices.get(other) || 0) + 1);
          }
        }
        agg.sampleReportIds.push(rec.id);
      }
    }

    // Build curated evidence items strictly from verified actual reports
    if (isActualReport) {
      if (primaryYt) {
        const eKey = `yt:${primaryYt.videoId}:${enriched.id}`;
        if (!seenEvidenceKey.has(eKey)) {
          seenEvidenceKey.add(eKey);
          evidenceItems.push({
            id: `ev-yt-${enriched.id}`,
            reportId: enriched.id,
            mediaKind: timestamps.length > 0 ? "yt_timestamped" : primaryYt.kind === "shorts" ? "yt_shorts" : "youtube",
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
            createdAtJst: enriched.createdAtJst,
            authorName: enriched.author.name,
            authorScreenName: enriched.author.screenName,
            previewText: baseText.replace(/\s+/g, " ").slice(0, 140),
            previewTextEn,
          });
        }
      } else if (videos.length > 0) {
        const v = videos[0];
        evidenceItems.push({
          id: `ev-xvid-${enriched.id}`,
          reportId: enriched.id,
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
          createdAtJst: enriched.createdAtJst,
          authorName: enriched.author.name,
          authorScreenName: enriched.author.screenName,
          previewText: baseText.replace(/\s+/g, " ").slice(0, 140),
            previewTextEn,
        });
      } else if (photos.length > 0 && recordKind === "case_report") {
        const p = photos[0];
        evidenceItems.push({
          id: `ev-photo-${enriched.id}`,
          reportId: enriched.id,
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
          createdAtJst: enriched.createdAtJst,
          authorName: enriched.author.name,
          authorScreenName: enriched.author.screenName,
          previewText: baseText.replace(/\s+/g, " ").slice(0, 140),
            previewTextEn,
        });
      }
    }
  }

  // Sort suspects by reportCount desc, then totalLikes desc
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
      topCharges: [...s.charges.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 16)
        .map(([en, v]) => ({ label: v.label, labelEn: en, count: v.count })),
      crimeBreakdown: [...s.crimeCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([id, count]) => ({ id, count })),
      accomplices: [...s.accomplices.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([id, count]) => {
          const other = rosterById.get(id);
          return {
            id,
            count,
            nameJa: other?.nameJa || id,
            nameEn: other?.nameEn || id,
            avatar: manifest.avatars[id] || null,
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
      annotation:
        d.date === "2026-11-20"
          ? "OPEN"
          : d.date === "2026-11-24"
          ? "EN"
          : d.date === "2026-12-07"
          ? "DEADLINE"
          : d.date === "2026-12-24"
          ? "LIVE"
          : null,
    }));

  // Sort evidence: prioritize high likes & playable video
  evidenceItems.sort((a, b) => b.likes - a.likes || b.createdTs - a.createdTs);

  const output = {
    meta: {
      event: "Oozora Police 2026 (大空警察2026)",
      officialStreamUrl: "https://www.youtube.com/live/Cw94Sr0El3M",
      officialStreamDateJst: "2026-12-28T21:00:00+09:00",
      officialTweetUrl: rawAll.metadata?.official_tweet_url || "https://x.com/oozorasubaru/status/2123748746974708113",
      officialBanner: manifest.banner,
      collectedAtJst: rawAll.metadata?.collected_at_jst,
      dateRangeJst: rawAll.metadata?.report_date_range_jst,
    },
    officialTweets,
    kpis: {
      totalReports: enrichedReports.length,
      all2026Tweets: rawAll.metadata?.totals?.all_2026_tweets || rawAll.tweets.length,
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
      threadReports: enrichedReports.filter((r) => (r.recordKind === "case_report" || r.recordKind === "talent_plea") && r.continuations.length > 0).length,
    },
    crimeCategories: CRIME_CATEGORIES.map((c) => ({
      ...c,
      count: crimeCounts.get(c.id) || 0,
      patterns: undefined,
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

  fs.writeFileSync(outPath, JSON.stringify(output), "utf8");
  console.log("[build:data] Wrote:", outPath);
  console.log("[build:data] Translation coverage:", {
    cacheEntries: Object.keys(transCache).length,
    translatedReports,
    translatedContinuations,
    translatedQuotes,
    translatedChargesTotal,
  });
  console.log("[build:data] Suspect attribution coverage:", {
    cacheEntries: Object.keys(suspectAttributions).length,
    matched: attrMatched,
    totalSuspectAssignments: attrSuspectTotal,
    totalMentionedExcluded: attrMentionedTotal,
    accusedSuspects: output.kpis.accusedSuspects,
  });
  console.log("[build:data] Charge attribution coverage:", {
    cacheEntries: Object.keys(chargeAttributions).length,
    applied: chargeAttrApplied,
  });
  console.log(
    "[build:data] Top 15 Suspects:",
    output.suspects.slice(0, 15).map((s) => `${s.nameEn}: ${s.reportCount} cases (${s.playableCount} vid, ${s.totalLikes}♥)`)
  );
  console.log(
    "[build:data] Crime Categories:",
    output.crimeCategories.map((c) => `${c.id}=${c.count}`)
  );
  console.log(
    "[build:data] Timestamped YT count:",
    output.evidenceItems.filter((e) => e.mediaKind === "yt_timestamped").length,
    "Sample:",
    output.evidenceItems
      .filter((e) => e.mediaKind === "yt_timestamped")
      .slice(0, 5)
      .map((e) => `${e.videoId} @ ${e.timestamps.map((t) => t.label).join(",")}`)
  );
}

main();
