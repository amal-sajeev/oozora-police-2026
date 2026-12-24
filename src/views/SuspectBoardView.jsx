import React, { useEffect, useMemo, useState } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { makePose } from "../stage/easings.js";
import {
  BigNum,
  CornerAccent,
  Icon,
  SegGauge,
  SkewBand,
  VtuberAvatar,
  formatCompact,
  formatJstShort,
  formatNumber,
} from "../components/TacticalPrimitives.jsx";

const DIVISIONS = [
  "ALL",
  "HOLOLIVE JP",
  "ReGLOSS & FLOW GLOW",
  "アソビ☆まわり隊！ & holoAN",
  "HOLOLIVE EN",
  "HOLOLIVE ID",
  "SPECIAL",
];

export function SuspectBoardView({
  data,
  selectedSuspectId,
  onSelectSuspect,
  onClearSuspect,
  onPlayEvidence,
  onOpenReport,
}) {
  const { engine } = useStage();
  const [division, setDivision] = useState("ALL");
  const [sortBy, setSortBy] = useState("reports");
  const [search, setSearch] = useState("");

  const crimeMap = useMemo(() => new Map(data.crimeCategories.map((c) => [c.id, c])), [data]);
  const suspectMap = useMemo(() => new Map(data.suspects.map((s) => [s.id, s])), [data]);

  const filteredSuspects = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = data.suspects.filter((s) => {
      if (s.reportCount === 0 && !s.officerRole) return false;
      if (division !== "ALL" && s.division !== division) return false;
      if (q) {
        const hay = `${s.nameJa} ${s.nameEn} ${s.unit} ${s.topCharges.map((c) => c.label).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "reports") list = [...list].sort((a, b) => b.reportCount - a.reportCount || b.totalLikes - a.totalLikes);
    else if (sortBy === "likes") list = [...list].sort((a, b) => b.totalLikes - a.totalLikes || b.reportCount - a.reportCount);
    else list = [...list].sort((a, b) => b.playableCount - a.playableCount || b.reportCount - a.reportCount);
    return list;
  }, [data, division, sortBy, search]);

  const activeSuspect = selectedSuspectId ? suspectMap.get(selectedSuspectId) || null : null;
  const maxReports = Math.max(1, data.suspects[0]?.reportCount || 1);

  const suspectReports = useMemo(() => {
    if (!activeSuspect) return [];
    return data.reports
      .filter((r) => r.suspects.includes(activeSuspect.id) && r.recordKind !== "stream_room")
      .sort((a, b) => (b.hasPlayableVideo ? 1 : 0) - (a.hasPlayableVideo ? 1 : 0) || b.metrics.likes - a.metrics.likes);
  }, [activeSuspect, data.reports]);

  const evidenceByReportId = useMemo(() => {
    const m = new Map();
    for (const ev of data.evidenceItems) {
      if (!m.has(ev.reportId)) m.set(ev.reportId, ev);
    }
    return m;
  }, [data.evidenceItems]);

  // Update background poster typography when locked onto a suspect!
  useEffect(() => {
    if (activeSuspect) {
      engine?.setPosterOverride(activeSuspect.nameEn, `${activeSuspect.nameJa} ─ 容疑者調書`, activeSuspect.accentColor);
      engine?.spawnPulse(820, 404, activeSuspect.accentColor, 0.9);
      // Fire subtle bank impulse when switching between dossiers
      for (const key of engine?.cards?.keys() || []) {
        if (key.endsWith(":suspect-dossier") || key.endsWith(":suspect-cases")) {
          engine.impulseCard(key, { z: -18, rx: 2.2, ry: -3.2, rz: 0.6 });
        }
      }
    } else {
      engine?.setPosterOverride(null, null, "#38d6ff");
    }
    return () => {
      engine?.setPosterOverride(null, null, "#38d6ff");
    };
  }, [activeSuspect?.id, engine]);

  const handleDivisionChange = (d) => {
    setDivision(d);
    for (const key of engine?.cards?.keys() || []) {
      if (key.endsWith(":mugshot-wall")) {
        engine.impulseCard(key, { z: -14, rx: 1.5, ry: 2.2, rz: -0.3 });
      }
    }
  };

  const hasSelection = Boolean(activeSuspect);

  return (
    <>
      {/* 1. Primary Physical Plate: Mugshot Wall (RECEDES INTO -Z BEHIND DOSSIERS WHEN SELECTED!) */}
      <StageCard
        id="mugshot-wall"
        w={1148}
        h={746}
        pose={makePose(
          hasSelection
            ? { x: 778, y: 404, z: -165, rx: 2, ry: 13, rz: -1.4, s: 0.88, o: 0.48 }
            : { x: 842, y: 404, z: 10, rx: 0, ry: 0, rz: 0, s: 1, o: 1 }
        )}
        moveMs={620}
        className={`op-plate op-mugshot-wall ${hasSelection ? "is-recessed" : ""}`}
        onClick={hasSelection ? onClearSuspect : undefined}
        label="Suspect mugshot wall"
      >
        <SkewBand code="WANTED" tone="ink" right={`${filteredSuspects.length} TALENTS`}>
          <span>SUSPECT MUGSHOT WALL // 容疑者一覧（身長スケール背景）</span>
        </SkewBand>

        <div className="op-wall-toolbar" onClick={(e) => e.stopPropagation()}>
          <div className="op-filter-tabs">
            {DIVISIONS.map((d) => (
              <button
                key={d}
                type="button"
                className={`op-chip ${division === d ? "is-active" : ""}`}
                onClick={() => handleDivisionChange(d)}
              >
                {d === "アソビ☆まわり隊！ & holoAN" ? "ASOBI / holoAN" : d === "ReGLOSS & FLOW GLOW" ? "DEV_IS" : d}
              </button>
            ))}
          </div>
          <div className="op-wall-right">
            <label className="op-search-box op-search-sm">
              <Icon name="search" size={12} />
              <input
                type="search"
                data-search-input="true"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter talent..."
              />
            </label>
            <select aria-label="Sort suspects" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="reports">Most Reports</option>
              <option value="likes">Most Likes</option>
              <option value="clips">Most Clips</option>
            </select>
          </div>
        </div>

        <div className="op-mugshot-grid" onClick={(e) => hasSelection && e.stopPropagation()}>
          {filteredSuspects.map((s) => {
            const rankIdx = data.suspects.findIndex((x) => x.id === s.id);
            const selected = activeSuspect?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                className={`op-mug-card ${selected ? "is-selected" : ""}`}
                style={{ "--accent": s.accentColor }}
                onClick={() => onSelectSuspect(s.id)}
              >
                <span className="op-mug-top">
                  <span className="mono op-mug-rank">#{rankIdx + 1}</span>
                  <span className="op-mug-unit">{s.unit}</span>
                </span>
                <span className="op-mug-avatar-wrap">
                  <VtuberAvatar suspect={s} size={74} showRole />
                </span>
                <b className="op-mug-ja">{s.nameJa}</b>
                <small className="op-mug-en">{s.nameEn}</small>
                <div className="op-mug-stats mono">
                  <span><b>{s.reportCount}</b> CASE</span>
                  <span><b>{s.playableCount}</b> VID</span>
                </div>
                <SegGauge value={s.reportCount} max={maxReports} tone={rankIdx < 3 ? "red" : "cyan"} height={5} />
              </button>
            );
          })}
        </div>
      </StageCard>

      {/* 2. Foreground Plate A: Suspect Rap-Sheet Dossier (FLIES IN FRONT OF RECESSED WALL!) */}
      <StageCard
        id="suspect-dossier"
        w={532}
        h={746}
        pose={makePose(
          hasSelection
            ? { x: 540, y: 404, z: 58, rx: 0, ry: 2.2, rz: -0.4, s: 1, o: 1 }
            : { x: 320, y: 450, z: 220, rx: 12, ry: -26, rz: -4, s: 0.86, o: 0 }
        )}
        moveMs={560}
        interactive={hasSelection}
        className="op-plate op-dossier-plate"
        label="Suspect rap sheet dossier"
      >
        {activeSuspect && (
          <>
            <CornerAccent color={activeSuspect.accentColor} size={20} />
            <div className="op-dossier-bar">
              <button type="button" className="op-btn op-btn-sm" onClick={onClearSuspect}>
                <Icon name="back" size={12} />
                <span>WALL</span>
              </button>
              <span className="mono op-dossier-id">
                CASE-ID // {activeSuspect.id.toUpperCase()}
              </span>
              <button type="button" className="op-icon-btn" onClick={onClearSuspect} aria-label="Close dossier">
                <Icon name="close" size={14} />
              </button>
            </div>

            <div className="op-dossier-head">
              <VtuberAvatar suspect={activeSuspect} size={110} showRole className="op-dossier-avatar" />
              <div className="op-dossier-meta">
                <span className="op-div-tag" style={{ background: activeSuspect.accentColor }}>
                  {activeSuspect.division} · {activeSuspect.unit}
                </span>
                <h2 className="op-dossier-name-ja">{activeSuspect.nameJa}</h2>
                <p className="op-dossier-name-en">{activeSuspect.nameEn}</p>
                <div className="op-dossier-kpis">
                  <BigNum label="CASES" value={activeSuspect.reportCount} tone="red" size="md" />
                  <BigNum label="VIDEO" value={activeSuspect.playableCount} tone="cyan" size="md" />
                  <BigNum label="LIKES" value={formatCompact(activeSuspect.totalLikes)} tone="ink" size="md" />
                </div>
              </div>
            </div>

            <div className="op-dossier-scroll">
              <section className="op-dossier-sec">
                <SkewBand code="CHG" tone="red" right={`${activeSuspect.topCharges.length} RECORDED`}>
                  <span>EXTRACTED CHARGES // 罪状一覧</span>
                </SkewBand>
                {activeSuspect.topCharges.length > 0 ? (
                  <div className="op-charge-cloud">
                    {activeSuspect.topCharges.map((c) => (
                      <span key={c.label} className="op-charge-stamp">
                        {c.label} {c.count > 1 && <em className="mono">×{c.count}</em>}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="op-muted">No structured 罪状 label extracted; check case stack for full text.</p>
                )}
              </section>

              <section className="op-dossier-sec">
                <SkewBand code="CAT" tone="ink">
                  <span>CRIME BREAKDOWN</span>
                </SkewBand>
                <div className="op-mini-breakdown">
                  {activeSuspect.crimeBreakdown.slice(0, 5).map((b) => {
                    const cat = crimeMap.get(b.id);
                    return (
                      <div key={b.id} className="op-mini-b-row">
                        <span className="op-mini-b-label">{cat?.labelJa || b.id}</span>
                        <SegGauge value={b.count} max={Math.max(1, activeSuspect.reportCount)} tone="cyan" height={8} />
                        <b className="mono">{b.count}</b>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="op-dossier-sec">
                <SkewBand code="LINK" tone="amber" right="CLICK TO CROSS-JUMP">
                  <span>CO-ACCUSED ACCOMPLICES // 共犯・関連</span>
                </SkewBand>
                {activeSuspect.accomplices.length > 0 ? (
                  <div className="op-accomplice-grid">
                    {activeSuspect.accomplices.map((ac) => (
                      <button
                        key={ac.id}
                        type="button"
                        className="op-accomplice-chip"
                        onClick={() => onSelectSuspect(ac.id)}
                      >
                        <VtuberAvatar suspect={ac} size={32} />
                        <span>
                          <b>{ac.nameJa}</b>
                          <small className="mono">{ac.count} shared</small>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="op-muted">Solo offender in collected reports.</p>
                )}
              </section>
            </div>
          </>
        )}
      </StageCard>

      {/* 3. Foreground Plate B: Suspect Case & Clip Stack (EVEN CLOSER IN +Z!) */}
      <StageCard
        id="suspect-cases"
        w={588}
        h={746}
        pose={makePose(
          hasSelection
            ? { x: 1122, y: 404, z: 76, rx: 0, ry: -2.6, rz: 0.4, s: 1, o: 1 }
            : { x: 1380, y: 360, z: 240, rx: -10, ry: 28, rz: 4, s: 0.86, o: 0 }
        )}
        moveMs={600}
        moveDelay={45}
        interactive={hasSelection}
        className="op-plate op-dossier-cases"
        label="Suspect case and clip stack"
      >
        {activeSuspect && (
          <>
            <SkewBand code="FILES" tone="ink" right={`${suspectReports.length} REPORTS`}>
              <span>REPORTS &amp; EVIDENCE FOR {activeSuspect.nameEn.toUpperCase()}</span>
            </SkewBand>
            <div className="op-case-stack-list">
              {suspectReports.map((r) => {
                const ev = evidenceByReportId.get(r.id);
                return (
                  <div key={r.id} className="op-case-stack-card">
                    <div className="op-csc-head">
                      <span className="op-csc-author">
                        <b>{r.author.name}</b>
                        <small className="mono">@{r.author.screenName}</small>
                      </span>
                      <span className="mono op-csc-stats">
                        {formatJstShort(r.createdAtJst)} · <b>{formatNumber(r.metrics.likes)}♥</b>
                      </span>
                    </div>

                    {r.charges?.length > 0 && (
                      <div className="op-charge-row">
                        {r.charges.map((ch) => (
                          <span key={ch} className="op-charge-stamp">{ch}</span>
                        ))}
                      </div>
                    )}

                    <p className="op-csc-text">{r.fullText.slice(0, 240)}{r.fullText.length > 240 ? "…" : ""}</p>

                    <div className="op-csc-actions">
                      {ev && (
                        <button
                          type="button"
                          className="op-btn op-btn-primary op-btn-sm"
                          onClick={() => onPlayEvidence(ev.id)}
                        >
                          <Icon name={ev.mediaKind === "photo" ? "photo" : "play"} size={11} />
                          <span>
                            {ev.mediaKind === "x_video"
                              ? "PLAY X CLIP"
                              : ev.mediaKind === "photo"
                              ? "VIEW PHOTO"
                              : ev.timestamps?.[0]
                              ? `PLAY YT @ ${ev.timestamps[0].label}`
                              : "PLAY YOUTUBE"}
                          </span>
                        </button>
                      )}
                      <button type="button" className="op-btn op-btn-sm" onClick={() => onOpenReport(r.id)}>
                        <span>FULL FILE</span>
                      </button>
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="op-btn op-btn-sm">
                        <Icon name="external" size={11} />
                        <span>X</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </StageCard>
    </>
  );
}
