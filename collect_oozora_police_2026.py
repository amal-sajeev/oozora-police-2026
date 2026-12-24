#!/usr/bin/env python3
"""Collect 2026 Oozora Police (大空警察2026) Twitter/X reports as JSON.

Combines two unauthenticated public endpoints (no login wall / no anti-bot bypass):
1. FxTwitter API v2 /2/conversation/{id} on Subaru's official recruitment tweet
   (both ranking_mode=likes and ranking_mode=recency) for direct replies.
2. Yahoo! Japan Realtime Search + /realtime/api/v1/pagination for public hashtag
   and keyword posts, enriched with FxTwitter API v2 /2/status/{id}.

Also unrolls same-author continuation self-threads for classified reports that
have replies.
"""

from __future__ import annotations

import concurrent.futures
import datetime as dt
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

OUT_DIR = Path(__file__).resolve().parent
OFFICIAL_TWEET_ID = "2123748746974708113"
OFFICIAL_HANDLE = "oozorasubaru"

# FxTwitter blocks browser User-Agents (Mozilla/5.0); always use a custom bot UA.
FX_HEADERS = {
    "User-Agent": "OozoraPoliceCollector/1.0",
    "Accept": "application/json",
}
YAHOO_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
}

JST = dt.timezone(dt.timedelta(hours=9))
UTC = dt.timezone.utc

# 2026-01-01T00:00:00+09:00 .. 2026-12-31T23:59:59+09:00
START_2026_JST = int(dt.datetime(2026, 1, 1, 0, 0, 0, tzinfo=JST).timestamp())
END_2026_JST = int(dt.datetime(2026, 12, 31, 23, 59, 59, tzinfo=JST).timestamp())

YAHOO_QUERIES = [
    "#大空警察2026",
    "大空警察2026",
    "#OozoraPolice2026",
    "OozoraPolice2026",
    "#大空警察",
    "大空警察 通報",
    "大空警察 タレコミ",
    "容疑者 大空警察",
    "@oozorasubaru #大空警察2026",
    "@oozorasubaru 容疑",
    "@oozorasubaru 罪状",
    "@oozorasubaru 通報",
]

NEXT_DATA_RE = re.compile(
    r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>',
    re.DOTALL,
)
TCG_MARKER_RE = re.compile(
    r"(ホロカ|ショップ大会|バトロコ|交流会|デッキレシピ|[先後]\s*[◯○×✕])"
)
HIGHLIGHT_RE = re.compile(r"\t(?:START|END)\t")

REPORT_MARKERS_STRONG = (
    "容疑",
    "罪状",
    "通報",
    "逮捕",
    "タレコミ",
    "事情聴取",
    "告発",
    "被告",
    "被害",
    "有罪",
    "無罪",
    "suspect",
    "crime",
    "report",
    "arrest",
    "guilty",
)

TCG_PROTECT_MARKERS = (
    "#大空警察2026",
    "#oozorapolice2026",
    "容疑",
    "罪状",
    "逮捕",
    "タレコミ",
)

META_CHATTER_PATTERNS = (
    "枠が立って",
    "待機所",
    "超楽しみ",
    "楽しみすぎ",
    "シュバッと断罪",
    "一日遅れで締め切られ",
    "締め切られてました",
    "締め切り間に合わな",
    "もう間に合わないかも",
)

PURE_REPLY_META_PATTERNS = (
    "一日遅れで締め切られ",
    "締め切られてました",
    "楽しみすぎ",
    "超楽しみ",
    "枠が立って",
    "待機所",
)

# ---------------------------------------------------------------------------
# HTTP Helpers
# ---------------------------------------------------------------------------


def http_get_text(
    url: str,
    headers: dict[str, str],
    timeout: int = 20,
    retries: int = 3,
    backoff: float = 1.5,
) -> tuple[int, str | None]:
    """Perform HTTP GET with retry/backoff for 429 and 5xx."""
    last_status = 0
    for attempt in range(retries):
        req = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                status = getattr(resp, "status", 200)
                body = resp.read().decode("utf-8", errors="replace")
                return status, body
        except urllib.error.HTTPError as exc:
            last_status = exc.code
            if exc.code == 404:
                return 404, None
            if exc.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                sleep_s = backoff * (2**attempt)
                retry_after = exc.headers.get("Retry-After") if exc.headers else None
                if retry_after and retry_after.isdigit():
                    sleep_s = max(sleep_s, float(retry_after))
                time.sleep(sleep_s)
                continue
            try:
                body = exc.read().decode("utf-8", errors="replace")
            except Exception:
                body = None
            return exc.code, body
        except Exception as exc:
            if attempt < retries - 1:
                time.sleep(backoff * (2**attempt))
                continue
            print(f"  [WARN] GET failed ({url}): {exc}", file=sys.stderr)
            return last_status, None
    return last_status, None


def http_get_json(
    url: str,
    headers: dict[str, str],
    timeout: int = 20,
    retries: int = 3,
    backoff: float = 1.5,
) -> tuple[int, dict[str, Any] | None]:
    status, text = http_get_text(url, headers, timeout=timeout, retries=retries, backoff=backoff)
    if text is None:
        return status, None
    try:
        return status, json.loads(text)
    except json.JSONDecodeError as exc:
        print(f"  [WARN] JSON decode failed ({url}): {exc}", file=sys.stderr)
        return status, None


# ---------------------------------------------------------------------------
# Timestamp Helpers
# ---------------------------------------------------------------------------


