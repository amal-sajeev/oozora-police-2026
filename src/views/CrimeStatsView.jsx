import React, { useMemo } from "react";
import { StageCard } from "../stage/StageContext.jsx";
import { makePose } from "../stage/easings.js";
import {
  CornerAccent,
  Icon,
  SegGauge,
  SkewBand,
  formatCompact,
  formatNumber,
} from "../components/TacticalPrimitives.jsx";

export function CrimeStatsView({ data, onFilterCrime, onOpenReport, onOpenDateArchive }) {
  const maxCrime = Math.max(1, ...data.crimeCategories.map((c) => c.count));
  const maxDiv = Math.max(1, ...data.divisions.map((d) => d.reports));
  const maxHour = Math.max(1, ...data.hourlyJst);
  const maxLang = Math.max(1, ...data.languages.map((l) => l.count));

  const viralReports = useMemo(
    () => data.reports.filter((r) => r.recordKind !== "stream_room").slice(0, 8),
    [data]
  );

  const maxDaily = Math.max(1, ...data.dailyTimeline.map((d) => d.total));

  return (
    <>
      {/* 1. Crime Category Breakdown */}
      <StageCard
        id="stats-crimes"
        w={560}
        h={356}
        pose={makePose({ x: 548, y: 210, z: 18, rx: 0, ry: 2.2, rz: -0.4, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label="Crime category breakdown"
      >
        <CornerAccent color="#f03c2e" size={16} />
        <SkewBand code="CAT-01" tone="red" right="CLICK TO FILTER ARCHIVE">
          <span>CHARGE CLASSIFICATION // 罪状分類</span>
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
                <b>{cat.labelJa}</b>
                <small className="mono">{cat.labelEn}</small>
              </span>
              <span className="op-stats-row-meter">
                <SegGauge
                  value={cat.count}
                  max={maxCrime}
                  tone={cat.id === "assault" ? "red" : cat.id === "other" ? "ink" : "cyan"}
                  height={11}
                  label={cat.labelEn}
                />
              </span>
              <span className="mono op-stats-row-val">{cat.count}</span>
            </button>
          ))}
        </div>
      </StageCard>

      {/* 2. Division Indictment Matrix */}
      <StageCard
        id="stats-divisions"
        w={566}
        h={356}
        pose={makePose({ x: 1129, y: 210, z: 28, rx: 0, ry: -2.2, rz: 0.4, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label="Division indictment matrix"
      >
        <SkewBand code="DIV-02" tone="ink" right="CASES / SUSPECTS / LIKES">
          <span>DIVISION INDICTMENT MATRIX</span>
        </SkewBand>
        <div className="op-div-matrix">
          {data.divisions.map((div) => (
            <div key={div.division} className="op-div-row">
              <div className="op-div-row-head">
                <b>{div.division}</b>
                <span className="mono op-div-nums">
                  {div.suspects} talents · {div.clips} clips · {formatCompact(div.likes)}♥
                </span>
              </div>
              <div className="op-div-row-bar">
                <SegGauge value={div.reports} max={maxDiv} tone="amber" height={12} label={div.division} />
                <strong className="mono">{div.reports}</strong>
              </div>
            </div>
          ))}
        </div>
      </StageCard>

      {/* 3. Hourly JST Heatmap & Daily Wave */}
      <StageCard
        id="stats-time"
        w={560}
        h={368}
        pose={makePose({ x: 548, y: 590, z: 22, rx: 0.8, ry: 1.8, rz: 0.3, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label="Hourly JST and daily activity"
      >
        <SkewBand code="TIME-03" tone="amber" right="JST (UTC+9)">
          <span>SUBMISSION CLOCK &amp; SURGE</span>
        </SkewBand>

        <div className="op-time-sec">
          <div className="op-time-label mono">HOURLY SUBMISSION DENSITY (00:00 — 23:00 JST)</div>
          <div className="op-hour-grid">
            {data.hourlyJst.map((cnt, hr) => {
              const intensity = cnt / maxHour;
              return (
                <div
                  key={hr}
                  className="op-hour-cell"
                  style={{
                    background: `rgba(15, 23, 30, ${(0.06 + intensity * 0.88).toFixed(2)})`,
                    color: intensity > 0.48 ? "#f8fafc" : "#0f171e",
                  }}
                  title={`${String(hr).padStart(2, "0")}:00 JST — ${cnt} reports`}
                >
                  <span className="mono op-hr-num">{String(hr).padStart(2, "0")}</span>
                  <b className="mono op-hr-val">{cnt}</b>
                </div>
              );
            })}
          </div>
        </div>

        <div className="op-time-sec">
          <div className="op-time-label mono">DAILY SURGE (CLICK TO OPEN ARCHIVE)</div>
          <div className="op-wave-bars op-wave-compact">
            {data.dailyTimeline.map((day) => {
              const hPct = Math.max(6, Math.round((day.total / maxDaily) * 100));
              return (
                <button
                  key={day.date}
                  type="button"
                  className={`op-wave-col ${day.annotation ? "is-peak" : ""}`}
                  onClick={() => onOpenDateArchive(day.date)}
                  title={`${day.date}: ${day.total} reports`}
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

      {/* 4. Viral Hall of Infamy & Language Breakdown */}
      <StageCard
        id="stats-viral"
        w={566}
        h={368}
        pose={makePose({ x: 1129, y: 590, z: 34, rx: 0.6, ry: -2.0, rz: -0.4, s: 1, o: 1 })}
        className="op-plate op-stats-plate"
        label="Viral reports and languages"
      >
        <SkewBand code="TOP-04" tone="cyan" right="MOST LIKED">
          <span>VIRAL HALL OF INFAMY &amp; LANGUAGES</span>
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
                <b>{r.author.name}</b>
                <small>{r.charges?.[0] || r.fullText.replace(/\s+/g, " ").slice(0, 52)}</small>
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
