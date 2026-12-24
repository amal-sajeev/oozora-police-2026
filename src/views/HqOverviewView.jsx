import React, { useMemo } from "react";
import { StageCard } from "../stage/StageContext.jsx";
import { makePose } from "../stage/easings.js";
import {
  BigNum,
  CornerAccent,
  Icon,
  SegGauge,
  SkewBand,
  VtuberAvatar,
  formatCompact,
  formatNumber,
} from "../components/TacticalPrimitives.jsx";

export function HqOverviewView({
  data,
  onSelectSuspect,
  onPlaySuspectClips,
  onOpenEvidence,
  onOpenDateArchive,
  onOpenReport,
  onNavigate,
}) {
  const k = data.kpis;
  const topSuspects = useMemo(() => data.suspects.filter((s) => s.reportCount > 0).slice(0, 8), [data]);
  const maxReportCount = Math.max(1, topSuspects[0]?.reportCount || 1);

  const kaelaPlea = useMemo(
    () => data.reports.find((r) => r.recordKind === "talent_plea") || data.reports[0],
    [data]
  );

  const featuredVideos = useMemo(
    () =>
      data.evidenceItems
        .filter((e) => e.mediaKind === "yt_timestamped" || e.mediaKind === "x_video")
        .slice(0, 3),
    [data]
  );

  const maxDaily = useMemo(
    () => Math.max(1, ...data.dailyTimeline.map((d) => d.total)),
    [data]
  );

  return (
    <>
      {/* 1. Hero Recruitment & Urgent Line Slab */}
      <StageCard
        id="hq-hero"
        w={696}
        h={250}
        pose={makePose({ x: 734, y: 156, z: 14, rx: 0, ry: 0, rz: 0, s: 1, o: 1 })}
        className="op-plate op-hq-hero"
        label="Oozora Police 2026 headline"
      >
        <CornerAccent color="#ffd026" size={18} />
        <div className="op-hq-hero-grid">
          <div className="op-hq-hero-copy">
            <SkewBand code="HQ-01" tone="ink" right="2026.11.20 — 12.24">
              <span>OPERATION OOZORA POLICE 2026</span>
            </SkewBand>
            <h1 className="op-hero-title">大空警察2026</h1>
            <p className="op-hero-desc">
              Citizens submitted <b>{formatNumber(k.totalReports)}</b> reports targeting{" "}
              <b>{formatNumber(k.accusedSuspects)}</b> Hololive talents &amp; staff, including{" "}
              <b>{formatNumber(k.playableVideos)}</b> playable clips and timestamped YouTube links.
            </p>
            <div className="op-hero-actions">
              <button type="button" className="op-btn op-btn-primary" onClick={() => onNavigate("evidence")}>
                <Icon name="play" size={13} />
                <span>WATCH EVIDENCE ({formatNumber(k.playableVideos)})</span>
              </button>
              <button type="button" className="op-btn" onClick={() => onNavigate("suspects")}>
                <Icon name="siren" size={13} />
                <span>SUSPECT BOARD</span>
              </button>
            </div>
          </div>

          <div className="op-hq-banner-box">
            {data.meta.officialBanner && (
              <img
                src={data.meta.officialBanner}
                alt="Official Oozora Police 2026 recruitment visual"
                className="op-hq-banner-img"
              />
            )}
            {kaelaPlea && (
              <button
                type="button"
                className="op-plea-strip"
                onClick={() => onOpenReport(kaelaPlea.id)}
              >
                <span className="op-plea-badge mono">URGENT</span>
                <span className="op-plea-txt">
                  @{kaelaPlea.author.screenName}: &ldquo;{kaelaPlea.text.replace(/@oozorasubaru\s*/i, "").slice(0, 30)}&rdquo;
                </span>
                <span className="mono op-plea-likes">
                  <Icon name="heart" size={10} /> {formatNumber(kaelaPlea.metrics.likes)}
                </span>
              </button>
            )}
          </div>
        </div>
      </StageCard>

      {/* 2. KPI Telemetry Plate */}
      <StageCard
        id="hq-kpis"
        w={316}
        h={168}
        pose={makePose({ x: 1254, y: 214, z: 22, rx: 0, ry: -2, rz: 0.6, s: 1, o: 1 })}
        className="op-plate op-hq-kpi"
        label="Dataset KPI telemetry"
      >
        <SkewBand code="STAT" tone="cyan" right="LIVE INDEX">
          <span>CASE METRICS</span>
        </SkewBand>
        <div className="op-kpi-grid">
          <div className="op-kpi-cell">
            <BigNum label="REPORTS" value={formatNumber(k.totalReports)} tone="ink" size="lg" />
            <small>{formatNumber(k.caseReports)} substantive</small>
          </div>
          <div className="op-kpi-cell">
            <BigNum label="PLAYABLE" value={formatNumber(k.playableVideos)} tone="red" size="lg" />
            <small>{formatNumber(k.timestampedYt)} timestamped</small>
          </div>
          <div className="op-kpi-cell">
            <BigNum label="SUSPECTS" value={formatNumber(k.accusedSuspects)} tone="cyan" size="md" />
            <small>talents &amp; staff</small>
          </div>
          <div className="op-kpi-cell">
            <BigNum label="VIEWS" value={formatCompact(k.totalViews)} tone="ink" size="md" />
            <small>{formatNumber(k.totalLikes)} likes</small>
          </div>
        </div>
      </StageCard>

      {/* 3. Top 8 Most Wanted Plate */}
      <StageCard
        id="hq-wanted"
        w={696}
        h={314}
        pose={makePose({ x: 734, y: 452, z: 10, rx: 0.5, ry: 0, rz: 0, s: 1, o: 1 })}
        className="op-plate op-hq-wanted"
        label="Most wanted suspects"
      >
        <SkewBand code="TOP-8" tone="ink" right="CLICK TO OPEN RAP-SHEET">
          <span>MOST WANTED SUSPECTS // 最多通報容疑者</span>
        </SkewBand>
        <div className="op-wanted-grid">
          {topSuspects.map((s, idx) => (
            <div key={s.id} className="op-wanted-tile">
              <button
                type="button"
                className="op-wanted-main"
                onClick={() => onSelectSuspect(s.id)}
              >
                <span className="op-wanted-rank mono">#{idx + 1}</span>
                <VtuberAvatar suspect={s} size={46} />
                <span className="op-wanted-info">
                  <b>{s.nameJa}</b>
                  <small>{s.nameEn}</small>
                  <SegGauge
                    value={s.reportCount}
                    max={maxReportCount}
                    tone={idx < 3 ? "red" : "cyan"}
                    height={6}
                    label={`${s.nameEn} reports`}
                  />
                </span>
              </button>
              <div className="op-wanted-foot">
                <span className="mono op-wanted-cnt">
                  <b>{s.reportCount}</b> cases
                </span>
                {s.playableCount > 0 ? (
                  <button
                    type="button"
                    className="op-mini-play"
                    onClick={() => onPlaySuspectClips(s.id)}
                  >
                    <Icon name="play" size={10} />
                    <span className="mono">{s.playableCount}</span>
                  </button>
                ) : (
                  <span className="mono op-wanted-likes">{formatCompact(s.totalLikes)}♥</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </StageCard>

      {/* 4. Featured Playable Exhibits Plate */}
      <StageCard
        id="hq-featured"
        w={316}
        h={304}
        pose={makePose({ x: 1254, y: 462, z: 26, rx: 0, ry: -2.4, rz: -0.5, s: 1, o: 1 })}
        className="op-plate op-hq-featured"
        label="Featured video exhibits"
      >
        <SkewBand code="CLIP" tone="red" right="INSTANT PLAY">
          <span>HOT EXHIBITS</span>
        </SkewBand>
        <div className="op-featured-list">
          {featuredVideos.map((ev) => (
            <button
              key={ev.id}
              type="button"
              className="op-featured-row"
              onClick={() => onOpenEvidence(ev.id)}
            >
              <span className="op-feat-thumb">
                <img src={ev.thumbnailUrl} alt="" referrerPolicy="no-referrer" loading="lazy" />
                <span className="op-feat-play">
                  <Icon name="play" size={12} />
                </span>
                {ev.timestamps?.[0] && (
                  <span className="op-feat-ts mono">{ev.timestamps[0].label}</span>
                )}
              </span>
              <span className="op-feat-body">
                <span className="op-feat-meta mono">
                  <span>{ev.mediaKind === "x_video" ? "X CLIP" : "YOUTUBE"}</span>
                  <span>{formatNumber(ev.likes)}♥</span>
                </span>
                <b>{ev.charges?.[0] || ev.previewText.slice(0, 44)}</b>
              </span>
            </button>
          ))}
        </div>
      </StageCard>

      {/* 5. Daily Tip-Off Surge Timeline Plate */}
      <StageCard
        id="hq-timeline"
        w={1026}
        h={146}
        pose={makePose({ x: 899, y: 702, z: 16, rx: 1, ry: 0, rz: 0, s: 1, o: 1 })}
        className="op-plate op-hq-timeline"
        label="Daily tip-off surge timeline"
      >
        <SkewBand code="WAVE" tone="amber" right="CLICK A DAY TO FILTER ARCHIVE">
          <span>DAILY TIP-OFF WAVE // 2026.11.20 — 2026.12.24</span>
        </SkewBand>
        <div className="op-wave-bars">
          {data.dailyTimeline.map((day) => {
            const hPct = Math.max(4, Math.round((day.total / maxDaily) * 100));
            const isPeak = Boolean(day.annotation);
            return (
              <button
                key={day.date}
                type="button"
                className={`op-wave-col ${isPeak ? "is-peak" : ""}`}
                onClick={() => onOpenDateArchive(day.date)}
                title={`${day.date}: ${day.total} reports (${day.clips} video/clip links)`}
              >
                {day.annotation && <span className="op-wave-pin mono">{day.annotation}</span>}
                <span className="op-wave-bar-track">
                  <span className="op-wave-bar-fill" style={{ height: `${hPct}%` }} />
                </span>
                <span className="op-wave-date mono">{day.date.slice(5)}</span>
              </button>
            );
          })}
        </div>
      </StageCard>
    </>
  );
}