def parse_created_timestamp(value: Any) -> int | None:
    if isinstance(value, (int, float)):
        return int(value)
    if isinstance(value, str):
        if value.isdigit():
            return int(value)
        try:
            # Twitter format: "Fri Nov 20 12:02:13 +0000 2026"
            return int(dt.datetime.strptime(value, "%a %b %d %H:%M:%S %z %Y").timestamp())
        except ValueError:
            pass
        try:
            iso = value.replace("Z", "+00:00")
            return int(dt.datetime.fromisoformat(iso).timestamp())
        except ValueError:
            pass
    return None


def ts_to_iso(ts: int | None, tz: dt.timezone) -> str | None:
    if ts is None:
        return None
    return dt.datetime.fromtimestamp(ts, tz=tz).isoformat()


def is_2026_timestamp(ts: int | None) -> bool:
    if ts is None:
        return False
    dt_jst = dt.datetime.fromtimestamp(ts, tz=JST)
    dt_utc = dt.datetime.fromtimestamp(ts, tz=UTC)
    return dt_jst.year == 2026 or dt_utc.year == 2026


# ---------------------------------------------------------------------------
# Source 1: Yahoo! Japan Realtime Search
# ---------------------------------------------------------------------------


def extract_yahoo_page_data(html: str) -> dict[str, Any] | None:
    m = NEXT_DATA_RE.search(html)
    if not m:
        return None
    try:
        data = json.loads(m.group(1))
        return data.get("props", {}).get("pageProps", {}).get("pageData")
    except json.JSONDecodeError:
        return None


def record_yahoo_entry(
    entry: dict[str, Any],
    source_tag: str,
    yahoo_entries: dict[str, dict[str, Any]],
    discovery_sources: dict[str, set[str]],
) -> None:
    tid = str(entry.get("id") or "").strip()
    if not tid or not tid.isdigit():
        return
    if tid not in yahoo_entries:
        yahoo_entries[tid] = entry
    discovery_sources.setdefault(tid, set()).add(source_tag)


def collect_yahoo_realtime(
    queries: list[str],
    max_pages_per_query: int = 60,
    delay: float = 0.25,
) -> tuple[dict[str, dict[str, Any]], dict[str, set[str]], dict[str, Any]]:
    """Collect tweet IDs and fallback metadata from Yahoo! Japan Realtime Search."""
    yahoo_entries: dict[str, dict[str, Any]] = {}
    discovery_sources: dict[str, set[str]] = {}
    query_stats: dict[str, Any] = {}

    for q in queries:
        print(f"[Yahoo] Query: {q}")
        q_tag = f"yahoo:{q}"
        q_ids_before = set(yahoo_entries.keys())
        q_found: set[str] = set()
        pages_fetched = 0

        # Initial search page (chronological default)
        init_url = (
            "https://search.yahoo.co.jp/realtime/search?p="
            + urllib.parse.quote(q)
            + "&ei=UTF-8"
        )
        status, html = http_get_text(init_url, YAHOO_HEADERS)
        if status != 200 or not html:
            print(f"  [WARN] Initial page failed: HTTP {status}")
            query_stats[q] = {"status": status, "found": 0, "pages": 0}
            continue

        page_data = extract_yahoo_page_data(html)
        if not page_data:
            print("  [WARN] __NEXT_DATA__ not found in Yahoo HTML")
            query_stats[q] = {"status": status, "found": 0, "pages": 0, "error": "no_next_data"}
            continue

        # Always extract bestTweet (held separately from timeline.entry)
        best = page_data.get("bestTweet")
        if isinstance(best, dict) and best.get("id"):
            record_yahoo_entry(best, q_tag, yahoo_entries, discovery_sources)
            q_found.add(str(best["id"]))

        timeline = page_data.get("timeline") or {}
        head = timeline.get("head") or {}
        entries = timeline.get("entry") or []
        for entry in entries:
            if isinstance(entry, dict) and entry.get("id"):
                record_yahoo_entry(entry, q_tag, yahoo_entries, discovery_sources)
                q_found.add(str(entry["id"]))

        total_avail = head.get("totalResultsAvailable", 0)
        tl_settings = page_data.get("timelineSettings") or {}
        current_oldest_id = tl_settings.get("oldestTweetId") or (
            str(entries[-1]["id"]) if entries else None
        )
        pages_fetched = 1

        # Paginate backwards using ONLY p, rkf=3, oldestTweetId (no start/b=40!)
        while current_oldest_id and pages_fetched < max_pages_per_query:
            time.sleep(delay)
            pag_url = (
                "https://search.yahoo.co.jp/realtime/api/v1/pagination?"
                + urllib.parse.urlencode(
                    {
                        "p": q,
                        "rkf": "3",
                        "oldestTweetId": str(current_oldest_id),
                    }
                )
            )
            p_status, p_data = http_get_json(pag_url, {**YAHOO_HEADERS, "Accept": "application/json"})
            if p_status != 200 or not isinstance(p_data, dict):
                print(f"  [WARN] Pagination stopped at HTTP {p_status}")
                break

            p_entries = (p_data.get("timeline") or {}).get("entry") or []
            if not p_entries:
                break

            pages_fetched += 1
            page_timestamps: list[int] = []
            for entry in p_entries:
                if isinstance(entry, dict) and entry.get("id"):
                    record_yahoo_entry(entry, q_tag, yahoo_entries, discovery_sources)
                    q_found.add(str(entry["id"]))
                    ts = parse_created_timestamp(entry.get("createdAt"))
                    if ts is not None:
                        page_timestamps.append(ts)

            new_oldest = str(p_entries[-1].get("id") or "")
            if not new_oldest or new_oldest == str(current_oldest_id):
                break
            current_oldest_id = new_oldest

            # Stop if entire page is strictly older than 2026-01-01 JST
            if page_timestamps and max(page_timestamps) < START_2026_JST:
                print(f"  Reached pre-2026 posts on page {pages_fetched}; stopping pagination.")
                break

        # For primary hashtag, also fetch md=l (likes) and md=r (retweets) initial pages
        extra_sort_found = 0
        if q == "#大空警察2026":
            for md in ("l", "r"):
                time.sleep(delay)
                md_url = init_url + f"&md={md}"
                m_status, m_html = http_get_text(md_url, YAHOO_HEADERS)
                if m_status == 200 and m_html:
                    m_pd = extract_yahoo_page_data(m_html)
                    if m_pd:
                        md_tag = f"yahoo:{q}:md={md}"
                        m_best = m_pd.get("bestTweet")
                        if isinstance(m_best, dict) and m_best.get("id"):
                            bid = str(m_best["id"])
                            if bid not in q_found:
                                extra_sort_found += 1
                            record_yahoo_entry(m_best, md_tag, yahoo_entries, discovery_sources)
                            q_found.add(bid)
                        for entry in (m_pd.get("timeline") or {}).get("entry") or []:
                            if isinstance(entry, dict) and entry.get("id"):
                                eid = str(entry["id"])
                                if eid not in q_found:
                                    extra_sort_found += 1
                                record_yahoo_entry(entry, md_tag, yahoo_entries, discovery_sources)
                                q_found.add(eid)

        new_unique = len(set(yahoo_entries.keys()) - q_ids_before)
        print(
            f"  totalResultsAvailable={total_avail}, pages={pages_fetched}, "
            f"query_found={len(q_found)}, new_unique={new_unique}, extra_md={extra_sort_found}"
        )
        query_stats[q] = {
            "total_results_available": total_avail,
            "pages_fetched": pages_fetched,
            "query_found": len(q_found),
            "new_unique": new_unique,
            "extra_md_found": extra_sort_found,
        }

    return yahoo_entries, discovery_sources, query_stats


