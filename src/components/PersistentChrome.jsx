import React, { useMemo } from "react";
import { StageCard, ROUTES, useStage } from "../stage/StageContext.jsx";
import { computeStageLayout } from "../stage/stageLayout.js";
import { makePose } from "../stage/easings.js";
import { t, talentName } from "../i18n/translations.js";
import { Barcode, Icon, TickRuler, VtuberAvatar, formatNumber } from "./TacticalPrimitives.jsx";

export function CommandMenuCard({ route, onNavigate, data, lang, onToggleLang, theme, onToggleTheme }) {
  const { viewport } = useStage();
  const s = t(lang);
  const isHq = route === "hq";

  const officers = useMemo(() => {
    const list = data?.suspects || [];
    return {
      subaru: list.find((x) => x.id === "oozora_subaru"),
      bae: list.find((x) => x.id === "hakos_baelz"),
    };
  }, [data]);

  const counts = useMemo(() => {
    const k = data?.kpis || {};
    return {
      hq: formatNumber(k.verifiedReports ?? (k.caseReports || 0) + (k.talentPleas || 0)),
      evidence: formatNumber(k.playableVideos || 0),
      suspects: formatNumber(k.accusedSuspects || 0),
      stats: "8",
      archive: formatNumber((k.caseReports || 0) + (k.talentPleas || 0)),
    };
  }, [data]);

  if (viewport.narrow) {
    return (
      <header className="narrow-header">
        <div className="narrow-top-row">
          <div className="narrow-brand">
            <span className="op-badge-mark">OP</span>
            <div>
              <b>{s.brandMain}</b>
              <small className="mono">{s.brandYear}</small>
            </div>
          </div>
          <div className="narrow-top-actions">
            <button
              type="button"
              className="op-theme-pill"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={12} />
              <span>{theme === "dark" ? s.themeLight : s.themeDark}</span>
            </button>
            <button
              type="button"
              className="op-lang-switch"
              onClick={onToggleLang}
              aria-label="Switch language"
            >
              <span className={lang === "en" ? "is-on" : ""}>EN</span>
              <span className={lang === "ja" ? "is-on" : ""}>日本語</span>
            </button>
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
              <span>{s.nav[r.id]}</span>
            </button>
          ))}
        </nav>
      </header>
    );
  }

  const L = computeStageLayout(viewport.w, viewport.h);
  const slot = isHq ? L.chrome.menuHq : L.chrome.menuRail;
  const pose = makePose(
    isHq
      ? { x: slot.x, y: slot.y, z: 42, rx: 0.6, ry: 5.5, rz: -0.6, s: 1, o: 1 }
      : { x: slot.x, y: slot.y, z: 45, rx: 0.4, ry: 4, rz: 0, s: 1, o: 1 }
  );

  return (
    <StageCard
      id="command-menu"
      w={slot.w}
      h={slot.h}
      pose={pose}
      moveMs={680}
      className={`op-plate op-menu-plate ${isHq ? "is-wide" : "is-rail"}`}
      label="Navigation"
    >
      <div className="op-menu-top">
        <div className="op-brand-lockup">
          <span className="op-shield">
            <Icon name="shield" size={isHq ? 22 : 17} />
          </span>
          <div className="op-brand-text">
            <strong>{s.brandMain}</strong>
            <span className="mono">{s.brandYear}</span>
          </div>
        </div>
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
                  <b>{s.nav[item.id]}</b>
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
            <span>{s.officers}</span>
          </div>
          <div className="op-officer-pair">
            {officers.subaru && (
              <div className="op-officer-chip">
                <VtuberAvatar suspect={officers.subaru} size={viewport.compact ? 38 : 46} showRole />
                <div>
                  <b>{talentName(officers.subaru, lang)}</b>
                  <small>{s.chief}</small>
                </div>
              </div>
            )}
            {officers.bae && (
              <div className="op-officer-chip">
                <VtuberAvatar suspect={officers.bae} size={viewport.compact ? 38 : 46} showRole />
                <div>
                  <b>{talentName(officers.bae, lang)}</b>
                  <small>{s.officer}</small>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="op-menu-foot">
        <a
          href={data?.meta?.officialStreamUrl || "https://www.youtube.com/live/Cw94Sr0El3M"}
          target="_blank"
          rel="noopener noreferrer"
          className="op-stream-cta"
        >
          <Icon name="siren" size={14} />
          <span>{isHq ? s.liveFull : s.liveShort}</span>
          <Icon name="external" size={12} />
        </a>
      </div>
    </StageCard>
  );
}

export function BroadcastBadgeCard({ data, route, lang }) {
  const { viewport } = useStage();
  const s = t(lang);
  if (viewport.narrow) return null;

  const isHq = route === "hq";
  const badge = computeStageLayout(viewport.w, viewport.h).hq.badge;
  return (
    <StageCard
      id="broadcast-badge"
      w={badge.w}
      h={badge.h}
      pose={makePose(
        isHq
          ? { x: badge.x, y: badge.y, z: 36, rx: 0, ry: -3, rz: -2.2, s: 1, o: 1 }
          : { x: badge.x, y: -90, z: -120, rx: 14, ry: -8, rz: -4, s: 0.85, o: 0 }
      )}
      moveMs={520}
      interactive={isHq}
      className="op-plate op-badge-card"
      label="Broadcast schedule"
    >
      <div className="op-badge-top">
        <span className="op-live-pill">
          <i className="op-live-dot" />
          {s.dec28}
        </span>
        <span className="op-badge-date mono">2026</span>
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
      </div>
    </StageCard>
  );
}

export function BottomGuideCard({ data, lang, onToggleLang, theme, onToggleTheme }) {
  const { viewport, reducedMotion, setReducedMotion, tiltEnabled, setTiltEnabled } = useStage();
  const s = t(lang);

  if (viewport.narrow) {
    return (
      <footer className="narrow-footer mono">
        <span>{s.brandMain} {s.brandYear}</span>
        <a
          href={data?.meta?.officialStreamUrl || "https://www.youtube.com/live/Cw94Sr0El3M"}
          target="_blank"
          rel="noopener noreferrer"
        >
          {s.liveShort} ↗
        </a>
      </footer>
    );
  }

  const bottomBar = computeStageLayout(viewport.w, viewport.h).chrome.bottomBar;
  return (
    <StageCard
      id="bottom-guide"
      w={bottomBar.w}
      h={bottomBar.h}
      pose={makePose({ x: bottomBar.x, y: bottomBar.y, z: 24, rx: 0, ry: 0, rz: 0, s: 1, o: 1 })}
      className="op-plate op-guide-bar"
      label="Controls and shortcuts"
    >
      <div className="op-guide-hazard" aria-hidden="true" />
      <button
        type="button"
        className="op-lang-switch"
        onClick={onToggleLang}
        aria-label="Switch language"
      >
        <span className={lang === "en" ? "is-on" : ""}>EN</span>
        <span className={lang === "ja" ? "is-on" : ""}>日本語</span>
      </button>

      <button
        type="button"
        className="op-strip-btn op-theme-toggle-btn"
        onClick={onToggleTheme}
        aria-label="Toggle color theme"
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={11} />
        <span>{theme === "dark" ? s.themeDark : s.themeLight}</span>
      </button>

      <div className="op-guide-toggles">
        <button
          type="button"
          className={`op-strip-btn ${tiltEnabled ? "is-on" : ""}`}
          onClick={() => setTiltEnabled(!tiltEnabled)}
        >
          <Icon name="motion" size={11} />
          <span>{s.tilt}: {tiltEnabled ? "ON" : "OFF"}</span>
        </button>
        <button
          type="button"
          className={`op-strip-btn ${reducedMotion ? "is-on" : ""}`}
          onClick={() => setReducedMotion(!reducedMotion)}
        >
          <span>{s.motion}: {reducedMotion ? s.calm : s.full}</span>
        </button>
      </div>

      <div className="op-guide-spacer" />

      <div className="op-guide-keys">
        <kbd>1–5</kbd><span>{s.keysView}</span>
        <kbd>/</kbd><span>{s.keysSearch}</span>
        <kbd>ESC</kbd><span>{s.keysBack}</span>
      </div>
    </StageCard>
  );
}
