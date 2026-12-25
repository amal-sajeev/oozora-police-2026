import React, { useMemo } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { computeStageLayout } from "../stage/stageLayout.js";
import { makePose } from "../stage/easings.js";
import { t, categoryName, divisionName, pickReportHeadline } from "../i18n/translations.js";
import {
  CornerAccent,
  Icon,
  SegGauge,
  SkewBand,
  formatCompact,
  formatNumber,
} from "../components/TacticalPrimitives.jsx";

export function CrimeStatsView({ data, lang, theme, onFilterCrime, onOpenReport, onOpenDateArchive }) {
  const { viewport } = useStage();
  const L = computeStageLayout(viewport.w, viewport.h).stats;
  const s = t(lang);
  const maxCrime = Math.max(1, ...data.crimeCategories.map((c) => c.count));
  const maxDiv = Math.max(1, ...data.divisions.map((d) => d.reports));
  const maxHour = Math.max(1, ...data.hourlyJst);
  const maxLang = Math.max(1, ...data.languages.map((l) => l.count));

  const viralReports = useMemo(
    () => data.reports.filter((r) => r.recordKind === "case_report" || r.recordKind === "talent_plea").slice(0, 8),
    [data]
  );

  const maxDaily = Math.max(1, ...data.dailyTimeline.map((d) => d.total));

  return (
    <>
      <StageCard
        id="stats-crimes"
        w={L.crimes.w}
        h={L.crimes.h}
        pose={makePose({ x: L.crimes.x, y: L.crimes.y, z: 18, rx: 0, ry: 2.2, rz: -0.4, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label={s.statsCharges}
      >
        <CornerAccent color="#f03c2e" size={16} />
        <SkewBand tone="red">
          <span>{s.statsCharges}</span>
        </SkewBand>
        <div className="op-stats-bars">
          {data.crimeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="op-stats-row"
              onClick={() => onFilterCrime(cat.id)}
            >
              <span className="op-stats-row-name">
                <b>{categoryName(cat, lang)}</b>
              </span>
              <span className="op-stats-row-meter">
                <SegGauge
                  value={cat.count}
                  max={maxCrime}
                  tone={cat.id === "assault" ? "red" : cat.id === "other" ? "ink" : "cyan"}
                  height={11}
                  label={categoryName(cat, lang)}
                />
              </span>
              <span className="mono op-stats-row-val">{cat.count}</span>
            </button>
          ))}
        </div>
      </StageCard>

      <StageCard
        id="stats-divisions"
        w={L.divisions.w}
        h={L.divisions.h}
        pose={makePose({ x: L.divisions.x, y: L.divisions.y, z: 28, rx: 0, ry: -2.2, rz: 0.4, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label={s.statsDivisions}
      >
        <SkewBand tone="ink">
          <span>{s.statsDivisions}</span>
        </SkewBand>
        <div className="op-div-matrix">
          {data.divisions.map((div) => (
            <div key={div.division} className="op-div-row">
              <div className="op-div-row-head">
                <b>{divisionName(div, lang)}</b>
                <span className="mono op-div-nums">
                  {div.suspects} · {div.clips} {s.clipShort} · {formatCompact(div.likes)}♥
                </span>
              </div>
              <div className="op-div-row-bar">
                <SegGauge value={div.reports} max={maxDiv} tone="amber" height={12} label={divisionName(div, lang)} />
                <strong className="mono">{div.reports}</strong>
              </div>
            </div>
          ))}
        </div>
      </StageCard>

      <StageCard
        id="stats-time"
        w={L.time.w}
        h={L.time.h}
        pose={makePose({ x: L.time.x, y: L.time.y, z: 22, rx: 0.8, ry: 1.8, rz: 0.3, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label={s.statsActivity}
      >
        <SkewBand tone="amber" right="JST">
          <span>{s.statsActivity}</span>
        </SkewBand>

        <div className="op-time-sec">
          <div className="op-time-label mono">{s.hourlyLabel}</div>
          <div className="op-hour-grid">
            {data.hourlyJst.map((cnt, hr) => {
              const intensity = cnt / maxHour;
              return (
                <div
                  key={hr}
                  className="op-hour-cell"
                  style={
                    theme === "dark"
                      ? {
                          background: `rgba(34, 229, 255, ${(0.08 + intensity * 0.78).toFixed(2)})`,
                          color: intensity > 0.5 ? "#040a12" : "#e8f5ff",
                        }
                      : {
                          background: `rgba(15, 23, 30, ${(0.06 + intensity * 0.88).toFixed(2)})`,
                          color: intensity > 0.48 ? "#f8fafc" : "#0f171e",
                        }
                  }
                  title={`${String(hr).padStart(2, "0")}:00 JST — ${cnt}`}
                >
                  <span className="mono op-hr-num">{String(hr).padStart(2, "0")}</span>
                  <b className="mono op-hr-val">{cnt}</b>
                </div>
              );
            })}
          </div>
        </div>

        <div className="op-time-sec">
          <div className="op-time-label mono">{s.dailyLabel}</div>
          <div className="op-wave-bars op-wave-compact">
            {data.dailyTimeline.map((day) => {
              const hPct = Math.max(6, Math.round((day.total / maxDaily) * 100));
              return (
                <button
                  key={day.date}
                  type="button"
                  className={`op-wave-col ${day.annotation ? "is-peak" : ""}`}
                  onClick={() => onOpenDateArchive(day.date)}
                  title={`${day.date}: ${day.total}`}
                >
                  <span className="op-wave-bar-track">
                    <span className="op-wave-bar-fill" style={{ height: `${hPct}%` }} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </StageCard>

      <StageCard
        id="stats-viral"
        w={L.viral.w}
        h={L.viral.h}
        pose={makePose({ x: L.viral.x, y: L.viral.y, z: 34, rx: 0.6, ry: -2.0, rz: -0.4, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label={s.statsTop}
      >
        <SkewBand tone="cyan">
          <span>{s.statsTop}</span>
        </SkewBand>

        <div className="op-lang-strip">
          {data.languages.slice(0, 6).map((l) => (
            <div key={l.code} className="op-lang-pill">
              <span className="mono">{l.code.toUpperCase()}</span>
              <b className="mono">{l.count}</b>
              <span className="op-lang-bar">
                <i style={{ width: `${Math.max(8, (l.count / maxLang) * 100)}%` }} />
              </span>
            </div>
          ))}
        </div>

        <div className="op-viral-list">
          {viralReports.map((r, idx) => (
            <button
              key={r.id}
              type="button"
              className="op-viral-row"
              onClick={() => onOpenReport(r.id)}
            >
              <span className="op-viral-rank mono">#{idx + 1}</span>
              <span className="op-viral-body">
                <b>{pickReportHeadline(r, lang)}</b>
                <small className="mono">@{r.author.screenName}</small>
              </span>
              <span className="mono op-viral-likes">
                <Icon name="heart" size={10} /> {formatNumber(r.metrics.likes)}
              </span>
            </button>
          ))}
        </div>
      </StageCard>
    </>
  );
}