# ---------------------------------------------------------------------------
# Source 2: FxTwitter v2 Conversation Endpoint
# ---------------------------------------------------------------------------


def collect_fxtwitter_conversation(
    root_id: str,
    fx_statuses: dict[str, dict[str, Any]],
    discovery_sources: dict[str, set[str]],
    max_pages_per_mode: int = 60,
    delay: float = 0.2,
) -> dict[str, Any]:
    """Paginate FxTwitter /2/conversation/{root_id} across likes and recency."""
    print(f"[FxTwitter] Collecting conversation replies for root {root_id}...")
    stats: dict[str, Any] = {}
    root_total_new = 0

    for ranking_mode in ("likes", "recency"):
        cursor: str | None = None
        seen_cursors: set[str] = set()
        seen_in_mode: set[str] = set()
        empty_new_streak = 0
        pages = 0
        new_in_mode = 0
        tag = f"fxtwitter:conversation:{root_id}:{ranking_mode}"

        while pages < max_pages_per_mode:
            params: dict[str, str] = {"ranking_mode": ranking_mode}
            if cursor:
                params["cursor"] = cursor
            url = (
                f"https://api.fxtwitter.com/2/conversation/{root_id}?"
                + urllib.parse.urlencode(params)
            )
            status, data = http_get_json(url, FX_HEADERS)
            if status != 200 or not isinstance(data, dict):
                print(f"  [WARN] {ranking_mode} page {pages + 1} HTTP {status}; stopping.")
                break

            pages += 1
            root_status = data.get("status")
            if isinstance(root_status, dict) and root_status.get("id"):
                rid = str(root_status["id"])
                if rid not in fx_statuses:
                    fx_statuses[rid] = root_status
                discovery_sources.setdefault(rid, set()).add(f"fxtwitter:root:{root_id}")

            replies = data.get("replies") or []
            if not replies:
                break

            new_on_page = 0
            for item in replies:
                if not isinstance(item, dict) or not item.get("id"):
                    continue
                tid = str(item["id"])
                if tid not in fx_statuses:
                    fx_statuses[tid] = item
                    root_total_new += 1
                discovery_sources.setdefault(tid, set()).add(tag)
                if tid not in seen_in_mode:
                    seen_in_mode.add(tid)
                    new_on_page += 1
                    new_in_mode += 1

            if new_on_page == 0:
                empty_new_streak += 1
            else:
                empty_new_streak = 0

            if empty_new_streak >= 2:
                print(f"  [{ranking_mode}] 2 consecutive pages with 0 new replies; stopping.")
                break

            next_cursor = (data.get("cursor") or {}).get("bottom")
            if not next_cursor or next_cursor in seen_cursors:
                break
            seen_cursors.add(next_cursor)
            cursor = next_cursor
            time.sleep(delay)

        print(f"  [{ranking_mode}] pages={pages}, replies_seen={len(seen_in_mode)}")
        stats[ranking_mode] = {
            "pages": pages,
            "replies_seen": len(seen_in_mode),
        }

    stats["total_new_statuses_added"] = root_total_new
    return stats


# ---------------------------------------------------------------------------
# Source 3: FxTwitter Full Status Enrichment
# ---------------------------------------------------------------------------


def fetch_single_status(tid: str) -> tuple[str, int, dict[str, Any] | None]:
    url = f"https://api.fxtwitter.com/2/status/{tid}"
    code, data = http_get_json(url, FX_HEADERS, timeout=20, retries=3, backoff=1.2)
    if code == 200 and isinstance(data, dict) and isinstance(data.get("status"), dict):
        return tid, 200, data["status"]
    return tid, code, None


