import React, { useMemo } from "react";
import { StageCard, ROUTES, useStage } from "../stage/StageContext.jsx";
import { makePose } from "../stage/easings.js";
import { Barcode, Icon, TickRuler, VtuberAvatar, formatCompact, formatNumber } from "./TacticalPrimitives.jsx";

export function CommandMenuCard({ route, onNavigate, data }) {
  const { viewport, reducedMotion, setReducedMotion, tiltEnabled, setTiltEnabled } = useStage();
  const isHq = route === "hq";

  const officers = useMemo(() => {
    const list = data?.suspects || [];
    return {
      subaru: list.find((s) => s.id === "oozora_subaru"),
      bae: list.find((s) => s.id === "hakos_baelz"),
    };
  }, [data]);

  const counts = useMemo(() => {
    const k = data?.kpis || {};
    return {
      hq: formatNumber(k.totalReports || 812),
      evidence: formatNumber(k.playableVideos || 0),
      suspects: formatNumber(k.accusedSuspects || 0),
      stats: "8 CAT",
      archive: formatNumber(k.caseReports || 0),
    };
  }, [data]);

  if (viewport.narrow) {
    return (
      <header className="narrow-header">
        <div className="narrow-brand">
          <span className="op-badge-mark">OP</span>
          <div>
            <b>大空警察2026</b>
            <small>OOZORA POLICE</small>
          </div>
        </div>
        <nav className="narrow-nav" aria-label="Primary">
          {ROUTES.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`narrow-tab ${route === r.id ? "is-active" : ""}`}
              onClick={() => onNavigate(r.id)}
            >
              <span className="mono">{r.num}</span>
              <span>{r.en.split(" ")[0]}</span>
            </button>
          ))}
        </nav>
      </header>
    );
  }

  // Morphs between wide command deck on HQ and compact docked left rail on sub-views!
  const cardW = isHq ? 338 : 226;
  const cardH = isHq ? 746 : 746;
  const pose = makePose(
    isHq
      ? { x: 196, y: 404, z: 42, rx: 0.6, ry: 5.5, rz: -0.6, s: 1, o: 1 }
      : { x: 136, y: 404, z: 45, rx: 0.4, ry: 4, rz: 0, s: 1, o: 1 }
  );

  return (
    <StageCard
      id="command-menu"
      w={cardW}
      h={cardH}
      pose={pose}
      moveMs={680}
      className={`op-plate op-menu-plate ${isHq ? "is-wide" : "is-rail"}`}
      label="Command navigation"
    >
      <div className="op-menu-top">
        <div className="op-brand-lockup">
          <span className="op-shield">
            <Icon name="shield" size={isHq ? 22 : 17} />
          </span>
          <div className="op-brand-text">
            <strong>大空警察2026</strong>
            <span>OOZORA POLICE</span>
          </div>
        </div>
        {isHq && (
          <p className="op-brand-sub">
            2026年 年末恒例タレコミ捜査コンソール — 市民通報 {formatNumber(data?.kpis?.totalReports || 812)} 件収録
          </p>
        )}
      </div>

      <TickRuler count={isHq ? 36 : 24} className="op-menu-ruler" />

      <nav className="op-menu-blades" aria-label="Main views">
        {ROUTES.map((item, idx) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`op-blade ${active ? "is-active" : ""}`}
              style={{ "--idx": idx }}
              aria-current={active ? "page" : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <span className="op-blade-surface">
                <span className="op-blade-num mono">{item.num}</span>
                <span className="op-blade-labels">
                  <b>{item.en}</b>
                  <small>{item.ja}</small>
                </span>
                {isHq && <span className="op-blade-count mono">{counts[item.id]}</span>}
              </span>
            </button>
          );
        })}
      </nav>

      {isHq && (
        <div className="op-menu-officers">
          <div className="op-menu-sec-h">
            <span>OFFICERS ON DUTY</span>
            <span className="mono">2026</span>
          </div>
          <div className="op-officer-pair">
            {officers.subaru && (
              <div className="op-officer-chip">
                <VtuberAvatar suspect={officers.subaru} size={44} showRole />
                <div>
                  <b>大空スバル</b>
                  <small>CHIEF / 署長</small>
                </div>
              </div>
            )}
            {officers.bae && (
              <div className="op-officer-chip">
                <VtuberAvatar suspect={officers.bae} size={44} showRole />
                <div>
                  <b>ハコス・ベールズ</b>
                  <small>OFFICER / 警官</small>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!isHq && (
        <div className="op-rail-stats">
          <div className="op-rail-stat-row">
            <span>REPORTS</span>
            <b className="mono">{formatNumber(data?.kpis?.totalReports)}</b>
          </div>
          <div className="op-rail-stat-row">
            <span>CLIPS / YT</span>
            <b className="mono">{formatNumber(data?.kpis?.playableVideos)}</b>
          </div>
          <div className="op-rail-stat-row">
            <span>SUSPECTS</span>
            <b className="mono">{formatNumber(data?.kpis?.accusedSuspects)}</b>
          </div>
        </div>
      )}

      <div className="op-menu-controls">
        <button
          type="button"
          className={`op-toggle-btn ${tiltEnabled ? "is-on" : ""}`}
          onClick={() => setTiltEnabled(!tiltEnabled)}
          title="Toggle 3D pointer tilt"
        >
          <Icon name="motion" size={12} />
          <span>{isHq ? `3D TILT: ${tiltEnabled ? "ON" : "OFF"}` : `TILT ${tiltEnabled ? "ON" : "OFF"}`}</span>
        </button>
        <button
          type="button"
          className={`op-toggle-btn ${reducedMotion ? "is-on" : ""}`}
          onClick={() => setReducedMotion(!reducedMotion)}
          title="Toggle reduced motion mode"
        >
          <span>{isHq ? `MOTION: ${reducedMotion ? "CALM" : "FULL"}` : reducedMotion ? "CALM" : "FULL"}</span>
        </button>
      </div>

      <div className="op-menu-foot">
        <a
          href={data?.meta?.officialStreamUrl || "https://www.youtube.com/live/Cw94Sr0El3M"}
          target="_blank"
          rel="noopener noreferrer"
          className="op-stream-cta"
        >
          <Icon name="siren" size={14} />
          <span>{isHq ? "LIVE FRAME 12/28 21:00 JST" : "12/28 LIVE"}</span>
          <Icon name="external" size={12} />
        </a>
        {isHq && (
          <div className="op-menu-meta mono">
            <span>VIEWS {formatCompact(data?.kpis?.totalViews)}</span>
            <span>LIKES {formatNumber(data?.kpis?.totalLikes)}</span>
          </div>
        )}
      </div>
    </StageCard>
  );
}

export function BroadcastBadgeCard({ data, route }) {
  const { viewport } = useStage();
  if (viewport.narrow) return null;

  const isHq = route === "hq";
  const k = data?.kpis || {};
  return (
    <StageCard
      id="broadcast-badge"
      w={328}
      h={106}
      pose={makePose(
        isHq
          ? { x: 1252, y: 66, z: 36, rx: 0, ry: -3, rz: -2.2, s: 1, o: 1 }
          : { x: 1252, y: -90, z: -120, rx: 14, ry: -8, rz: -4, s: 0.85, o: 0 }
      )}
      moveMs={520}
      interactive={isHq}
      className="op-plate op-badge-card"
      label="Broadcast schedule badge"
    >
      <div className="op-badge-top">
        <span className="op-live-pill">
          <i className="op-live-dot" />
          BROADCAST
        </span>
        <span className="op-badge-date mono">2026 / 12 / 28 MON</span>
      </div>
      <div className="op-badge-main">
        <strong className="mono">21:00 JST</strong>
        <a
          href={data?.meta?.officialStreamUrl || "https://www.youtube.com/live/Cw94Sr0El3M"}
          target="_blank"
          rel="noopener noreferrer"
          className="op-badge-link"
        >
          <span>Subaru Ch.</span>
          <Icon name="external" size={11} />
        </a>
      </div>
      <div className="op-badge-foot">
        <Barcode text="OP-2026-1228" height={13} />
        <span className="mono op-badge-counts">
          <b>{formatNumber(k.caseReports || 0)}</b> CASES / <b>{formatNumber(k.playableVideos || 0)}</b> VID
        </span>
      </div>
    </StageCard>
  );
}

export function BottomGuideCard({ data, onOpenReport }) {
  const { viewport } = useStage();
  const topTicker = useMemo(() => {
    const reps = (data?.reports || []).filter((r) => r.recordKind !== "stream_room").slice(0, 6);
    if (!reps.length) return "OOZORA POLICE 2026 — CITIZEN TIP-OFF ARCHIVE READY";
    return reps
      .map((r) => `[${r.metrics.likes}♥] ${r.author.name}: ${r.charges[0] || r.fullText.replace(/\s+/g, " ").slice(0, 34)}`)
      .join("   ///   ");
  }, [data]);

  if (viewport.narrow) {
    return (
      <footer className="narrow-footer mono">
        <span>大空警察2026 // {formatNumber(data?.kpis?.totalReports || 0)} REPORTS</span>
        <a
          href={data?.meta?.officialStreamUrl || "https://www.youtube.com/live/Cw94Sr0El3M"}
          target="_blank"
          rel="noopener noreferrer"
        >
          12/28 21:00 JST ↗
        </a>
      </footer>
    );
  }

  return (
    <StageCard
      id="bottom-guide"
      w={1396}
      h={36}
      pose={makePose({ x: 720, y: 822, z: 24, rx: 0, ry: 0, rz: 0, s: 1, o: 1 })}
      className="op-plate op-guide-bar"
      label="Status ticker and keyboard shortcuts"
    >
      <div className="op-guide-hazard" aria-hidden="true" />
      <span className="op-guide-tag mono">OP-2026</span>
      <div className="op-guide-ticker-wrap" onClick={() => onOpenReport?.(data?.reports?.[0]?.id)}>
        <div className="op-guide-ticker mono">{topTicker}</div>
      </div>
      <div className="op-guide-keys">
        <kbd>1–5</kbd><span>VIEW</span>
        <kbd>/</kbd><span>SEARCH</span>
        <kbd>ESC</kbd><span>BACK</span>
      </div>
    </StageCard>
  );
}
