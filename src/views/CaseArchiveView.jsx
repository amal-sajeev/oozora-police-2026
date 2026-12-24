import React, { useMemo, useState } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { makePose } from "../stage/easings.js";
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
  selectedReportId,
  initialCrimeFilter,
  initialDateFilter,
  onSelectReport,
  onSelectSuspect,
  onPlayEvidence,
  onClearExternalFilters,
}) {
  const { engine } = useStage();
  const [scope, setScope] = useState("substantive"); // "substantive" | "all"
  const [search, setSearch] = useState("");
  const [crimeFilter, setCrimeFilter] = useState(initialCrimeFilter || "");
  const [dateFilter, setDateFilter] = useState(initialDateFilter || "");
  const [suspectFilter, setSuspectFilter] = useState("");
  const [mediaOnly, setMediaOnly] = useState("");
  const [sortBy, setSortBy] = useState("likes");
  const [visibleCount, setVisibleCount] = useState(90);

  const suspectMap = useMemo(() => new Map(data.suspects.map((s) => [s.id, s])), [data]);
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
        const hay = `${r.fullText} ${r.author.name} ${r.author.screenName} ${r.charges.join(" ")}`.toLowerCase();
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

  const impulseLedger = () => {
    for (const key of engine?.cards?.keys() || []) {
      if (key.endsWith(":archive-ledger")) {
        engine.impulseCard(key, { z: -14, rx: 1.5, ry: 2.2, rz: -0.3 });
      }
    }
  };

  const handlePickReport = (r) => {
    onSelectReport(r.id);
    for (const key of engine?.cards?.keys() || []) {
      if (key.endsWith(":archive-folder")) {
        engine.impulseCard(key, { z: -20, rx: 2.2, ry: -3.5, rz: 0.5 });
      }
    }
  };

  return (
    <>
      {/* Left Plate: Virtualized-feel Archive Ledger */}
      <StageCard
        id="archive-ledger"
        w={554}
        h={746}
        pose={makePose({ x: 546, y: 404, z: 10, rx: 0, ry: 2.0, rz: 0, s: 1, o: 1 })}
        className="op-plate op-archive-ledger"
        label="Case archive ledger"
      >
        <SkewBand code="LEDGER" tone="ink" right={`${filtered.length} / ${data.kpis.totalReports}`}>
          <span>CASE ARCHIVE // 全通報台帳</span>
        </SkewBand>

        <div className="op-archive-filters">
          <div className="op-filter-row">
            <button
              type="button"
              className={`op-chip ${scope === "substantive" ? "is-active" : ""}`}
              onClick={() => {
                setScope("substantive");
                impulseLedger();
              }}
            >
              CASE REPORTS ({data.kpis.caseReports + data.kpis.talentPleas})
            </button>
            <button
              type="button"
              className={`op-chip ${scope === "all" ? "is-active" : ""}`}
              onClick={() => {
                setScope("all");
                impulseLedger();
              }}
            >
              ALL ({data.kpis.totalReports})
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
                CLEAR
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
              placeholder="Search full report text, charge, @handle..."
            />
          </label>

          <div className="op-archive-selects">
            <select
              aria-label="Filter by crime"
              value={crimeFilter}
              onChange={(e) => {
                setCrimeFilter(e.target.value);
                impulseLedger();
              }}
            >
              <option value="">All Charges</option>
              {data.crimeCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.labelJa}</option>
              ))}
            </select>
            <select aria-label="Filter by suspect" value={suspectFilter} onChange={(e) => setSuspectFilter(e.target.value)}>
              <option value="">All Talents</option>
              {data.suspects.filter((s) => s.reportCount > 0).map((s) => (
                <option key={s.id} value={s.id}>{s.nameJa}</option>
              ))}
            </select>
            <select aria-label="Filter by attachment" value={mediaOnly} onChange={(e) => setMediaOnly(e.target.value)}>
              <option value="">Any Media</option>
              <option value="video">Has Video / YT</option>
              <option value="photo">Has Photo</option>
              <option value="thread">Multi-Tweet Thread</option>
            </select>
            <select aria-label="Sort archive" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="likes">Likes</option>
              <option value="views">Views</option>
              <option value="newest">Newest</option>
              <option value="thread">Threads</option>
            </select>
          </div>

          {dateFilter && (
            <div className="op-date-chip mono">
              <span>DATE FILTER: {dateFilter}</span>
              <button type="button" onClick={() => setDateFilter("")} aria-label="Clear date filter">
                <Icon name="close" size={11} />
              </button>
            </div>
          )}
        </div>

        <div className="op-ledger-list">
          {filtered.slice(0, visibleCount).map((r) => {
            const active = activeReport?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                className={`op-ledger-row ${active ? "is-active" : ""}`}
                onClick={() => handlePickReport(r)}
              >
                <div className="op-lr-head">
                  <span className="op-lr-author">
                    {r.recordKind === "talent_plea" && <span className="op-tag-talent mono">TALENT</span>}
                    <b>{r.author.name}</b>
                  </span>
                  <span className="mono op-lr-meta">
                    {formatJstShort(r.createdAtJst)} · <b>{formatNumber(r.metrics.likes)}♥</b>
                  </span>
                </div>
                <p className="op-lr-text">
                  {r.charges?.[0] && <strong className="op-lr-charge">[{r.charges[0]}] </strong>}
                  {r.fullText.replace(/\s+/g, " ").slice(0, 96)}
                </p>
                <div className="op-lr-badges mono">
                  {r.hasTimestampedYt && <span className="is-ts">YT-TS</span>}
                  {!r.hasTimestampedYt && r.youtubeLinks.length > 0 && <span>YT</span>}
                  {r.videos.length > 0 && <span className="is-vid">MP4</span>}
                  {r.photos.length > 0 && <span>IMG×{r.photos.length}</span>}
                  {r.continuations.length > 0 && <span>THREAD+{r.continuations.length}</span>}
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
              LOAD MORE ({filtered.length - visibleCount} REMAINING)
            </button>
          )}
        </div>
      </StageCard>

      {/* Right Foreground Plate: Interrogation File Folder (調書) */}
      <StageCard
        id="archive-folder"
        w={572}
        h={746}
        pose={makePose({ x: 1126, y: 404, z: 42, rx: 0, ry: -2.2, rz: -0.3, s: 1, o: 1 })}
        className="op-plate op-archive-folder"
        label="Selected case dossier"
      >
        <CornerAccent color="#ffd026" size={18} />
        <SkewBand
          code="FILE"
          tone="amber"
          right={activeReport ? `ID ${activeReport.id.slice(-8)}` : ""}
        >
          <span>INTERROGATION DOSSIER // 調書詳細</span>
        </SkewBand>

        {!activeReport ? (
          <div className="op-empty-state">Select a report from the ledger.</div>
        ) : (
          <div className="op-folder-scroll">
            <div className="op-folder-author">
              <div className="op-fa-left">
                {activeReport.author.avatarUrl && (
                  <img
                    src={activeReport.author.avatarUrl}
                    alt=""
                    className="op-fa-avatar"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div>
                  <b>{activeReport.author.name}</b>
                  <span className="mono">@{activeReport.author.screenName} · {formatJstShort(activeReport.createdAtJst)}</span>
                </div>
              </div>
              <a href={activeReport.url} target="_blank" rel="noopener noreferrer" className="op-btn op-btn-sm">
                <Icon name="external" size={11} />
                <span>X POST</span>
              </a>
            </div>

            <div className="op-folder-metrics mono">
              <span><Icon name="heart" size={11} /> {formatNumber(activeReport.metrics.likes)}</span>
              <span>RP {formatNumber(activeReport.metrics.reposts)}</span>
              <span><Icon name="eye" size={12} /> {formatNumber(activeReport.metrics.views)}</span>
              <span>LANG {activeReport.lang.toUpperCase()}</span>
            </div>

            {activeReport.charges.length > 0 && (
              <div className="op-charge-row">
                {activeReport.charges.map((ch) => (
                  <span key={ch} className="op-charge-stamp">{ch}</span>
                ))}
              </div>
            )}

            <div className="op-folder-text">{activeReport.text}</div>

            {activeReport.continuations.length > 0 && (
              <div className="op-thread-box">
                <div className="op-thread-h mono">
                  <Icon name="thread" size={12} />
                  <span>UNROLLED SELF-THREAD (+{activeReport.continuations.length})</span>
                </div>
                {activeReport.continuations.map((c, idx) => (
                  <div key={c.id} className="op-thread-item">
                    <span className="mono op-thread-idx">{idx + 2}</span>
                    <p>{c.text}</p>
                  </div>
                ))}
              </div>
            )}

            {activeReport.quotedStatus && (
              <div className="op-quoted-box">
                <span className="mono op-quoted-h">QUOTED @{activeReport.quotedStatus.authorScreenName}</span>
                <p>{activeReport.quotedStatus.text}</p>
              </div>
            )}

            {activeEvidence && (
              <div className="op-folder-ev">
                <button
                  type="button"
                  className="op-btn op-btn-primary"
                  onClick={() => onPlayEvidence(activeEvidence.id)}
                >
                  <Icon name={activeEvidence.mediaKind === "photo" ? "photo" : "play"} size={13} />
                  <span>
                    {activeEvidence.mediaKind === "x_video"
                      ? "OPEN X CLIP IN EVIDENCE THEATER"
                      : activeEvidence.mediaKind === "photo"
                      ? "INSPECT PHOTO EXHIBIT"
                      : "OPEN YOUTUBE IN EVIDENCE THEATER"}
                  </span>
                </button>
              </div>
            )}

            {activeReport.photos.length > 0 && (
              <div className="op-folder-photos">
                {activeReport.photos.map((p, i) => (
                  <a key={i} href={p.url} target="_blank" rel="noopener noreferrer">
                    <img src={p.thumbnailUrl || p.url} alt="" referrerPolicy="no-referrer" loading="lazy" />
                  </a>
                ))}
              </div>
            )}

            {activeReport.suspects.length > 0 && (
              <div className="op-folder-sec">
                <span className="op-folder-sec-h mono">TAGGED SUSPECTS</span>
                <div className="op-ctx-suspects">
                  {activeReport.suspects.map((sid) => {
                    const s = suspectMap.get(sid);
                    if (!s) return null;
                    return (
                      <button key={sid} type="button" className="op-suspect-pill" onClick={() => onSelectSuspect(sid)}>
                        <VtuberAvatar suspect={s} size={28} />
                        <span>{s.nameJa}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="op-folder-sec">
              <span className="op-folder-sec-h mono">CLASSIFICATION</span>
              <div className="op-cat-tags">
                {activeReport.crimeCategories.map((cid) => (
                  <span key={cid} className="op-cat-tag mono">
                    {crimeMap.get(cid)?.labelJa || cid}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </StageCard>
    </>
  );
}