def enrich_with_fxtwitter(
    yahoo_entries: dict[str, dict[str, Any]],
    fx_statuses: dict[str, dict[str, Any]],
    max_workers: int = 8,
) -> dict[str, int]:
    """Fetch complete FxTwitter v2 status objects for discovered 2026 tweet IDs."""
    to_fetch: list[str] = []
    skipped_pre_2026 = 0

    for tid, y_entry in yahoo_entries.items():
        if tid in fx_statuses:
            continue
        ts = parse_created_timestamp(y_entry.get("createdAt"))
        if ts is not None and ts < START_2026_JST:
            skipped_pre_2026 += 1
            continue
        to_fetch.append(tid)

    print(
        f"[FxTwitter] Enriching {len(to_fetch)} tweet IDs "
        f"(already have {len(fx_statuses)}, skipped {skipped_pre_2026} pre-2026 Yahoo entries)..."
    )

    ok_count = 0
    not_found_count = 0
    error_count = 0

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = {pool.submit(fetch_single_status, tid): tid for tid in to_fetch}
        done_num = 0
        for fut in concurrent.futures.as_completed(futures):
            tid, code, st = fut.result()
            done_num += 1
            if code == 200 and st is not None:
                fx_statuses[tid] = st
                ok_count += 1
            elif code == 404:
                not_found_count += 1
            else:
                error_count += 1
            if done_num % 100 == 0 or done_num == len(to_fetch):
                print(
                    f"  Progress: {done_num}/{len(to_fetch)} "
                    f"(200={ok_count}, 404={not_found_count}, err={error_count})"
                )

    return {
        "requested": len(to_fetch),
        "skipped_pre_2026": skipped_pre_2026,
        "ok_200": ok_count,
        "not_found_404": not_found_count,
        "errors": error_count,
    }


# ---------------------------------------------------------------------------
# Normalization Helpers
# ---------------------------------------------------------------------------


def clean_yahoo_text(text: str | None) -> str:
    if not text:
        return ""
    return HIGHLIGHT_RE.sub("", text).strip()


def extract_hashtags_from_text(text: str) -> list[str]:
    found = re.findall(r"[#＃]([^\s#＃、。,.!?！？「」『』()（）\[\]【】/:：]+)", text)
    seen: set[str] = set()
    out: list[str] = []
    for tag in found:
        if tag and tag not in seen:
            seen.add(tag)
            out.append(tag)
    return out


def normalize_fx_media(media_obj: Any) -> list[dict[str, Any]]:
    if not isinstance(media_obj, dict):
        return []
    items = media_obj.get("all")
    if not isinstance(items, list):
        items = []
        for key in ("photos", "videos", "mosaic"):
            val = media_obj.get(key)
            if isinstance(val, list):
                items.extend(val)
    normalized: list[dict[str, Any]] = []
    for m in items:
        if not isinstance(m, dict):
            continue
        entry: dict[str, Any] = {
            "type": m.get("type"),
            "url": m.get("url"),
        }
        if m.get("thumbnail_url"):
            entry["thumbnail_url"] = m.get("thumbnail_url")
        if m.get("width") is not None:
            entry["width"] = m.get("width")
        if m.get("height") is not None:
            entry["height"] = m.get("height")
        if m.get("duration") is not None:
            entry["duration"] = m.get("duration")
        if m.get("altText"):
            entry["alt_text"] = m.get("altText")
        normalized.append(entry)
    return normalized


def normalize_fx_facets(status: dict[str, Any]) -> tuple[list[str], list[str]]:
    """Return (hashtags, expanded_urls) from FxTwitter status facets + fallback regex."""
    raw_text = status.get("raw_text") or {}
    facets = raw_text.get("facets") if isinstance(raw_text, dict) else None
    hashtags: list[str] = []
    urls: list[str] = []
    seen_tags: set[str] = set()
    seen_urls: set[str] = set()

    if isinstance(facets, list):
        for f in facets:
            if not isinstance(f, dict):
                continue
            ftype = f.get("type")
            if ftype == "hashtag":
                tag = (f.get("text") or f.get("replacement") or f.get("original") or "").lstrip("#＃")
                if tag and tag not in seen_tags:
                    seen_tags.add(tag)
                    hashtags.append(tag)
            elif ftype == "url":
                u = f.get("replacement") or f.get("original")
                if u and u not in seen_urls:
                    seen_urls.add(u)
                    urls.append(u)

    text = status.get("text") or ""
    for tag in extract_hashtags_from_text(text):
        if tag not in seen_tags:
            seen_tags.add(tag)
            hashtags.append(tag)

    for u in re.findall(r"https?://[^\s<>\"'）)】」』]+", text):
        if u not in seen_urls and "t.co/" not in u:
            seen_urls.add(u)
            urls.append(u)

    return hashtags, urls


def normalize_fx_quote(quote_obj: Any) -> dict[str, Any] | None:
    if not isinstance(quote_obj, dict) or not quote_obj.get("id"):
        return None
    author = quote_obj.get("author") or {}
    q_ts = parse_created_timestamp(quote_obj.get("created_timestamp") or quote_obj.get("created_at"))
    return {
        "id": str(quote_obj.get("id")),
        "url": quote_obj.get("url"),
        "created_at_jst": ts_to_iso(q_ts, JST),
        "author_screen_name": author.get("screen_name"),
        "author_name": author.get("name"),
        "text": quote_obj.get("text") or "",
        "media": normalize_fx_media(quote_obj.get("media")),
    }


