import React, { useEffect, useMemo, useRef, useState } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { computeStageLayout } from "../stage/stageLayout.js";
import { makePose } from "../stage/easings.js";
import {
  t,
  talentName,
  pickCharges,
  pickReportHeadline,
  pickFullText,
  isMostlyLatin,
} from "../i18n/translations.js";
import {
  CornerAccent,
  Icon,
  SkewBand,
  VtuberAvatar,
  formatJstShort,
  formatNumber,
  formatSecondsLabel,
} from "../components/TacticalPrimitives.jsx";

export function EvidenceTheaterView({
  data,
  lang,
  selectedEvidenceId,
  suspectFilter,
  onSelectEvidence,
  onSetSuspectFilter,
  onSelectSuspect,
  onOpenReport,
}) {
  const { engine, viewport } = useStage();
  const L = computeStageLayout(viewport.w, viewport.h).evidence;
  const s = t(lang);
  const [listCollapsed, setListCollapsed] = useState(false);
  const listStartRef = useRef(null);
  const contentRef = useRef(null);
  const [mediaFilter, setMediaFilter] = useState("playable");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("likes");
  const [activeStartSec, setActiveStartSec] = useState(0);
  const [autoplayTick, setAutoplayTick] = useState(0);
  const [showOriginal, setShowOriginal] = useState(false);
  const [visibleCount, setVisibleCount] = useState(36);
  const [iframeReady, setIframeReady] = useState(false);
  const [videoError, setVideoError] = useState(false);

  // Defer YouTube iframe instantiation until after the initial 3D entrance fly-in settles
  useEffect(() => {
    const id = window.setTimeout(() => setIframeReady(true), 220);
    return () => clearTimeout(id);
  }, []);

  const mediaFilters = [
    { id: "playable", label: s.filterAll },
    { id: "yt_timestamped", label: s.filterTimed },
    { id: "youtube", label: s.filterYt },
    { id: "x_video", label: s.filterXmp4 },
    { id: "photo", label: s.filterPhoto },
  ];

  const suspectMap = useMemo(() => new Map(data.suspects.map((x) => [x.id, x])), [data]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = data.evidenceItems.filter((ev) => {
      if (mediaFilter === "playable" && ev.mediaKind === "photo") return false;
      if (mediaFilter === "yt_timestamped" && ev.mediaKind !== "yt_timestamped") return false;
      if (mediaFilter === "youtube" && !ev.mediaKind.startsWith("yt") && ev.mediaKind !== "youtube") return false;
      if (mediaFilter === "x_video" && ev.mediaKind !== "x_video") return false;
      if (mediaFilter === "photo" && ev.mediaKind !== "photo") return false;
      if (suspectFilter && !ev.suspects.includes(suspectFilter)) return false;
      if (q) {
        const names = ev.suspects.map((id) => `${suspectMap.get(id)?.nameJa || ""} ${suspectMap.get(id)?.nameEn || ""}`).join(" ");
        const hay = `${ev.previewText} ${ev.summaryEn || ""} ${ev.charges.join(" ")} ${(ev.chargesEn || []).join(" ")} ${ev.authorName} ${ev.authorScreenName} ${names}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "likes") {
      list = [...list].sort((a, b) => b.likes - a.likes || b.createdTs - a.createdTs);
    } else if (sortBy === "timestamp") {
      list = [...list].sort((a, b) => (b.timestamps?.length || 0) - (a.timestamps?.length || 0) || b.likes - a.likes);
    } else {
      list = [...list].sort((a, b) => b.createdTs - a.createdTs);
    }
    return list;
  }, [data, mediaFilter, suspectFilter, search, sortBy, suspectMap]);

  const activeItem = useMemo(() => {
    if (selectedEvidenceId) {
      const exact = data.evidenceItems.find((e) => e.id === selectedEvidenceId);
      if (exact) return exact;
    }
    return filteredItems[0] || data.evidenceItems[0] || null;
  }, [selectedEvidenceId, data.evidenceItems, filteredItems]);

  const activeReport = useMemo(
    () => (activeItem ? data.reports.find((r) => r.id === activeItem.reportId) : null),
    [activeItem, data.reports]
  );

  useEffect(() => {
    if (!activeItem) return;
    setActiveStartSec(activeItem.startSeconds || activeItem.timestamps?.[0]?.seconds || 0);
    setShowOriginal(false);
    setVideoError(false);
  }, [activeItem?.id]);

  useEffect(() => {
    if (!activeItem) return;
    if (activeItem.mediaKind === "photo" && mediaFilter === "playable") {
      setMediaFilter("photo");
    }
  }, [activeItem?.id]);

  useEffect(() => {
    setVisibleCount(36);
  }, [mediaFilter, suspectFilter, search, sortBy]);

  const findCardKey = (suffix) => {
    for (const id of engine?.cards?.keys() || []) {
      if (id.endsWith(`:${suffix}`)) return id;
    }
    return suffix;
  };

  const handleSelectCartridge = (item) => {
    onSelectEvidence(item.id);
    if (viewport.narrow) setListCollapsed(true);
    engine?.impulseCard(findCardKey("theater-monitor"), { z: -26, rx: 3.5, ry: -5.2, rz: 0.9 });
    engine?.spawnPulse(1025, 290, "#f03c2e", 0.55);
  };

  const handleMediaFilter = (id) => {
    setMediaFilter(id);
    engine?.impulseCard(findCardKey("theater-deck"), { z: -14, rx: 1.5, ry: 2.2, rz: -0.3 });
  };

  const handleSeekTimestamp = (sec) => {
    setActiveStartSec(sec);
    setAutoplayTick((n) => n + 1);
    engine?.impulseCard(findCardKey("theater-monitor"), { z: -14, rx: 1.8, ry: -2.2, rz: 0.3 });
  };

  const isYouTube = activeItem && (activeItem.mediaKind.startsWith("yt") || activeItem.mediaKind === "youtube");
  const isXVideo = activeItem && activeItem.mediaKind === "x_video";
  const isPhoto = activeItem && activeItem.mediaKind === "photo";

  const ytEmbedUrl = isYouTube
    ? `https://www.youtube-nocookie.com/embed/${activeItem.videoId}?start=${activeStartSec}&rel=0&modestbranding=1${
        autoplayTick > 0 ? "&autoplay=1" : ""
      }`
    : null;

  const ytWatchUrl = isYouTube
    ? `https://www.youtube.com/watch?v=${activeItem.videoId}${activeStartSec > 0 ? `&t=${activeStartSec}s` : ""}`
    : null;

  const suspectOptions = useMemo(
    () => data.suspects.filter((x) => x.playableCount > 0 || x.reportCount > 0),
    [data]
  );

  const reportIsJp = activeReport ? !isMostlyLatin(activeReport.fullText) : false;
  const activeCharges = activeReport ? pickCharges(activeReport, lang) : [];

  useEffect(() => {
    if (viewport.narrow && selectedEvidenceId) setListCollapsed(true);
  }, [selectedEvidenceId, viewport.narrow]);

  useEffect(() => {
    if (!viewport.narrow || !listCollapsed) return;
    const frame = window.requestAnimationFrame(() => {
      contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [listCollapsed, activeItem?.id, viewport.narrow]);

  const showClipList = () => {
    setListCollapsed(false);
    window.requestAnimationFrame(() => {
      listStartRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <>
      <StageCard
        id="theater-deck"
        w={L.deck.w}
        h={L.deck.h}
        pose={makePose({ x: L.deck.x, y: L.deck.y, z: 12, rx: 0, ry: 2.2, rz: 0, s: 1, o: 1 })}
        className={`op-plate op-theater-deck ${listCollapsed ? "is-list-collapsed" : ""}`}
        label={s.clipsBand}
      >
        <SkewBand tone="ink" right={`${filteredItems.length}`}>
          <span>{s.clipsBand}</span>
        </SkewBand>

        <div className="op-filter-tabs" ref={listStartRef}>
          {mediaFilters.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`op-chip ${mediaFilter === f.id ? "is-active" : ""}`}
              onClick={() => handleMediaFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="op-deck-controls">
          <label className="op-search-box">
            <Icon name="search" size={13} />
            <input
              type="search"
              data-search-input="true"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={s.searchClips}
            />
          </label>
          <div className="op-deck-selects">
            <select
              aria-label={s.allSuspects}
              value={suspectFilter || ""}
              onChange={(e) => onSetSuspectFilter(e.target.value || null)}
            >
              <option value="">{s.allSuspects}</option>
              {suspectOptions.map((x) => (
                <option key={x.id} value={x.id}>
                  {talentName(x, lang)} ({x.playableCount})
                </option>
              ))}
            </select>
            <select aria-label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="likes">{s.sortLikes}</option>
              <option value="timestamp">{s.sortTimed}</option>
              <option value="newest">{s.sortNewest}</option>
            </select>
          </div>
        </div>

        <div className="op-cartridge-list">
          {filteredItems.length === 0 && (
            <div className="op-empty-state">
              <p>{s.noMatch}</p>
              <button
                type="button"
                className="op-btn"
                onClick={() => {
                  setMediaFilter("playable");
                  setSearch("");
                  onSetSuspectFilter(null);
                }}
              >
                {s.reset}
              </button>
            </div>
          )}
          {filteredItems.slice(0, visibleCount).map((item) => {
            const active = activeItem?.id === item.id;
            const primarySuspect = suspectMap.get(item.suspects[0]);
            const headline = pickReportHeadline(item, lang);
            return (
              <button
                key={item.id}
                type="button"
                className={`op-cartridge ${active ? "is-active" : ""}`}
                onClick={() => handleSelectCartridge(item)}
              >
                <span className="op-cart-thumb">
                  <img src={item.thumbnailUrl} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
                  <span className={`op-cart-badge mono is-${item.mediaKind}`}>
                    {item.mediaKind === "x_video"
                      ? "MP4"
                      : item.mediaKind === "photo"
                      ? "IMG"
                      : item.mediaKind === "yt_timestamped"
                      ? "TIMED"
                      : item.mediaKind === "yt_shorts"
                      ? "SHORT"
                      : "YT"}
                  </span>
                </span>
                <span className="op-cart-body">
                  <span className="op-cart-head">
                    <span className="op-cart-suspect">{primarySuspect ? talentName(primarySuspect, lang) : item.authorName}</span>
                    <span className="mono op-cart-likes">{formatNumber(item.likes)}♥</span>
                  </span>
                  <span className="op-cart-text">{headline.slice(0, 72)}</span>
                  {item.timestamps?.length > 0 && (
                    <span className="op-cart-ts mono">
                      <Icon name="clock" size={11} />
                      {item.timestamps.slice(0, 3).map((ts) => ts.label).join(" / ")}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
          {filteredItems.length > visibleCount && (
            <button
              type="button"
              className="op-btn op-load-more"
              onClick={() => setVisibleCount((c) => c + 40)}
            >
              {s.loadMore} ({filteredItems.length - visibleCount} {s.remaining})
            </button>
          )}
        </div>
      </StageCard>

      <StageCard
        id="theater-monitor"
        w={L.monitor.w}
        h={L.monitor.h}
        pose={makePose({ x: L.monitor.x, y: L.monitor.y, z: 16, rx: 0, ry: -1.4, rz: 0, s: 1, o: 1 })}
        className="op-plate op-theater-monitor"
        label="Video monitor"
      >
        <CornerAccent color="#f03c2e" size={16} />
        <SkewBand
          tone={isXVideo ? "red" : isPhoto ? "amber" : "ink"}
          right={activeItem ? formatJstShort(activeItem.createdAtJst) : ""}
        >
          <span>{isXVideo ? s.monX : isPhoto ? s.monPhoto : s.monYt}</span>
        </SkewBand>

        {listCollapsed && (
          <button type="button" className="op-btn op-mobile-list-toggle" onClick={showClipList}>
            {s.showClipList}
          </button>
        )}

        <div className="op-monitor-screen op-mobile-content-target" ref={contentRef}>
          {!activeItem && <div className="op-empty-state">{s.emptySelect}</div>}

          {isYouTube && (
            iframeReady ? (
              <iframe
                key={`${activeItem.videoId}-${activeStartSec}-${autoplayTick}`}
                src={ytEmbedUrl}
                title={`YouTube ${activeItem.videoId}`}
                className="op-monitor-iframe"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <div className="op-monitor-photo-wrap">
                <img
                  src={activeItem.thumbnailUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className="op-monitor-photo"
                />
              </div>
            )
          )}

          {isXVideo && (
            videoError ? (
              <div className="op-video-fallback">
                <img
                  src={activeItem.thumbnailUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="op-monitor-photo"
                />
                {activeReport && (
                  <a
                    href={activeReport.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="op-btn op-btn-primary op-video-fallback-btn"
                  >
                    <Icon name="external" size={13} />
                    <span>Watch on X</span>
                  </a>
                )}
              </div>
            ) : (
              <video
                key={activeItem.videoUrl}
                src={activeItem.videoUrl}
                poster={activeItem.thumbnailUrl}
                controls
                playsInline
                preload="metadata"
                onError={() => setVideoError(true)}
                onLoadedMetadata={() => setVideoError(false)}
                className="op-monitor-video"
              />
            )
          )}

          {isPhoto && (
            <div className="op-monitor-photo-wrap">
              <img
                src={activeItem.photoUrl}
                alt=""
                referrerPolicy="no-referrer"
                decoding="async"
                className="op-monitor-photo"
              />
            </div>
          )}
        </div>

        <div className="op-monitor-bar">
          <div className="op-ts-rail">
            {isYouTube && activeItem.timestamps?.length > 0 ? (
              <>
                <span className="op-ts-label mono">{s.jump}:</span>
                {activeItem.timestamps.map((ts) => (
                  <button
                    key={ts.seconds}
                    type="button"
                    className={`op-ts-chip mono ${activeStartSec === ts.seconds ? "is-active" : ""}`}
                    onClick={() => handleSeekTimestamp(ts.seconds)}
                  >
                    <Icon name="clock" size={11} />
                    <span>{ts.label}</span>
                  </button>
                ))}
              </>
            ) : isXVideo && activeItem.duration ? (
              <span className="op-ts-hint mono">{activeItem.duration.toFixed(1)}s</span>
            ) : null}
          </div>

          <div className="op-monitor-links">
            {ytWatchUrl && (
              <a
                href={ytWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="op-btn op-btn-primary op-btn-sm"
              >
                <Icon name="external" size={11} />
                <span>YT{activeStartSec > 0 ? ` ${formatSecondsLabel(activeStartSec)}` : ""}</span>
              </a>
            )}
            {activeReport && (
              <a
                href={activeReport.url}
                target="_blank"
                rel="noopener noreferrer"
                className="op-btn op-btn-sm"
              >
                <Icon name="external" size={11} />
                <span>{s.xPost}</span>
              </a>
            )}
          </div>
        </div>
      </StageCard>

      <StageCard
        id="theater-context"
        w={L.context.w}
        h={L.context.h}
        pose={makePose({ x: L.context.x, y: L.context.y, z: 14, rx: 0.8, ry: -1.2, rz: 0, s: 1, o: 1 })}
        className="op-plate op-theater-context"
        label="Report details"
      >
        <SkewBand
          tone="cyan"
          right={activeReport ? `${formatNumber(activeReport.metrics.likes)}♥` : ""}
        >
          <span>{activeReport ? `@${activeReport.author.screenName}` : ""}</span>
        </SkewBand>
        {activeReport ? (
          <div className="op-ctx-body">
            <div className="op-ctx-main">
              {activeCharges.length > 0 && (
                <div className="op-charge-row">
                  {activeCharges.map((ch) => (
                    <span key={ch} className="op-charge-stamp">{ch}</span>
                  ))}
                </div>
              )}

              {lang === "en" && reportIsJp ? (
                <>
                  <p className="op-ctx-text">
                    {showOriginal ? activeReport.fullText : pickFullText(activeReport, lang)}
                  </p>
                  <div className="op-ctx-inline-actions">
                    <button
                      type="button"
                      className="op-link-btn mono"
                      onClick={() => setShowOriginal((v) => !v)}
                    >
                      {showOriginal ? s.hideOriginal : s.showOriginal}
                    </button>
                  </div>
                </>
              ) : (
                <p className="op-ctx-text">{activeReport.fullText}</p>
              )}

              {activeReport.continuations?.length > 0 && (
                <button
                  type="button"
                  className="op-link-btn mono"
                  onClick={() => onOpenReport(activeReport.id)}
                >
                  <Icon name="thread" size={12} />
                  <span>{s.threadBtn} ({activeReport.continuations.length + 1})</span>
                </button>
              )}
            </div>

            <div className="op-ctx-side">
              <div className="op-ctx-metrics mono">
                <span><Icon name="eye" size={12} /> {formatNumber(activeReport.metrics.views)}</span>
              </div>
              <div className="op-ctx-suspects">
                {activeReport.suspects.map((sid) => {
                  const x = suspectMap.get(sid);
                  if (!x) return null;
                  return (
                    <button
                      key={sid}
                      type="button"
                      className="op-suspect-pill"
                      onClick={() => onSelectSuspect(sid)}
                    >
                      <VtuberAvatar suspect={x} size={28} />
                      <span>{talentName(x, lang)}</span>
                    </button>
                  );
                })}
              </div>
              {Object.keys(activeReport.chargesBySuspect || {}).length > 0 && (
                <div className="op-suspect-charge-list">
                  {Object.entries(activeReport.chargesBySuspect).map(([sid, charges]) => {
                    const x = suspectMap.get(sid);
                    if (!x || !charges.length) return null;
                    return (
                      <div className="op-suspect-charge-group" key={sid}>
                        <strong>{talentName(x, lang)}</strong>
                        <div className="op-charge-row">
                          {charges.map((charge) => (
                            <span className="op-charge-stamp" key={`${sid}-${charge.en}`}>
                              {lang === "ja" ? charge.ja : charge.en}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="op-empty-state">{s.emptySelect}</div>
        )}
      </StageCard>
    </>
  );
}
