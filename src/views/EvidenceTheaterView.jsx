import React, { useEffect, useMemo, useState } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { makePose } from "../stage/easings.js";
import {
  CornerAccent,
  Icon,
  SkewBand,
  VtuberAvatar,
  formatJstShort,
  formatNumber,
  formatSecondsLabel,
} from "../components/TacticalPrimitives.jsx";

const MEDIA_FILTERS = [
  { id: "playable", label: "ALL VIDEO" },
  { id: "yt_timestamped", label: "TIMESTAMPED" },
  { id: "youtube", label: "YOUTUBE" },
  { id: "x_video", label: "X CLIPS" },
  { id: "photo", label: "PHOTOS" },
];

export function EvidenceTheaterView({
  data,
  selectedEvidenceId,
  suspectFilter,
  onSelectEvidence,
  onSetSuspectFilter,
  onSelectSuspect,
  onOpenReport,
}) {
  const { engine } = useStage();
  const [mediaFilter, setMediaFilter] = useState("playable");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("likes");
  const [activeStartSec, setActiveStartSec] = useState(0);
  const [autoplayTick, setAutoplayTick] = useState(0);

  const suspectMap = useMemo(() => new Map(data.suspects.map((s) => [s.id, s])), [data]);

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
        const hay = `${ev.previewText} ${ev.charges.join(" ")} ${ev.authorName} ${ev.authorScreenName} ${names}`.toLowerCase();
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

  // Sync startSeconds when activeItem switches
  useEffect(() => {
    if (!activeItem) return;
    setActiveStartSec(activeItem.startSeconds || activeItem.timestamps?.[0]?.seconds || 0);
  }, [activeItem?.id]);

  // If user jumped in directly to a photo or specific item, ensure filter doesn't hide context
  useEffect(() => {
    if (!activeItem) return;
    if (activeItem.mediaKind === "photo" && mediaFilter === "playable") {
      setMediaFilter("photo");
    }
  }, [activeItem?.id]);

  const findCardKey = (suffix) => {
    for (const id of engine?.cards?.keys() || []) {
      if (id.endsWith(`:${suffix}`)) return id;
    }
    return suffix;
  };

  const handleSelectCartridge = (item) => {
    onSelectEvidence(item.id);
    // Physical 3D cartridge swap impulse on monitor & context plates!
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
    () => data.suspects.filter((s) => s.playableCount > 0 || s.reportCount > 0),
    [data]
  );

  return (
    <>
      {/* Left Plate: Evidence Cartridge Deck */}
      <StageCard
        id="theater-deck"
        w={386}
        h={746}
        pose={makePose({ x: 462, y: 404, z: 12, rx: 0, ry: 2.2, rz: 0, s: 1, o: 1 })}
        className="op-plate op-theater-deck"
        label="Evidence cartridge deck"
      >
        <SkewBand code="EV-DECK" tone="ink" right={`${filteredItems.length} ITEMS`}>
          <span>EVIDENCE CARTRIDGES</span>
        </SkewBand>

        <div className="op-filter-tabs">
          {MEDIA_FILTERS.map((f) => (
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
              placeholder="Search charge, clip, author..."
            />
          </label>
          <div className="op-deck-selects">
            <select
              aria-label="Filter by suspect"
              value={suspectFilter || ""}
              onChange={(e) => onSetSuspectFilter(e.target.value || null)}
            >
              <option value="">All Suspects</option>
              {suspectOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameJa} ({s.playableCount})
                </option>
              ))}
            </select>
            <select aria-label="Sort evidence" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="likes">Most Liked</option>
              <option value="timestamp">Timestamped First</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        <div className="op-cartridge-list">
          {filteredItems.length === 0 && (
            <div className="op-empty-state">
              <p>No evidence matched this filter.</p>
              <button
                type="button"
                className="op-btn"
                onClick={() => {
                  setMediaFilter("playable");
                  setSearch("");
                  onSetSuspectFilter(null);
                }}
              >
                RESET FILTERS
              </button>
            </div>
          )}
          {filteredItems.slice(0, 120).map((item) => {
            const active = activeItem?.id === item.id;
            const primarySuspect = suspectMap.get(item.suspects[0]);
            return (
              <button
                key={item.id}
                type="button"
                className={`op-cartridge ${active ? "is-active" : ""}`}
                onClick={() => handleSelectCartridge(item)}
              >
                <span className="op-cart-thumb">
                  <img src={item.thumbnailUrl} alt="" referrerPolicy="no-referrer" loading="lazy" />
                  <span className={`op-cart-badge mono is-${item.mediaKind}`}>
                    {item.mediaKind === "x_video"
                      ? "X-MP4"
                      : item.mediaKind === "photo"
                      ? "IMG"
                      : item.mediaKind === "yt_timestamped"
                      ? "YT-TS"
                      : item.mediaKind === "yt_shorts"
                      ? "SHORT"
                      : "YT"}
                  </span>
                </span>
                <span className="op-cart-body">
                  <span className="op-cart-head">
                    <span className="op-cart-suspect">{primarySuspect?.nameJa || item.authorName}</span>
                    <span className="mono op-cart-likes">{formatNumber(item.likes)}♥</span>
                  </span>
                  <span className="op-cart-text">
                    {item.charges?.[0] ? `【${item.charges[0]}】 ` : ""}
                    {item.previewText.slice(0, 56)}
                  </span>
                  {item.timestamps?.length > 0 && (
                    <span className="op-cart-ts mono">
                      <Icon name="clock" size={10} />
                      {item.timestamps.slice(0, 3).map((t) => t.label).join(" / ")}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </StageCard>

      {/* Right Foreground Plate: Live Monitor Theater */}
      <StageCard
        id="theater-monitor"
        w={740}
        h={478}
        pose={makePose({ x: 1044, y: 270, z: 48, rx: 0, ry: -2.2, rz: 0, s: 1, o: 1 })}
        className="op-plate op-theater-monitor"
        label="Evidence video monitor"
      >
        <CornerAccent color="#f03c2e" size={16} />
        <SkewBand
          code={isXVideo ? "X-CLIP" : isPhoto ? "EXHIBIT" : "YT-MON"}
          tone={isXVideo ? "red" : isPhoto ? "amber" : "ink"}
          right={activeItem ? formatJstShort(activeItem.createdAtJst) : ""}
        >
          <span>
            {isXVideo
              ? "NATIVE X VIDEO PLAYBACK"
              : isPhoto
              ? "PHOTO EXHIBIT VIEWER"
              : "TIMESTAMPED YOUTUBE MONITOR"}
          </span>
        </SkewBand>

        <div className="op-monitor-screen">
          {!activeItem && <div className="op-empty-state">Select an evidence cartridge.</div>}

          {isYouTube && (
            <iframe
              key={`${activeItem.videoId}-${activeStartSec}-${autoplayTick}`}
              src={ytEmbedUrl}
              title={`YouTube evidence ${activeItem.videoId}`}
              className="op-monitor-iframe"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          )}

          {isXVideo && (
            <video
              key={activeItem.videoUrl}
              src={activeItem.videoUrl}
              poster={activeItem.thumbnailUrl}
              controls
              playsInline
              referrerPolicy="no-referrer"
              className="op-monitor-video"
            />
          )}

          {isPhoto && (
            <div className="op-monitor-photo-wrap">
              <img
                src={activeItem.photoUrl}
                alt="Evidence exhibit"
                referrerPolicy="no-referrer"
                className="op-monitor-photo"
              />
            </div>
          )}
        </div>

        {/* Timestamp Jump Rail + External Safe Fallbacks */}
        <div className="op-monitor-bar">
          <div className="op-ts-rail">
            {isYouTube && activeItem.timestamps?.length > 0 ? (
              <>
                <span className="op-ts-label mono">JUMP:</span>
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
            ) : (
              <span className="op-ts-hint mono">
                {isXVideo && activeItem.duration
                  ? `CLIP DURATION: ${activeItem.duration.toFixed(1)}s`
                  : isPhoto
                  ? `PHOTO EXHIBIT (${activeItem.photoCount || 1} FILE)`
                  : "NO EXPLICIT TIMESTAMP — FULL VIDEO"}
              </span>
            )}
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
                <span>YT{activeStartSec > 0 ? ` @ ${formatSecondsLabel(activeStartSec)}` : ""}</span>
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
                <span>X POST</span>
              </a>
            )}
          </div>
        </div>
      </StageCard>

      {/* Right Lower Plate: Active Evidence Context Dossier */}
      <StageCard
        id="theater-context"
        w={740}
        h={244}
        pose={makePose({ x: 1044, y: 655, z: 24, rx: 1, ry: -1.6, rz: 0, s: 1, o: 1 })}
        className="op-plate op-theater-context"
        label="Evidence case context"
      >
        <SkewBand code="REPORT" tone="cyan" right={activeReport ? `@${activeReport.author.screenName}` : ""}>
          <span>CITIZEN ACCUSATION &amp; SUSPECTS</span>
        </SkewBand>
        {activeReport ? (
          <div className="op-ctx-body">
            <div className="op-ctx-main">
              {activeReport.charges?.length > 0 && (
                <div className="op-charge-row">
                  {activeReport.charges.map((ch) => (
                    <span key={ch} className="op-charge-stamp">{ch}</span>
                  ))}
                </div>
              )}
              <p className="op-ctx-text">{activeReport.fullText}</p>
              {activeReport.continuations?.length > 0 && (
                <button
                  type="button"
                  className="op-link-btn mono"
                  onClick={() => onOpenReport(activeReport.id)}
                >
                  <Icon name="thread" size={12} />
                  <span>OPEN FULL THREAD ({activeReport.continuations.length + 1} TWEETS) IN ARCHIVE</span>
                </button>
              )}
            </div>

            <div className="op-ctx-side">
              <div className="op-ctx-metrics mono">
                <span><Icon name="heart" size={11} /> {formatNumber(activeReport.metrics.likes)}</span>
                <span><Icon name="eye" size={12} /> {formatNumber(activeReport.metrics.views)}</span>
              </div>
              <div className="op-ctx-suspects">
                {activeReport.suspects.length === 0 && <span className="op-muted mono">NO NAMED TALENT</span>}
                {activeReport.suspects.map((sid) => {
                  const s = suspectMap.get(sid);
                  if (!s) return null;
                  return (
                    <button
                      key={sid}
                      type="button"
                      className="op-suspect-pill"
                      onClick={() => onSelectSuspect(sid)}
                    >
                      <VtuberAvatar suspect={s} size={28} />
                      <span>{s.nameJa}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="op-empty-state">Select a clip to inspect the accompanying report.</div>
        )}
      </StageCard>
    </>
  );
}