def normalize_from_fx(
    status: dict[str, Any],
    sources: set[str],
) -> dict[str, Any]:
    tid = str(status["id"])
    ts = parse_created_timestamp(status.get("created_timestamp") or status.get("created_at"))
    author = status.get("author") or {}
    verif = author.get("verification")
    verified_flag = verif.get("verified") if isinstance(verif, dict) else bool(verif)
    hashtags, urls = normalize_fx_facets(status)
    text = status.get("text") or ""

    replying_to_raw = status.get("replying_to")
    replying_to: dict[str, Any] | None = None
    if isinstance(replying_to_raw, dict):
        parent_post = (
            replying_to_raw.get("status")
            if replying_to_raw.get("status") is not None
            else replying_to_raw.get("post")
        )
        replying_to = {
            "screen_name": replying_to_raw.get("screen_name"),
            "post": str(parent_post) if parent_post is not None else None,
        }
    elif isinstance(replying_to_raw, str):
        replying_to = {
            "screen_name": replying_to_raw,
            "post": (
                str(status["replying_to_status"])
                if status.get("replying_to_status") is not None
                else None
            ),
        }

    screen_name = author.get("screen_name") or ""
    url = status.get("url") or (
        f"https://x.com/{screen_name}/status/{tid}" if screen_name else f"https://x.com/i/status/{tid}"
    )

    return {
        "id": tid,
        "url": url,
        "created_at_utc": ts_to_iso(ts, UTC),
        "created_at_jst": ts_to_iso(ts, JST),
        "created_timestamp": ts,
        "author": {
            "id": str(author["id"]) if author.get("id") is not None else None,
            "screen_name": screen_name,
            "name": author.get("name"),
            "avatar_url": author.get("avatar_url"),
            "followers": author.get("followers"),
            "verified": verified_flag,
        },
        "text": text,
        "full_report_text": text,
        "continuation_tweets": [],
        "lang": status.get("lang"),
        "hashtags": hashtags,
        "urls": urls,
        "media": normalize_fx_media(status.get("media")),
        "quoted_status": normalize_fx_quote(status.get("quote")),
        "replying_to": replying_to,
        "metrics": {
            "likes": int(status.get("likes") or 0),
            "reposts": int(status.get("reposts") or 0),
            "replies": int(status.get("replies") or 0),
            "quotes": int(status.get("quotes") or 0),
            "bookmarks": int(status.get("bookmarks") or 0),
            "views": status.get("views"),
        },
        "discovery_sources": sorted(sources),
        "fxtwitter_available": True,
        "category": "",
        "category_reason": "",
        "raw_fxtwitter": status,
    }


def normalize_from_yahoo(
    entry: dict[str, Any],
    sources: set[str],
) -> dict[str, Any]:
    tid = str(entry["id"])
    ts = parse_created_timestamp(entry.get("createdAt"))
    text = clean_yahoo_text(entry.get("displayText") or entry.get("displayTextBody") or "")
    screen_name = entry.get("screenName") or ""
    raw_url = entry.get("url") or ""
    clean_url = raw_url.split("?")[0] if raw_url else (
        f"https://x.com/{screen_name}/status/{tid}" if screen_name else f"https://x.com/i/status/{tid}"
    )

    hashtags_raw = entry.get("hashtags") or []
    hashtags: list[str] = []
    seen_tags: set[str] = set()
    for t in hashtags_raw:
        if isinstance(t, str):
            ct = clean_yahoo_text(t).lstrip("#＃")
            if ct and ct not in seen_tags:
                seen_tags.add(ct)
                hashtags.append(ct)
    for ct in extract_hashtags_from_text(text):
        if ct not in seen_tags:
            seen_tags.add(ct)
            hashtags.append(ct)

    urls: list[str] = []
    for u in entry.get("urls") or []:
        if isinstance(u, dict):
            val = u.get("expandedUrl") or u.get("url")
            if val and val not in urls:
                urls.append(val)
        elif isinstance(u, str) and u not in urls:
            urls.append(u)

    media_list: list[dict[str, Any]] = []
    for m in entry.get("media") or []:
        if isinstance(m, dict):
            media_list.append(
                {
                    "type": m.get("type") or entry.get("mediaType"),
                    "url": m.get("url") or m.get("item", {}).get("url") if isinstance(m.get("item"), dict) else m.get("url"),
                }
            )

    quoted_status: dict[str, Any] | None = None
    qt = entry.get("quotedTweet")
    if isinstance(qt, dict) and qt.get("id"):
        q_ts = parse_created_timestamp(qt.get("createdAt"))
        quoted_status = {
            "id": str(qt.get("id")),
            "url": (qt.get("url") or "").split("?")[0] or None,
            "created_at_jst": ts_to_iso(q_ts, JST),
            "author_screen_name": qt.get("screenName"),
            "author_name": qt.get("name"),
            "text": clean_yahoo_text(qt.get("displayText") or ""),
            "media": [],
        }

    in_reply_to = entry.get("inReplyTo")
    replying_to: dict[str, Any] | None = None
    if isinstance(in_reply_to, dict) and (in_reply_to.get("screenName") or in_reply_to.get("id")):
        replying_to = {
            "screen_name": in_reply_to.get("screenName"),
            "post": str(in_reply_to["id"]) if in_reply_to.get("id") is not None else None,
        }

    return {
        "id": tid,
        "url": clean_url,
        "created_at_utc": ts_to_iso(ts, UTC),
        "created_at_jst": ts_to_iso(ts, JST),
        "created_timestamp": ts,
        "author": {
            "id": str(entry["userId"]) if entry.get("userId") is not None else None,
            "screen_name": screen_name,
            "name": entry.get("name"),
            "avatar_url": entry.get("profileImage"),
            "followers": None,
            "verified": None,
        },
        "text": text,
        "full_report_text": text,
        "continuation_tweets": [],
        "lang": None,
        "hashtags": hashtags,
        "urls": urls,
        "media": media_list,
        "quoted_status": quoted_status,
        "replying_to": replying_to,
        "metrics": {
            "likes": int(entry.get("likesCount") or 0),
            "reposts": int(entry.get("rtCount") or 0),
            "replies": int(entry.get("replyCount") or 0),
            "quotes": int(entry.get("qtCount") or 0),
            "bookmarks": 0,
            "views": None,
        },
        "discovery_sources": sorted(sources),
        "fxtwitter_available": False,
        "category": "",
        "category_reason": "",
        "raw_yahoo": entry,
    }


