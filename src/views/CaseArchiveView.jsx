import React, { useEffect, useMemo, useRef, useState } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { computeStageLayout } from "../stage/stageLayout.js";
import { makePose } from "../stage/easings.js";
import {
  t,
  talentName,
  categoryName,
  pickCharges,
  pickReportHeadline,
  pickReportText,
  pickQuotedText,
  isMostlyLatin,
} from "../i18n/translations.js";
import {
  CornerAccent,
  Icon,
  SkewBand,
  VtuberAvatar,
  formatJstShort,
  formatNumber,
} from "../components/TacticalPrimitives.jsx";

export function CaseArchiveView({
  data,
  lang,
  selectedReportId,
  initialCrimeFilter,
  initialDateFilter,
  onSelectReport,
  onSelectSuspect,
  onPlayEvidence,
  onClearExternalFilters,
}) {
  const { engine, viewport } = useStage();
  const L = computeStageLayout(viewport.w, viewport.h).archive;
  const s = t(lang);
  const [listCollapsed, setListCollapsed] = useState(false);
  const listStartRef = useRef(null);
  const contentRef = useRef(null);
  const [scope, setScope] = useState("substantive");
  const [search, setSearch] = useState("");
  const [crimeFilter, setCrimeFilter] = useState(initialCrimeFilter || "");
  const [dateFilter, setDateFilter] = useState(initialDateFilter || "");

  useEffect(() => {
    setCrimeFilter(initialCrimeFilter || "");
  }, [initialCrimeFilter]);

  useEffect(() => {
    setDateFilter(initialDateFilter || "");
  }, [initialDateFilter]);
  const [suspectFilter, setSuspectFilter] = useState("");
  const [mediaOnly, setMediaOnly] = useState("");
  const [sortBy, setSortBy] = useState("likes");
  const [visibleCount, setVisibleCount] = useState(40);
  const [showOriginal, setShowOriginal] = useState(false);

  const suspectMap = useMemo(() => new Map(data.suspects.map((x) => [x.id, x])), [data]);
  const crimeMap = useMemo(() => new Map(data.crimeCategories.map((c) => [c.id, c])), [data]);
  const evidenceByReport = useMemo(() => {
    const m = new Map();
    for (const ev of data.evidenceItems) {
      if (!m.has(ev.reportId)) m.set(ev.reportId, ev);
    }
    return m;
  }, [data.evidenceItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = data.reports.filter((r) => {
      if (scope === "substantive" && (r.recordKind === "stream_room" || r.recordKind === "unrelated")) return false;
      if (crimeFilter && !r.crimeCategories.includes(crimeFilter)) return false;
      if (dateFilter && r.dateKey !== dateFilter) return false;
      if (suspectFilter && !r.suspects.includes(suspectFilter)) return false;
      if (mediaOnly === "video" && !r.hasPlayableVideo) return false;
      if (mediaOnly === "photo" && r.photos.length === 0) return false;
      if (mediaOnly === "thread" && r.continuations.length === 0) return false;
      if (q) {
        const hay = `${r.fullText} ${r.fullTextEn || ""} ${r.summaryEn || ""} ${r.author.name} ${r.author.screenName} ${r.charges.join(" ")} ${(r.chargesEn || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "likes") list = [...list].sort((a, b) => b.metrics.likes - a.metrics.likes);
    else if (sortBy === "views") list = [...list].sort((a, b) => (b.metrics.views || 0) - (a.metrics.views || 0));
    else if (sortBy === "newest") list = [...list].sort((a, b) => b.createdTs - a.createdTs);
    else list = [...list].sort((a, b) => b.continuations.length - a.continuations.length || b.metrics.likes - a.metrics.likes);
    return list;
  }, [data.reports, scope, crimeFilter, dateFilter, suspectFilter, mediaOnly, search, sortBy]);

  const activeReport = useMemo(() => {
    if (selectedReportId) {
      const exact = data.reports.find((r) => r.id === selectedReportId);
      if (exact) return exact;
    }
    return filtered[0] || null;
  }, [selectedReportId, data.reports, filtered]);

  const activeEvidence = activeReport ? evidenceByReport.get(activeReport.id) : null;
  const activeCharges = activeReport ? pickCharges(activeReport, lang) : [];
  const activeIsJp = activeReport ? !isMostlyLatin(activeReport.fullText) : false;

  useEffect(() => {
    if (viewport.narrow && selectedReportId) setListCollapsed(true);
  }, [selectedReportId, viewport.narrow]);

  useEffect(() => {
    if (!viewport.narrow || !listCollapsed) return;
    const frame = window.requestAnimationFrame(() => {
      contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [listCollapsed, activeReport?.id, viewport.narrow]);

  const showCaseList = () => {
    setListCollapsed(false);
    window.requestAnimationFrame(() => {
      listStartRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const impulseLedger = () => {
    for (const key of engine?.cards?.keys() || []) {
      if (key.endsWith(":archive-ledger")) {
        engine.impulseCard(key, { z: -14, rx: 1.5, ry: 2.2, rz: -0.3 });
      }
    }
  };

  const handlePickReport = (r) => {
    onSelectReport(r.id);
    if (viewport.narrow) setListCollapsed(true);
    setShowOriginal(false);
    for (const key of engine?.cards?.keys() || []) {
      if (key.endsWith(":archive-folder")) {
        engine.impulseCard(key, { z: -20, rx: 2.2, ry: -3.5, rz: 0.5 });
      }
    }
  };

  return (
    <>
      <StageCard
        id="archive-ledger"
        w={L.ledger.w}
        h={L.ledger.h}
        pose={makePose({ x: L.ledger.x, y: L.ledger.y, z: 10, rx: 0, ry: 2.0, rz: 0, s: 1, o: 1 })}
        className={`op-plate op-archive-ledger ${listCollapsed ? "is-list-collapsed" : ""}`}
        label={s.archiveBand}
      >
        <SkewBand tone="ink" right={`${filtered.length} / ${data.kpis.totalReports}`}>
          <span>{s.archiveBand}</span>
        </SkewBand>

        <div className="op-archive-filters" ref={listStartRef}>
          <div className="op-filter-row">
            <button
              type="button"
              className={`op-chip ${scope === "substantive" ? "is-active" : ""}`}
              onClick={() => {
                setScope("substantive");
                impulseLedger();
              }}
            >
              {s.scopeCases} ({data.kpis.caseReports + data.kpis.talentPleas})
            </button>
            <button
              type="button"
              className={`op-chip ${scope === "all" ? "is-active" : ""}`}
              onClick={() => {
                setScope("all");
                impulseLedger();
              }}
            >
              {s.scopeAll} ({data.kpis.totalReports})
            </button>
            {(crimeFilter || dateFilter || suspectFilter || mediaOnly || search) && (
              <button
                type="button"
                className="op-chip is-clear"
                onClick={() => {
                  setCrimeFilter("");
                  setDateFilter("");
                  setSuspectFilter("");
                  setMediaOnly("");
                  setSearch("");
                  onClearExternalFilters?.();
                }}
              >
                {s.clear}
              </button>
            )}
          </div>

          <label className="op-search-box">
            <Icon name="search" size={13} />
            <input
              type="search"
              data-search-input="true"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={s.searchArchive}
            />
          </label>

          <div className="op-archive-selects">
            <select
              aria-label={s.allCharges}
              value={crimeFilter}
              onChange={(e) => {
                setCrimeFilter(e.target.value);
                impulseLedger();
              }}
            >
              <option value="">{s.allCharges}</option>
              {data.crimeCategories.map((c) => (
                <option key={c.id} value={c.id}>{categoryName(c, lang)}</option>
              ))}
            </select>
            <select aria-label={s.allSuspects} value={suspectFilter} onChange={(e) => setSuspectFilter(e.target.value)}>
              <option value="">{s.allSuspects}</option>
              {data.suspects.filter((x) => x.reportCount > 0).map((x) => (
                <option key={x.id} value={x.id}>{talentName(x, lang)}</option>
              ))}
            </select>
            <select aria-label={s.anyMedia} value={mediaOnly} onChange={(e) => setMediaOnly(e.target.value)}>
              <option value="">{s.anyMedia}</option>
              <option value="video">{s.hasVideo}</option>
              <option value="photo">{s.hasPhoto}</option>
              <option value="thread">{s.hasThread}</option>
            </select>
            <select aria-label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="likes">{s.sortLikes}</option>
              <option value="views">{s.sortViews}</option>
              <option value="newest">{s.sortNewest}</option>
              <option value="thread">{s.sortThreads}</option>
            </select>
          </div>

          {dateFilter && (
            <div className="op-date-chip mono">
              <span>{dateFilter}</span>
              <button type="button" onClick={() => setDateFilter("")} aria-label="Clear date">
                <Icon name="close" size={11} />
              </button>
            </div>
          )}
        </div>

        <div className="op-ledger-list">
          {filtered.slice(0, visibleCount).map((r) => {
            const active = activeReport?.id === r.id;
            const rCharge = pickCharges(r, lang)[0];
            return (
              <button
                key={r.id}
                type="button"
                className={`op-ledger-row ${active ? "is-active" : ""}`}
                onClick={() => handlePickReport(r)}
              >
                <div className="op-lr-head">
                  <span className="op-lr-author">
                    {r.recordKind === "talent_plea" && <span className="op-tag-talent mono">{s.talentTag}</span>}
                    {(r.recordKind === "stream_room" || r.recordKind === "unrelated") && (
                      <span className="op-tag-filtered mono">{s.filteredTag}</span>
                    )}
                    <b className="mono">@{r.author.screenName}</b>
                  </span>
                  <span className="mono op-lr-meta">
                    {formatJstShort(r.createdAtJst)} · <b>{formatNumber(r.metrics.likes)}♥</b>
                  </span>
                </div>
                <p className="op-lr-text">
                  {rCharge && <strong className="op-lr-charge">{rCharge} — </strong>}
                  {pickReportHeadline(r, lang).slice(0, 90)}
                </p>
                <div className="op-lr-badges mono">
                  {data.meta?.editionId === "all" && r.editionLabel && (
                    <span className="is-ed">{r.editionLabel}</span>
                  )}
                  {r.hasTimestampedYt && <span className="is-ts">TIMED</span>}
                  {!r.hasTimestampedYt && r.youtubeLinks.length > 0 && <span>YT</span>}
                  {r.videos.length > 0 && <span className="is-vid">MP4</span>}
                  {r.photos.length > 0 && <span>IMG×{r.photos.length}</span>}
                  {r.continuations.length > 0 && <span>+{r.continuations.length}</span>}
                </div>
              </button>
            );
          })}
          {filtered.length > visibleCount && (
            <button
              type="button"
              className="op-btn op-load-more"
              onClick={() => setVisibleCount((c) => c + 120)}
            >
              {s.loadMore} ({filtered.length - visibleCount} {s.remaining})
            </button>
          )}
        </div>
      </StageCard>

      <StageCard
        id="archive-folder"
        w={L.folder.w}
        h={L.folder.h}
        pose={makePose({ x: L.folder.x, y: L.folder.y, z: 42, rx: 0, ry: -2.2, rz: -0.3, s: 1, o: 1 })}
        className="op-plate op-archive-folder"
        label={s.caseFileBand}
      >
        <CornerAccent color="#ffd026" size={18} />
        <SkewBand tone="amber">
          <span>{s.caseFileBand}</span>
        </SkewBand>

        {listCollapsed && (
          <button type="button" className="op-btn op-mobile-list-toggle" onClick={showCaseList}>
            {s.showCaseList}
          </button>
        )}

        {!activeReport ? (
          <div className="op-empty-state">{s.emptySelect}</div>
        ) : (
          <div className="op-folder-scroll op-mobile-content-target" ref={contentRef}>
            <div className="op-folder-author">
              <div className="op-fa-left">
                {activeReport.author.avatarUrl && (
                  <img
                    src={activeReport.author.avatarUrl}
                    alt=""
                    className="op-fa-avatar"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div>
                  <b>{activeReport.author.name}</b>
                  <span className="mono">@{activeReport.author.screenName} · {formatJstShort(activeReport.createdAtJst)}</span>
                </div>
              </div>
              <div className="op-folder-header-actions">
                {lang === "en" && activeIsJp && (
                  <button
                    type="button"
                    className={`op-btn op-btn-sm ${showOriginal ? "is-toggled" : ""}`}
                    onClick={() => setShowOriginal((v) => !v)}
                  >
                    <span>{showOriginal ? s.hideOriginal : s.showOriginal}</span>
                  </button>
                )}
                <a href={activeReport.url} target="_blank" rel="noopener noreferrer" className="op-btn op-btn-sm">
                  <Icon name="external" size={11} />
                  <span>{s.xPost}</span>
                </a>
              </div>
            </div>

            <div className="op-folder-metrics mono">
              <span><Icon name="heart" size={11} /> {formatNumber(activeReport.metrics.likes)}</span>
              <span>RP {formatNumber(activeReport.metrics.reposts)}</span>
              <span><Icon name="eye" size={12} /> {formatNumber(activeReport.metrics.views)}</span>
              <span>{activeReport.lang.toUpperCase()}</span>
            </div>

            {(activeReport.recordKind === "stream_room" || activeReport.recordKind === "unrelated") && (
              <div className="op-filtered-note mono">
                <span className="op-tag-filtered">{s.filteredTag}</span>
                <span>{activeReport.classificationReason || activeReport.recordKind}</span>
              </div>
            )}

            {activeCharges.length > 0 && (
              <div className="op-charge-row">
                {activeCharges.map((ch) => (
                  <span key={ch} className="op-charge-stamp">{ch}</span>
                ))}
              </div>
            )}

            <div className="op-folder-text">
              {showOriginal || lang === "ja" ? activeReport.text : pickReportText(activeReport, lang)}
            </div>

            {activeReport.continuations.length > 0 && (
              <div className="op-thread-box">
                <div className="op-thread-h mono">
                  <Icon name="thread" size={12} />
                  <span>{s.threadHead} (+{activeReport.continuations.length})</span>
                </div>
                {activeReport.continuations.map((c, idx) => (
                  <div key={c.id} className="op-thread-item">
                    <span className="mono op-thread-idx">{idx + 2}</span>
                    <p>{showOriginal || lang === "ja" ? c.text : c.textEn || c.text}</p>
                  </div>
                ))}
              </div>
            )}

            {activeReport.quotedStatus && (
              <div className="op-quoted-box">
                <span className="mono op-quoted-h">{s.quoted} @{activeReport.quotedStatus.authorScreenName}</span>
                <p>
                  {showOriginal || lang === "ja"
                    ? activeReport.quotedStatus.text
                    : pickQuotedText(activeReport.quotedStatus, lang)}
                </p>
              </div>
            )}

            {activeEvidence && activeEvidence.mediaKind !== "photo" ? (
              <button
                type="button"
                className="op-folder-preview"
                onClick={() => onPlayEvidence(activeEvidence.id)}
              >
                <img
                  src={activeEvidence.thumbnailUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                />
                <span className="op-fp-meta mono">
                  <span>
                    {activeEvidence.mediaKind === "x_video"
                      ? "X MP4"
                      : activeEvidence.mediaKind === "yt_shorts"
                      ? "SHORTS"
                      : activeEvidence.mediaKind === "yt_timestamped"
                      ? "TIMED YT"
                      : "YOUTUBE"}
                  </span>
                  {activeEvidence.timestamps?.[0] ? (
                    <span>{activeEvidence.timestamps[0].label}</span>
                  ) : activeEvidence.duration ? (
                    <span>{activeEvidence.duration.toFixed(1)}s</span>
                  ) : null}
                </span>
                <span className="op-fp-play" aria-hidden="true">
                  <Icon name="play" size={24} />
                </span>
                <span className="op-fp-cta">
                  <Icon name="play" size={12} />
                  <span>{s.openTheater}</span>
                </span>
              </button>
            ) : activeEvidence ? (
              <div className="op-folder-ev">
                <button
                  type="button"
                  className="op-btn op-btn-primary"
                  onClick={() => onPlayEvidence(activeEvidence.id)}
                >
                  <Icon name="photo" size={13} />
                  <span>{s.openTheater}</span>
                </button>
              </div>
            ) : null}

            {activeReport.photos.length > 0 && (
              <div className="op-folder-photos">
                {activeReport.photos.map((p, i) => (
                  <a key={i} href={p.url} target="_blank" rel="noopener noreferrer">
                    <img src={p.thumbnailUrl || p.url} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
                  </a>
                ))}
              </div>
            )}

            {activeReport.suspects.length > 0 && (
              <div className="op-ctx-suspects">
                {activeReport.suspects.map((sid) => {
                  const x = suspectMap.get(sid);
                  if (!x) return null;
                  return (
                    <button key={sid} type="button" className="op-suspect-pill" onClick={() => onSelectSuspect(sid)}>
                      <VtuberAvatar suspect={x} size={28} />
                      <span>{talentName(x, lang)}</span>
                    </button>
                  );
                })}
              </div>
            )}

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

            <div className="op-cat-tags">
              {activeReport.crimeCategories.map((cid) => (
                <span key={cid} className="op-cat-tag mono">
                  {categoryName(crimeMap.get(cid), lang) || cid}
                </span>
              ))}
            </div>
          </div>
        )}
      </StageCard>
    </>
  );
}
