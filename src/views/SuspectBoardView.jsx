import React, { useEffect, useMemo, useState } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { computeStageLayout } from "../stage/stageLayout.js";
import { makePose } from "../stage/easings.js";
import {
  t,
  talentName,
  divisionName,
  unitName,
  categoryName,
  pickCharges,
  pickReportText,
} from "../i18n/translations.js";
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
  getYouTubeChannelLinkProps,
} from "../components/TacticalPrimitives.jsx";

export function SuspectBoardView({
  data,
  lang,
  selectedSuspectId,
  onSelectSuspect,
  onClearSuspect,
  onPlayEvidence,
  onOpenReport,
}) {
  const { engine, viewport } = useStage();
  const L = computeStageLayout(viewport.w, viewport.h).suspects;
  const s = t(lang);
  const [division, setDivision] = useState("ALL");
  const [sortBy, setSortBy] = useState("reports");
  const [search, setSearch] = useState("");
  const [selectedCharges, setSelectedCharges] = useState([]);
  const [visibleWallCount, setVisibleWallCount] = useState(20);

  // Progressively hydrate remaining portraits after first paint so entrance animation stays smooth
  useEffect(() => {
    let raf = 0;
    const id = window.setTimeout(() => {
      raf = requestAnimationFrame(() => setVisibleWallCount(999));
    }, 120);
    return () => {
      clearTimeout(id);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const divChips = [
    { id: "ALL", label: s.divAll },
    { id: "HOLOLIVE JP", label: s.divJp },
    { id: "ReGLOSS & FLOW GLOW", label: s.divDevis },
    { id: "アソビ☆まわり隊！", label: s.divAsobi },
    { id: "holoAN", label: s.divHoloAn },
    { id: "HOLOLIVE EN", label: s.divEn },
    { id: "HOLOLIVE ID", label: s.divId },
    { id: "SPECIAL", label: s.divStaff },
  ];

  const crimeMap = useMemo(() => new Map(data.crimeCategories.map((c) => [c.id, c])), [data]);
  const suspectMap = useMemo(() => new Map(data.suspects.map((x) => [x.id, x])), [data]);

  const filteredSuspects = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = data.suspects.filter((x) => {
      if (x.reportCount === 0 && !x.officerRole) return false;
      if (division !== "ALL" && x.division !== division) return false;
      if (q) {
        const hay = `${x.nameJa} ${x.nameEn} ${x.unit} ${x.unitEn || ""} ${x.topCharges.map((c) => `${c.label} ${c.labelEn || ""}`).join(" ")}`.toLowerCase();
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
      .filter((r) => r.suspects.includes(activeSuspect.id) && (r.recordKind === "case_report" || r.recordKind === "talent_plea"))
      .sort((a, b) => (b.hasPlayableVideo ? 1 : 0) - (a.hasPlayableVideo ? 1 : 0) || b.metrics.likes - a.metrics.likes);
  }, [activeSuspect, data.reports]);

  const evidenceByReportId = useMemo(() => {
    const m = new Map();
    for (const ev of data.evidenceItems) {
      if (!m.has(ev.reportId)) m.set(ev.reportId, ev);
    }
    return m;
  }, [data.evidenceItems]);

  useEffect(() => {
    if (activeSuspect) {
      engine?.setPosterOverride(activeSuspect.nameEn, activeSuspect.nameJa, activeSuspect.accentColor);
      engine?.spawnPulse(820, 404, activeSuspect.accentColor, 0.9);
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

  useEffect(() => {
    setSelectedCharges([]);
  }, [activeSuspect?.id, lang]);

  const hasSelection = Boolean(activeSuspect);
  const activeCharges = useMemo(() => {
    if (!activeSuspect) return [];
    const map = new Map();
    for (const r of suspectReports) {
      const rCharges = pickCharges(r, lang, activeSuspect.id);
      for (const lbl of rCharges) {
        if (!lbl) continue;
        if (!map.has(lbl)) map.set(lbl, { label: lbl, reportIds: new Set() });
        map.get(lbl).reportIds.add(r.id);
      }
    }
    return [...map.values()]
      .map((entry) => ({ label: entry.label, count: entry.reportIds.size, reportIds: entry.reportIds }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [activeSuspect, suspectReports, lang]);

  const displayedReports = useMemo(() => {
    if (!selectedCharges.length) return suspectReports;
    const allowed = new Set();
    for (const ch of activeCharges) {
      if (selectedCharges.includes(ch.label)) {
        for (const id of ch.reportIds) allowed.add(id);
      }
    }
    return suspectReports.filter((r) => allowed.has(r.id));
  }, [suspectReports, activeCharges, selectedCharges]);

  const toggleCharge = (label) => {
    setSelectedCharges((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
    for (const key of engine?.cards?.keys() || []) {
      if (key.endsWith(":suspect-cases")) {
        engine.impulseCard(key, { z: -12, rx: 1.5, ry: -2.2, rz: 0.3 });
      }
    }
  };

  const ytLinkProps = activeSuspect?.youtubeUrl ? getYouTubeChannelLinkProps(activeSuspect.youtubeUrl) : null;

  return (
    <>
      <StageCard
        id="mugshot-wall"
        w={L.wall.w}
        h={L.wall.h}
        pose={makePose(
          hasSelection
            ? { x: L.wall.x - 60, y: L.wall.y, z: -165, rx: 2, ry: 13, rz: -1.4, s: 0.88, o: 0.48 }
            : { x: L.wall.x, y: L.wall.y, z: 10, rx: 0, ry: 0, rz: 0, s: 1, o: 1 }
        )}
        moveMs={620}
        className={`op-plate op-mugshot-wall ${hasSelection ? "is-recessed" : ""}`}
        onClick={hasSelection ? onClearSuspect : undefined}
        label={s.suspectsBand}
      >
        <SkewBand tone="ink" right={`${filteredSuspects.length}`}>
          <span>{s.suspectsBand}</span>
        </SkewBand>

        <div className="op-wall-toolbar" onClick={(e) => e.stopPropagation()}>
          <div className="op-filter-tabs">
            {divChips.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`op-chip ${division === d.id ? "is-active" : ""}`}
                onClick={() => handleDivisionChange(d.id)}
              >
                {d.label}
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
                placeholder={s.searchTalent}
              />
            </label>
            <select aria-label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="reports">{s.sortReports}</option>
              <option value="likes">{s.sortLikes}</option>
              <option value="clips">{s.sortClips}</option>
            </select>
          </div>
        </div>

        <div className="op-mugshot-grid" onClick={(e) => hasSelection && e.stopPropagation()}>
          {filteredSuspects.slice(0, visibleWallCount).map((x) => {
            const rankIdx = data.suspects.findIndex((y) => y.id === x.id);
            const selected = activeSuspect?.id === x.id;
            return (
              <button
                key={x.id}
                type="button"
                className={`op-mug-card ${selected ? "is-selected" : ""}`}
                style={{ "--accent": x.accentColor }}
                onClick={() => onSelectSuspect(x.id)}
              >
                <span className="op-mug-top">
                  <span className="mono op-mug-rank">#{rankIdx + 1}</span>
                  {x.playableCount > 0 && (
                    <span className="mono op-mug-vid">▶ {x.playableCount}</span>
                  )}
                </span>
                <span className="op-mug-avatar-wrap">
                  <VtuberAvatar suspect={x} size={viewport.compact ? 58 : 72} showRole />
                </span>
                <b className="op-mug-ja">{talentName(x, lang)}</b>
                <div className="op-mug-stats mono">
                  <span><b>{x.reportCount}</b></span>
                  <span className="op-mug-likes">{formatCompact(x.totalLikes)}♥</span>
                </div>
                <SegGauge value={x.reportCount} max={maxReports} tone={rankIdx < 3 ? "red" : "cyan"} height={5} />
              </button>
            );
          })}
        </div>
      </StageCard>

      <StageCard
        id="suspect-dossier"
        w={L.dossier.w}
        h={L.dossier.h}
        pose={makePose(
          hasSelection
            ? { x: L.dossier.x, y: L.dossier.y, z: 58, rx: 0, ry: 2.2, rz: -0.4, s: 1, o: 1 }
            : { x: L.dossier.x - 160, y: L.dossier.y + 46, z: 220, rx: 12, ry: -26, rz: -4, s: 0.86, o: 0 }
        )}
        moveMs={560}
        interactive={hasSelection}
        className="op-plate op-dossier-plate"
        label="Suspect dossier"
      >
        {activeSuspect && (
          <>
            <CornerAccent color={activeSuspect.accentColor} size={20} />
            <div className="op-dossier-bar">
              <button type="button" className="op-btn op-btn-sm" onClick={onClearSuspect}>
                <Icon name="back" size={12} />
                <span>{s.backWall}</span>
              </button>
              <button type="button" className="op-icon-btn" onClick={onClearSuspect} aria-label="Close">
                <Icon name="close" size={14} />
              </button>
            </div>

            <div className="op-dossier-head">
              {ytLinkProps ? (
                <a
                  {...ytLinkProps}
                  className="op-dossier-avatar-link"
                  title={s.openChannel}
                  aria-label={`${talentName(activeSuspect, lang)} — ${s.openChannel}`}
                >
                  <VtuberAvatar suspect={activeSuspect} size={108} showRole className="op-dossier-avatar" />
                  <span className="op-avatar-yt-pip" aria-hidden="true">
                    <Icon name="youtube" size={12} />
                  </span>
                </a>
              ) : (
                <VtuberAvatar suspect={activeSuspect} size={108} showRole className="op-dossier-avatar" />
              )}
              <div className="op-dossier-meta">
                <span className="op-div-tag" style={{ background: activeSuspect.accentColor }}>
                  {divisionName(activeSuspect, lang) === unitName(activeSuspect, lang)
                    ? divisionName(activeSuspect, lang)
                    : `${divisionName(activeSuspect, lang)} · ${unitName(activeSuspect, lang)}`}
                </span>
                {ytLinkProps ? (
                  <a
                    {...ytLinkProps}
                    className="op-dossier-name-link"
                    title={s.openChannel}
                    aria-label={`${talentName(activeSuspect, lang)} — ${s.openChannel}`}
                  >
                    <h2 className="op-dossier-name-ja">{talentName(activeSuspect, lang)}</h2>
                    <span className="op-yt-ext-badge mono" aria-hidden="true">
                      <Icon name="youtube" size={13} />
                      <Icon name="external" size={10} />
                    </span>
                  </a>
                ) : (
                  <h2 className="op-dossier-name-ja">{talentName(activeSuspect, lang)}</h2>
                )}
                <div className="op-dossier-kpis">
                  <BigNum label={s.reportsLabel.toUpperCase()} value={activeSuspect.reportCount} tone="red" size="md" />
                  <BigNum label={s.clipsLabel.toUpperCase()} value={activeSuspect.playableCount} tone="cyan" size="md" />
                  <BigNum label={s.likesLabel.toUpperCase()} value={formatCompact(activeSuspect.totalLikes)} tone="ink" size="md" />
                </div>
              </div>
            </div>

            <div className="op-dossier-scroll">
              <section className="op-dossier-sec">
                <SkewBand
                  tone="red"
                  right={selectedCharges.length > 0 ? `${selectedCharges.length} / ${activeCharges.length}` : `${activeCharges.length}`}
                >
                  <span>{s.chargesBand}</span>
                </SkewBand>
                {activeCharges.length > 0 ? (
                  <div className="op-charge-cloud" role="group" aria-label={s.filterChargesHint}>
                    {activeCharges.map((c) => {
                      const isSelected = selectedCharges.includes(c.label);
                      return (
                        <button
                          key={c.label}
                          type="button"
                          className={`op-charge-stamp op-charge-filter ${isSelected ? "is-selected" : ""}`}
                          aria-pressed={isSelected}
                          onClick={() => toggleCharge(c.label)}
                        >
                          <span>{c.label}</span>
                          {c.count > 1 && <em className="mono">×{c.count}</em>}
                        </button>
                      );
                    })}
                    {selectedCharges.length > 0 && (
                      <button
                        type="button"
                        className="op-chip is-clear"
                        onClick={() => setSelectedCharges([])}
                      >
                        {s.clearCharges} ({selectedCharges.length})
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="op-muted">{s.noCharges}</p>
                )}
              </section>

              <section className="op-dossier-sec">
                <SkewBand tone="ink">
                  <span>{s.typesBand}</span>
                </SkewBand>
                <div className="op-mini-breakdown">
                  {activeSuspect.crimeBreakdown.slice(0, 5).map((b) => {
                    const cat = crimeMap.get(b.id);
                    return (
                      <div key={b.id} className="op-mini-b-row">
                        <span className="op-mini-b-label">{categoryName(cat, lang) || b.id}</span>
                        <SegGauge value={b.count} max={Math.max(1, activeSuspect.reportCount)} tone="cyan" height={8} />
                        <b className="mono">{b.count}</b>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="op-dossier-sec">
                <SkewBand tone="amber">
                  <span>{s.linkedBand}</span>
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
                          <b>{talentName(ac, lang)}</b>
                          <small className="mono">{ac.count}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="op-muted">{s.solo}</p>
                )}
              </section>
            </div>
          </>
        )}
      </StageCard>

      <StageCard
        id="suspect-cases"
        w={L.reports.w}
        h={L.reports.h}
        pose={makePose(
          hasSelection
            ? { x: L.reports.x, y: L.reports.y, z: 76, rx: 0, ry: -2.6, rz: 0.4, s: 1, o: 1 }
            : { x: L.reports.x + 180, y: L.reports.y - 44, z: 240, rx: -10, ry: 28, rz: 4, s: 0.86, o: 0 }
        )}
        moveMs={600}
        moveDelay={45}
        interactive={hasSelection}
        className="op-plate op-dossier-cases"
        label={s.reportsBand}
      >
        {activeSuspect && (
          <>
            <SkewBand
              tone="ink"
              right={
                selectedCharges.length > 0
                  ? `${displayedReports.length} / ${suspectReports.length}`
                  : `${suspectReports.length}`
              }
            >
              <span>{s.reportsBand}</span>
            </SkewBand>
            <div className="op-case-stack-list">
              {displayedReports.map((r) => {
                const ev = evidenceByReportId.get(r.id);
                const rCharges = pickCharges(r, lang, activeSuspect.id);
                const rBody = pickReportText(r, lang).replace(/\s+/g, " ").trim();
                return (
                  <div
                    key={r.id}
                    role="button"
                    tabIndex={0}
                    className="op-case-stack-card"
                    onClick={() => onOpenReport(r.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onOpenReport(r.id);
                      }
                    }}
                  >
                    <div className="op-csc-head">
                      <span className="op-csc-author">
                        <b>@{r.author.screenName}</b>
                      </span>
                      <span className="mono op-csc-stats">
                        {formatJstShort(r.createdAtJst)} · <b>{formatNumber(r.metrics.likes)}♥</b>
                      </span>
                    </div>

                    {rCharges.length > 0 && (
                      <div className="op-charge-row">
                        {rCharges.map((ch) => (
                          <span key={ch} className="op-charge-stamp">{ch}</span>
                        ))}
                      </div>
                    )}

                    <p className="op-csc-text">
                      {`${rBody.slice(0, 220)}${rBody.length > 220 ? "…" : ""}`}
                    </p>

                    <div className="op-csc-actions">
                      {ev && (
                        <button
                          type="button"
                          className="op-btn op-btn-primary op-btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayEvidence(ev.id);
                          }}
                        >
                          <Icon name={ev.mediaKind === "photo" ? "photo" : "play"} size={11} />
                          <span>
                            {ev.mediaKind === "photo"
                              ? s.viewPhoto
                              : ev.timestamps?.[0]
                              ? ev.timestamps[0].label
                              : s.playClip}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="op-btn op-btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenReport(r.id);
                        }}
                      >
                        <span>{s.fileBtn}</span>
                      </button>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="op-btn op-btn-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Icon name="external" size={11} />
                        <span>{s.xPost}</span>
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