# ---------------------------------------------------------------------------
# Classification
# ---------------------------------------------------------------------------


def is_direct_reply_to_official(rec: dict[str, Any]) -> bool:
    rep = rec.get("replying_to")
    if isinstance(rep, dict) and str(rep.get("post") or "") == OFFICIAL_TWEET_ID:
        return True
    for src in rec.get("discovery_sources") or []:
        if src.startswith(f"fxtwitter:conversation:{OFFICIAL_TWEET_ID}:"):
            return True
    return False


def classify_tweet(rec: dict[str, Any]) -> tuple[str, str]:
    screen_name = (rec.get("author") or {}).get("screen_name") or ""
    text = rec.get("text") or ""
    text_lower = text.lower()
    hashtags_lower = {f"#{h.lower()}" for h in rec.get("hashtags") or []}

    # 1. Official account posts
    if screen_name.lower() == OFFICIAL_HANDLE:
        return "official_announcement", "authored by @oozorasubaru"

    # 2. Unrelated Hololive Official Card Game (TCG) match posts
    has_tcg_marker = bool(TCG_MARKER_RE.search(text))
    has_tcg_protect = any(
        m in text_lower or m in hashtags_lower for m in TCG_PROTECT_MARKERS
    )
    if has_tcg_marker and not has_tcg_protect:
        return "unrelated_tcg", "Hololive TCG match/deck post without 2026 report markers"

    # 3. Conservative discussion / hype / meta-chatter filter
    has_strong_report_marker = any(m in text_lower for m in REPORT_MARKERS_STRONG)
    has_evidence = bool(rec.get("urls") or rec.get("media") or rec.get("quoted_status"))
    direct_reply = is_direct_reply_to_official(rec)

    if not has_strong_report_marker and not has_evidence:
        if not direct_reply and any(p in text for p in META_CHATTER_PATTERNS):
            return "discussion_or_hype", "viewer hype/meta chatter without report markers or evidence"
        if direct_reply and any(p in text for p in PURE_REPLY_META_PATTERNS):
            return "discussion_or_hype", "direct reply expressing hype or missed deadline only"

    # Special case: explicit "missed deadline" reply even with 通報 word and no evidence
    if not has_evidence and any(p in text for p in ("一日遅れで締め切られ", "締め切られてました")):
        return "discussion_or_hype", "post stating the submission deadline was already missed"

    # 4. Report (keep conservative: anything remaining with official tags, reply, or report terms)
    has_2026_tag = "#大空警察2026" in hashtags_lower or "#oozorapolice2026" in hashtags_lower or "大空警察2026" in text or "oozorapolice2026" in text_lower
    if direct_reply:
        return "report", "direct reply to official 2026 recruitment tweet"
    if has_2026_tag:
        return "report", "contains official #大空警察2026 / #OozoraPolice2026 tag"
    if has_strong_report_marker:
        return "report", "untagged 2026 tweet containing explicit report keywords"
    return "report", "2026 Oozora Police search match (retained conservatively)"


# ---------------------------------------------------------------------------
# Self-Thread Continuation Unrolling
# ---------------------------------------------------------------------------


def fetch_self_continuations(
    rec: dict[str, Any],
) -> tuple[str, list[dict[str, Any]]]:
    tid = rec["id"]
    author_id = (rec.get("author") or {}).get("id")
    author_screen = ((rec.get("author") or {}).get("screen_name") or "").lower()
    if not author_id and not author_screen:
        return tid, []

    url = f"https://api.fxtwitter.com/2/conversation/{tid}?ranking_mode=recency"
    code, data = http_get_json(url, FX_HEADERS, timeout=20, retries=2, backoff=1.2)
    if code != 200 or not isinstance(data, dict):
        return tid, []

    # Check both `thread` (excluding root) and `replies` for same-author continuations
    candidates: dict[str, dict[str, Any]] = {}
    for bucket_name in ("thread", "replies"):
        bucket = data.get(bucket_name)
        if not isinstance(bucket, list):
            continue
        for item in bucket:
            if not isinstance(item, dict) or not item.get("id"):
                continue
            item_id = str(item["id"])
            if item_id == tid:
                continue
            ia = item.get("author") or {}
            ia_id = str(ia.get("id")) if ia.get("id") is not None else None
            ia_screen = (ia.get("screen_name") or "").lower()
            is_same_author = (author_id and ia_id == str(author_id)) or (
                not author_id and author_screen and ia_screen == author_screen
            )
            if is_same_author:
                candidates[item_id] = item

    if not candidates:
        return tid, []

    # Build direct self-reply chain starting from root `tid`, plus any thread items
    thread_ids = {
        str(x["id"])
        for x in (data.get("thread") or [])
        if isinstance(x, dict) and x.get("id") and str(x["id"]) != tid
    }

    children_by_parent: dict[str, list[dict[str, Any]]] = {}
    for item in candidates.values():
        rep = item.get("replying_to")
        parent_id: str | None = None
        if isinstance(rep, dict):
            raw_parent = rep.get("status") if rep.get("status") is not None else rep.get("post")
            if raw_parent is not None:
                parent_id = str(raw_parent)
        elif item.get("replying_to_status") is not None:
            parent_id = str(item["replying_to_status"])
        if parent_id:
            children_by_parent.setdefault(parent_id, []).append(item)

    selected: dict[str, dict[str, Any]] = {}
    # Always include same-author items explicitly placed in `thread`
    for cid in thread_ids:
        if cid in candidates:
            selected[cid] = candidates[cid]

    # BFS down self-reply chain from root `tid` (only true self-replies!)
    queue = [tid]
    visited = {tid}
    while queue:
        parent = queue.pop(0)
        for child in sorted(
            children_by_parent.get(parent, []),
            key=lambda x: parse_created_timestamp(x.get("created_timestamp") or x.get("created_at")) or 0,
        ):
            cid = str(child["id"])
            if cid not in visited:
                visited.add(cid)
                selected[cid] = child
                queue.append(cid)

    if not selected:
        return tid, []

    ordered = sorted(
        selected.values(),
        key=lambda x: (
            parse_created_timestamp(x.get("created_timestamp") or x.get("created_at")) or 0,
            int(str(x["id"])) if str(x["id"]).isdigit() else 0,
        ),
    )

    continuations: list[dict[str, Any]] = []
    for item in ordered:
        c_ts = parse_created_timestamp(item.get("created_timestamp") or item.get("created_at"))
        _, c_urls = normalize_fx_facets(item)
        continuations.append(
            {
                "id": str(item["id"]),
                "created_at_jst": ts_to_iso(c_ts, JST),
                "text": item.get("text") or "",
                "media": normalize_fx_media(item.get("media")),
                "urls": c_urls,
            }
        )
    return tid, continuations


