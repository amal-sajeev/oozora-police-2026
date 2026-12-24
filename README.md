# Oozora Police 2026 (大空警察2026) — Tactical Console

A 2000s physical-motion 3D web visualization and evidence console for the **Oozora Police 2026 (`#大空警察2026` / `#OozoraPolice2026`)** citizen tip-off dataset — **812 reports**, **261 playable video/clip exhibits**, **34 timestamped YouTube moments**, and **66 accused Hololive talents & staff**.

**Live Demo (GitHub Pages):** https://amal-sajeev.github.io/oozora-police-2026/

## Features

Every panel is treated as a physical 3D plate (`perspective: 1500px`) with live projected shadows on an animated blueprint canvas (9 morphing diagonal stripes, rotating 60-tick reticle rings, kinetic typography watermarks, and scan pulses).

1. **01 HQ OVERVIEW (`捜査本部`)** — Official 2026 recruitment banner, Chief Subaru & Officer Bae command deck, Kaela Kovalskia's 4,904-like urgent callout, KPI metrics, Top 8 Most Wanted suspects, hot exhibits, and daily tip-off surge timeline (`2026/11/20 – 12/24`).
2. **02 EVIDENCE THEATER (`証拠映像室`)** — Filterable cartridge deck (`ALL VIDEO`, `TIMESTAMPED`, `YOUTUBE`, `X CLIPS`, `PHOTOS`), embedded `youtube-nocookie.com` player with clickable timestamp jump chips (extracted from both URL `?t=` params and report text), native `<video>` player for X MP4 clips, photo exhibit viewer, and accompanying accusation dossier.
3. **03 SUSPECT BOARD (`容疑者一覧`)** — 6-column mugshot wall with division filters (`HOLOLIVE JP`, `DEV_IS`, `ASOBI / holoAN`, `HOLOLIVE EN`, `HOLOLIVE ID`, `SPECIAL`). Selecting any talent pushes the mugshot wall back into negative Z-depth (`z: -165px`) behind the foreground Rap-Sheet Dossier (`z: +58px`) and Case & Clip Stack (`z: +76px`), with clickable co-accused accomplice links.
4. **04 CRIME STATS (`統計分析`)** — Clickable 8-category charge breakdown (`罪状分類`), division indictment matrix, hourly JST submission heatmap, daily surge bars, Hall of Infamy, and language breakdown.
5. **05 CASE ARCHIVE (`全通報調書`)** — Searchable, multi-facet ledger (`680` substantive cases vs `812` total) paired with an interrogation dossier showing unrolled self-threads (`continuation_tweets`), quoted posts, photos, and direct links to Evidence Theater or X.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `1` – `5` | Switch views |
| `/` | Focus search bar |
| `Esc` | Close suspect dossier / blur search |

## Hosting & Local Rebuild

No Node/NPM runtime is required to host the built site — **`docs/`** is 100% static HTML, CSS, JS, JSON, WOFF2 fonts, and portrait assets using relative `./` paths (compatible with GitHub Pages project subpaths).

To refresh the dataset or rebuild locally:

```bash
npm install
npm run build:data
npm run build
```

To re-collect tweets from public endpoints:

```bash
python collect_oozora_police_2026.py
```

*Note: External X MP4 streams hosted on `video.twimg.com` may occasionally return HTTP 403 depending on browser/network referrer rules; every item includes a direct `X POST` link as fallback.*
