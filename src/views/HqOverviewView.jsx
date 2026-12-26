import React, { useMemo } from "react";
import { StageCard, useStage } from "../stage/StageContext.jsx";
import { computeStageLayout } from "../stage/stageLayout.js";
import { makePose } from "../stage/easings.js";
import { t, talentName, unitName, pickReportHeadline } from "../i18n/translations.js";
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
  lang,
  onSelectSuspect,
  onPlaySuspectClips,
  onOpenEvidence,
  onOpenDateArchive,
  onOpenReport,
  onNavigate,
  onSelectEdition,
}) {
  const { viewport } = useStage();
  const L = computeStageLayout(viewport.w, viewport.h).hq;
  const s = t(lang);
  const k = data.kpis;
  const meta = data.meta || {};
  const isAllYears = meta.editionId === "all";
  const heroTitle =
    lang === "ja" ? meta.eventJa || "大空警察2026" : meta.event || "OOZORA POLICE 2026";
  const heroDates =
    lang === "ja" ? meta.dateRangeJa || s.dateRange : meta.dateRangeEn || s.dateRange;

  const topSuspects = useMemo(() => data.suspects.filter((x) => x.reportCount > 0).slice(0, 8), [data]);
  const maxReportCount = Math.max(1, topSuspects[0]?.reportCount || 1);

  const featuredPlea = useMemo(
    () =>
      data.reports.find((r) => r.recordKind === "talent_plea") ||
      data.reports.find((r) => r.recordKind === "case_report") ||
      data.reports[0],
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
      {/* Hero — no eyebrow/kicker above h1, no redundant paragraph */}
      <StageCard
        id="hq-hero"
        w={L.hero.w}
        h={L.hero.h}
        pose={makePose({ x: L.hero.x, y: L.hero.y, z: 14, rx: 0, ry: 0, rz: 0, s: 1, o: 1 })}
        className="op-plate op-hq-hero"
        label="Oozora Police 2026"
      >
        <CornerAccent color="#ffd026" size={18} />
        <div className="op-hq-hero-grid">
          <div className="op-hq-hero-copy">
            <h1 className={`op-hero-title ${lang === "en" ? "is-en" : ""} ${heroTitle.length > 18 ? "is-long" : ""}`}>
              {heroTitle}
            </h1>
            <span className="op-hero-dates mono">{heroDates}</span>
            <div className="op-hero-actions">
              <button type="button" className="op-btn op-btn-primary op-btn-lg" onClick={() => onNavigate("evidence")}>
                <Icon name="play" size={13} />
                <span>{s.watchClips} ({formatNumber(k.playableVideos)})</span>
              </button>
            </div>
          </div>

          <div className="op-hq-banner-box">
            {meta.officialBanner && (
              <a
                href={meta.officialStreamUrl || "https://www.youtube.com/live/Cw94Sr0El3M"}
                target="_blank"
                rel="noopener noreferrer"
                className="op-hq-banner-link"
                title={lang === "ja" ? meta.liveFullJa || heroTitle : meta.liveFullEn || heroTitle}
              >
                <img
                  src={meta.officialBanner}
                  alt={`${heroTitle} banner`}
                  decoding="async"
                  className="op-hq-banner-img"
                />
                <span className="op-hq-banner-pip mono">
                  <Icon name="external" size={11} />
                  <span>{lang === "ja" ? meta.liveShortJa || s.liveShort : meta.liveShortEn || s.liveShort}</span>
                </span>
              </a>
            )}
            {featuredPlea && (
              <button
                type="button"
                className="op-plea-strip"
                onClick={() => onOpenReport(featuredPlea.id)}
              >
                <span className="op-plea-badge mono">
                  {featuredPlea.recordKind === "talent_plea" ? s.pleaBadge : "TOP"}
                </span>
                <span className="op-plea-txt">
                  {featuredPlea.id === "2123898706613399896"
                    ? 'Kaela: "hello please help"'
                    : `@${featuredPlea.author?.screenName}: ${pickReportHeadline(featuredPlea, lang).slice(0, 52)}`}
                </span>
                <span className="mono op-plea-likes">
                  <Icon name="heart" size={10} /> {formatNumber(featuredPlea.metrics?.likes || 0)}
                </span>
              </button>
            )}
          </div>
        </div>
      </StageCard>

      {/* Metrics */}
      <StageCard
        id="hq-kpis"
        w={L.kpis.w}
        h={L.kpis.h}
        pose={makePose({ x: L.kpis.x, y: L.kpis.y, z: 22, rx: 0, ry: -2, rz: 0.6, s: 1, o: 1 })}
        className="op-plate op-hq-kpi"
        label={s.metrics}
      >
        <SkewBand tone="cyan">
          <span>{s.metrics}</span>
        </SkewBand>
        <div className="op-kpi-grid">
          <div className="op-kpi-cell">
            <BigNum label={s.reportsLabel.toUpperCase()} value={formatNumber((k.caseReports || 0) + (k.talentPleas || 0))} tone="ink" size="lg" />
            <small>{formatNumber(k.filteredOut ?? ((k.streamRoomShares || 0) + (k.unrelatedFiltered || 0)))} {s.filteredLabel}</small>
          </div>
          <div className="op-kpi-cell">
            <BigNum label={s.clipsLabel.toUpperCase()} value={formatNumber(k.playableVideos)} tone="red" size="lg" />
            <small>{formatNumber(k.timestampedYt)} {s.timed}</small>
          </div>
          <div className="op-kpi-cell">
            <BigNum label={s.suspectsLabel.toUpperCase()} value={formatNumber(k.accusedSuspects)} tone="cyan" size="md" />
            <small>{s.talents}</small>
          </div>
          <div className="op-kpi-cell">
            <BigNum label={s.viewsLabel.toUpperCase()} value={formatCompact(k.totalViews)} tone="ink" size="md" />
            <small>{formatNumber(k.totalLikes)} {s.likesLabel}</small>
          </div>
        </div>
      </StageCard>

      {/* Most Wanted */}
      <StageCard
        id="hq-wanted"
        w={L.wanted.w}
        h={L.wanted.h}
        pose={makePose({ x: L.wanted.x, y: L.wanted.y, z: 10, rx: 0.5, ry: 0, rz: 0, s: 1, o: 1 })}
        className="op-plate op-hq-wanted"
        label={s.mostWanted}
      >
        <SkewBand tone="ink">
          <span>{s.mostWanted}</span>
        </SkewBand>
        <div className="op-wanted-grid">
          {topSuspects.map((x, idx) => {
            const topCharge =
              lang === "ja"
                ? x.topCharges?.[0]?.label
                : x.topCharges?.[0]?.labelEn || x.topCharges?.[0]?.label;
            const subLine = topCharge || unitName(x, lang);
            return (
              <div key={x.id} className="op-wanted-tile">
                <button
                  type="button"
                  className="op-wanted-main"
                  onClick={() => onSelectSuspect(x.id)}
                >
                  <span className="op-wanted-av">
                    <VtuberAvatar suspect={x} size={viewport.compact ? 42 : 52} />
                    <span className="op-wanted-rank mono">#{idx + 1}</span>
                  </span>
                  <span className="op-wanted-info">
                    <b>{talentName(x, lang)}</b>
                    <small>{subLine}</small>
                    <SegGauge
                      value={x.reportCount}
                      max={maxReportCount}
                      tone={idx < 3 ? "red" : "cyan"}
                      height={7}
                      label={`${talentName(x, lang)} reports`}
                    />
                  </span>
                </button>
                <div className="op-wanted-foot">
                  <span className="mono op-wanted-cnt">
                    <b>{x.reportCount}</b> {s.casesUnit}
                  </span>
                  {x.playableCount > 0 ? (
                    <button
                      type="button"
                      className="op-mini-play"
                      onClick={() => onPlaySuspectClips(x.id)}
                      aria-label={`${s.playClip} ${talentName(x, lang)}`}
                    >
                      <Icon name="play" size={10} />
                      <span className="mono">{x.playableCount}</span>
                    </button>
                  ) : (
                    <span className="mono op-wanted-likes">{formatCompact(x.totalLikes)}♥</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </StageCard>

      {/* Top Clips */}
      <StageCard
        id="hq-featured"
        w={L.featured.w}
        h={L.featured.h}
        pose={makePose({ x: L.featured.x, y: L.featured.y, z: 26, rx: 0, ry: -2.4, rz: -0.5, s: 1, o: 1 })}
        className="op-plate op-hq-featured"
        label={s.topClips}
      >
        <SkewBand tone="red">
          <span>{s.topClips}</span>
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
                <img src={ev.thumbnailUrl} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
                <span className="op-feat-play">
                  <Icon name="play" size={12} />
                </span>
                {ev.timestamps?.[0] && (
                  <span className="op-feat-ts mono">{ev.timestamps[0].label}</span>
                )}
              </span>
              <span className="op-feat-body">
                <span className="op-feat-meta mono">
                  <span>{ev.mediaKind === "x_video" ? "X" : "YT"}</span>
                  <span>{formatNumber(ev.likes)}♥</span>
                </span>
                <b>{pickReportHeadline(ev, lang)}</b>
              </span>
            </button>
          ))}
        </div>
      </StageCard>

      {/* Daily Reports Timeline */}
      <StageCard
        id="hq-timeline"
        w={L.timeline.w}
        h={L.timeline.h}
        pose={makePose({ x: L.timeline.x, y: L.timeline.y, z: 16, rx: 1, ry: 0, rz: 0, s: 1, o: 1 })}
        className="op-plate op-hq-timeline"
        label={s.dailyReports}
      >
        <SkewBand tone="amber" right={heroDates}>
          <span>{isAllYears ? (lang === "ja" ? "開催回別レポート" : "REPORTS BY EDITION") : s.dailyReports}</span>
        </SkewBand>
        <div className="op-wave-bars">
          {data.dailyTimeline.map((day, idx) => {
            const hPct = Math.max(4, Math.round((day.total / maxDaily) * 100));
            const isPeak = Boolean(day.annotation);
            const showDate = isAllYears || idx % 3 === 0 || isPeak || idx === data.dailyTimeline.length - 1;
            const handleBarClick = () => {
              if (isAllYears && onSelectEdition) {
                const map = {
                  "2021 MAR": "2021_march",
                  "2021 JUL": "2021_july",
                  "2022": "2022",
                  "2023": "2023",
                  "2024": "2024",
                  "2025": "2025",
                  "2026": "2026",
                };
                if (map[day.date]) return onSelectEdition(map[day.date]);
              }
              onOpenDateArchive(day.date);
            };
            return (
              <button
                key={day.date}
                type="button"
                className={`op-wave-col ${isPeak ? "is-peak" : ""}`}
                onClick={handleBarClick}
                title={`${day.date}: ${day.total}`}
              >
                {day.annotation && !isAllYears && <span className="op-wave-pin mono">{day.annotation}</span>}
                {isAllYears && <span className="op-wave-pin mono">{day.total}</span>}
                <span className="op-wave-bar-track">
                  <span className="op-wave-bar-fill" style={{ height: `${hPct}%` }} />
                </span>
                <span className="op-wave-date mono">
                  {showDate ? (isAllYears ? day.date : day.date.slice(5)) : ""}
                </span>
              </button>
            );
          })}
        </div>
      </StageCard>
    </>
  );
}