def unroll_report_self_threads(
    reports: list[dict[str, Any]],
    max_targets: int = 150,
    max_workers: int = 6,
) -> dict[str, int]:
    candidates = [
        r
        for r in reports
        if r.get("fxtwitter_available") and (r.get("metrics") or {}).get("replies", 0) > 0
    ]
    candidates.sort(key=lambda r: (r.get("metrics") or {}).get("likes", 0), reverse=True)
    targets = candidates[:max_targets]

    print(
        f"[Self-Thread] Checking {len(targets)} reports with replies "
        f"(of {len(candidates)} candidates, cap={max_targets})..."
    )

    reports_by_id = {r["id"]: r for r in reports}
    threads_extended = 0
    total_continuations = 0

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = [pool.submit(fetch_self_continuations, r) for r in targets]
        for fut in concurrent.futures.as_completed(futures):
            tid, continuations = fut.result()
            if continuations:
                rec = reports_by_id[tid]
                rec["continuation_tweets"] = continuations
                parts = [rec["text"]] + [c["text"] for c in continuations if c.get("text")]
                rec["full_report_text"] = "\n\n---\n\n".join(p for p in parts if p)
                threads_extended += 1
                total_continuations += len(continuations)

    print(
        f"  Extended {threads_extended} multi-tweet reports "
        f"with {total_continuations} continuation tweets."
    )
    return {
        "candidates_with_replies": len(candidates),
        "checked": len(targets),
        "reports_extended": threads_extended,
        "continuation_tweets_added": total_continuations,
    }


# ---------------------------------------------------------------------------
# Output Writing
# ---------------------------------------------------------------------------


def strip_raw_fields(rec: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in rec.items() if k not in ("raw_fxtwitter", "raw_yahoo")}


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def main() -> None:
    started_at = dt.datetime.now(tz=UTC)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Collect from Yahoo! Japan Realtime Search
    yahoo_entries, discovery_sources, yahoo_stats = collect_yahoo_realtime(YAHOO_QUERIES)
    print(f"[Yahoo] Total unique tweet IDs discovered: {len(yahoo_entries)}")

    # 2. Collect official recruitment tweet replies via FxTwitter /2/conversation
    fx_statuses: dict[str, dict[str, Any]] = {}
    conversation_roots = [OFFICIAL_TWEET_ID]
    conv_stats: dict[str, Any] = {}
    conv_stats[OFFICIAL_TWEET_ID] = collect_fxtwitter_conversation(
        OFFICIAL_TWEET_ID, fx_statuses, discovery_sources
    )

    # Check if any other 2026 tweet by @oozorasubaru in Yahoo mentions 大空警察 or Oozora Police
    for tid, y_entry in yahoo_entries.items():
        if tid in conversation_roots:
            continue
        sn = (y_entry.get("screenName") or "").lower()
        txt = clean_yahoo_text(y_entry.get("displayText") or "")
        ts = parse_created_timestamp(y_entry.get("createdAt"))
        if sn == OFFICIAL_HANDLE and ("大空警察" in txt or "oozora police" in txt.lower()) and is_2026_timestamp(ts):
            print(f"[Discovery] Found additional 2026 @oozorasubaru tweet: {tid}")
            conversation_roots.append(tid)
            conv_stats[tid] = collect_fxtwitter_conversation(tid, fx_statuses, discovery_sources)

    # Also scan already-fetched @oozorasubaru tweets (e.g., EN announcement discovered via conversation)
    for tid, st in list(fx_statuses.items()):
        if tid in conversation_roots:
            continue
        sn = ((st.get("author") or {}).get("screen_name") or "").lower()
        txt = st.get("text") or ""
        ts = parse_created_timestamp(st.get("created_timestamp") or st.get("created_at"))
        if (
            sn == OFFICIAL_HANDLE
            and ("大空警察" in txt or "oozora police" in txt.lower())
            and (st.get("replies") or 0) > 0
            and is_2026_timestamp(ts)
        ):
            print(f"[Discovery] Found additional 2026 @oozorasubaru tweet in FxTwitter: {tid}")
            conversation_roots.append(tid)
            conv_stats[tid] = collect_fxtwitter_conversation(tid, fx_statuses, discovery_sources)

    # 3. Enrich remaining Yahoo 2026 IDs via FxTwitter /2/status/{id}
    enrich_stats = enrich_with_fxtwitter(yahoo_entries, fx_statuses, max_workers=8)

    # 4. Normalize all discovered tweets and filter to 2026
    all_2026: list[dict[str, Any]] = []
    dropped_non_2026 = 0
    all_ids = set(yahoo_entries.keys()) | set(fx_statuses.keys())

    for tid in all_ids:
        sources = discovery_sources.get(tid, set())
        if tid in fx_statuses:
            rec = normalize_from_fx(fx_statuses[tid], sources)
        else:
            rec = normalize_from_yahoo(yahoo_entries[tid], sources)

        if not is_2026_timestamp(rec.get("created_timestamp")):
            dropped_non_2026 += 1
            continue

        cat, reason = classify_tweet(rec)
        rec["category"] = cat
        rec["category_reason"] = reason
        all_2026.append(rec)

    # Sort newest first
    def sort_key(r: dict[str, Any]) -> tuple[int, int]:
        ts = r.get("created_timestamp") or 0
        tid_int = int(r["id"]) if str(r["id"]).isdigit() else 0
        return (ts, tid_int)

    all_2026.sort(key=sort_key, reverse=True)
    reports = [r for r in all_2026 if r["category"] == "report"]

    # 5. Unroll same-author continuation self-threads for reports with replies
    self_thread_stats = unroll_report_self_threads(reports, max_targets=150, max_workers=6)

    # 6. Build metadata summary
    cat_counts = dict(Counter(r["category"] for r in all_2026))
    lang_counts = dict(Counter(r.get("lang") or "unknown" for r in reports))
    source_counts = dict(
        Counter(src for r in reports for src in r.get("discovery_sources") or [])
    )
    report_timestamps = [r["created_timestamp"] for r in reports if r.get("created_timestamp")]
    top_liked_reports = [
        {
            "id": r["id"],
            "url": r["url"],
            "created_at_jst": r["created_at_jst"],
            "author": r["author"]["screen_name"],
            "likes": r["metrics"]["likes"],
            "text_preview": r["text"][:120],
        }
        for r in sorted(reports, key=lambda x: x["metrics"]["likes"], reverse=True)[:10]
    ]

    finished_at = dt.datetime.now(tz=UTC)
    metadata: dict[str, Any] = {
        "event": "Oozora Police 2026 (大空警察2026)",
        "official_tweet_id": OFFICIAL_TWEET_ID,
        "official_tweet_url": f"https://x.com/{OFFICIAL_HANDLE}/status/{OFFICIAL_TWEET_ID}",
        "official_hashtags": ["#大空警察2026", "#OozoraPolice2026"],
        "collected_at_utc": finished_at.isoformat(),
        "collected_at_jst": finished_at.astimezone(JST).isoformat(),
        "elapsed_seconds": round((finished_at - started_at).total_seconds(), 2),
        "totals": {
            "all_discovered_ids": len(all_ids),
            "dropped_non_2026": dropped_non_2026,
            "all_2026_tweets": len(all_2026),
            "reports": len(reports),
            "reports_fxtwitter_enriched": sum(1 for r in reports if r["fxtwitter_available"]),
            "reports_yahoo_fallback_only": sum(1 for r in reports if not r["fxtwitter_available"]),
        },
        "category_counts": cat_counts,
        "report_language_counts": lang_counts,
        "report_discovery_source_counts": dict(sorted(source_counts.items())),
        "report_date_range_jst": {
            "earliest": ts_to_iso(min(report_timestamps), JST) if report_timestamps else None,
            "latest": ts_to_iso(max(report_timestamps), JST) if report_timestamps else None,
        },
        "top_liked_reports": top_liked_reports,
        "collection_stats": {
            "yahoo_queries": yahoo_stats,
            "fxtwitter_conversations": conv_stats,
            "fxtwitter_enrichment": enrich_stats,
            "self_thread_unrolling": self_thread_stats,
        },
        "limitations": [
            "Direct X search requires authentication and FxTwitter /2/search returns HTTP 503; collection relies on public unauthenticated Yahoo! Japan Realtime Search and FxTwitter v2 conversation/status endpoints.",
            "Protected/private accounts, suspended accounts, and deleted tweets not cached by Yahoo! Japan Realtime Search cannot be retrieved.",
            "X conversation threads may omit certain low-visibility, spam-filtered, or deeply buried replies among the ~648 total replies on the official tweet.",
            "Yahoo! Japan Realtime Search indexes public X posts heavily weighted toward Japanese posts and may miss some non-Japanese hashtag posts not posted as direct replies to the official tweet.",
        ],
    }

    # 7. Write output JSON files
    full_reports_path = OUT_DIR / "oozora_police_2026_reports.json"
    slim_reports_path = OUT_DIR / "oozora_police_2026_reports_slim.json"
    all_tweets_path = OUT_DIR / "oozora_police_2026_all_2026_tweets.json"

    write_json(full_reports_path, {"metadata": metadata, "reports": reports})
    write_json(
        slim_reports_path,
        {"metadata": metadata, "reports": [strip_raw_fields(r) for r in reports]},
    )
    write_json(all_tweets_path, {"metadata": metadata, "tweets": all_2026})

    print("\n=== DONE ===")
    print(f"All 2026 tweets: {len(all_2026)} | Categories: {cat_counts}")
    print(f"Reports: {len(reports)} (date range JST: {metadata['report_date_range_jst']})")
    print(f"Saved: {full_reports_path}")
    print(f"Saved: {slim_reports_path}")
    print(f"Saved: {all_tweets_path}")


if __name__ == "__main__":
    main()
