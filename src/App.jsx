import React, { useCallback, useEffect, useState } from "react";
import { StageHost, StageProvider, ROUTES, useStage } from "./stage/StageContext.jsx";
import { BottomGuideCard, BroadcastBadgeCard, CommandMenuCard } from "./components/PersistentChrome.jsx";
import { ThemeWelcomeModal } from "./components/ThemeWelcomeModal.jsx";
import { HqOverviewView } from "./views/HqOverviewView.jsx";
import { EvidenceTheaterView } from "./views/EvidenceTheaterView.jsx";
import { SuspectBoardView } from "./views/SuspectBoardView.jsx";
import { CrimeStatsView } from "./views/CrimeStatsView.jsx";
import { CaseArchiveView } from "./views/CaseArchiveView.jsx";
import { getInitialLang, t } from "./i18n/translations.js";

function getInitialTheme() {
  if (typeof window === "undefined") return "dark";
  try {
    const q = new URLSearchParams(window.location.search).get("theme");
    if (q === "light" || q === "dark") return q;
    const saved = window.localStorage?.getItem("op2026_theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return "dark";
}

function shouldShowThemeWelcome() {
  if (typeof window === "undefined") return false;
  try {
    const q = new URLSearchParams(window.location.search).get("theme");
    if (q === "light" || q === "dark") return false;
    return window.localStorage?.getItem("op2026_theme_confirmed") !== "1";
  } catch {
    return false;
  }
}

function LangBridge({ lang, theme }) {
  const { engine } = useStage();
  useEffect(() => {
    engine?.setLang(lang);
  }, [lang, engine]);
  useEffect(() => {
    engine?.setTheme(theme);
  }, [theme, engine]);
  return null;
}

function OozoraAppShell() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [lang, setLang] = useState(() => getInitialLang());
  const [theme, setTheme] = useState(() => getInitialTheme());
  const [showThemeWelcome, setShowThemeWelcome] = useState(() => shouldShowThemeWelcome());

  const [route, setRoute] = useState("hq");
  const [selectedSuspectId, setSelectedSuspectId] = useState(null);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState(null);
  const [evidenceSuspectFilter, setEvidenceSuspectFilter] = useState(null);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [archiveCrimeFilter, setArchiveCrimeFilter] = useState("");
  const [archiveDateFilter, setArchiveDateFilter] = useState("");

  const s = t(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = s.docTitle;
    try {
      window.localStorage?.setItem("op2026_lang", lang);
    } catch {}
  }, [lang, s.docTitle]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage?.setItem("op2026_theme", theme);
    } catch {}
  }, [theme]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === "en" ? "ja" : "en"));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const confirmTheme = useCallback(() => {
    try {
      window.localStorage?.setItem("op2026_theme", theme);
      window.localStorage?.setItem("op2026_theme_confirmed", "1");
    } catch {}
    setShowThemeWelcome(false);
  }, [theme]);

  useEffect(() => {
    let alive = true;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const preloadImg = (src) =>
      new Promise((resolve) => {
        if (!src) return resolve();
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        if (img.decode) img.decode().then(resolve, resolve);
        else {
          img.onload = resolve;
          img.onerror = resolve;
        }
      });

    fetch("./data/oozora_police_2026_enriched.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(async (json) => {
        // Re-hydrate omitted fullText / fullTextEn for single-tweet reports
        for (const r of json.reports || []) {
          if (!r.fullText) r.fullText = r.text || "";
          if (!r.fullTextEn) r.fullTextEn = r.textEn || r.fullText || "";
        }
        // Pre-warm fonts + above-the-fold HQ images so entrance frames don't stall on decode
        const heroUrls = [
          json.meta?.officialBanner,
          ...(json.suspects || []).filter((x) => x.reportCount > 0).slice(0, 8).map((x) => x.avatar),
        ].filter(Boolean);
        await Promise.all([
          Promise.race([document.fonts?.ready || Promise.resolve(), sleep(180)]),
          Promise.race([Promise.all(heroUrls.map(preloadImg)), sleep(160)]),
        ]);
        if (alive) setData(json);
      })
      .catch((err) => {
        if (alive) setError(String(err));
      });
    return () => {
      alive = false;
    };
  }, []);

  const navigate = useCallback((nextRoute) => {
    setRoute(nextRoute);
  }, []);

  const openSuspect = useCallback((suspectId) => {
    setSelectedSuspectId(suspectId);
    setRoute("suspects");
  }, []);

  const openSuspectClips = useCallback(
    (suspectId) => {
      setEvidenceSuspectFilter(suspectId);
      const firstEv = data?.evidenceItems?.find(
        (e) => e.suspects.includes(suspectId) && e.mediaKind !== "photo"
      );
      setSelectedEvidenceId(firstEv?.id || null);
      setRoute("evidence");
    },
    [data]
  );

  const openEvidence = useCallback((evidenceId) => {
    setSelectedEvidenceId(evidenceId);
    setEvidenceSuspectFilter(null);
    setRoute("evidence");
  }, []);

  const openReport = useCallback((reportId) => {
    setSelectedReportId(reportId);
    setRoute("archive");
  }, []);

  const openCrimeArchive = useCallback((crimeId) => {
    setArchiveCrimeFilter(crimeId);
    setArchiveDateFilter("");
    setRoute("archive");
  }, []);

  const openDateArchive = useCallback((dateKey) => {
    setArchiveDateFilter(dateKey);
    setArchiveCrimeFilter("");
    setRoute("archive");
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      const inInput = e.target?.closest?.("input, textarea, select, [contenteditable='true']");
      if (e.key === "Escape") {
        if (inInput) {
          e.target.blur();
        } else if (route === "suspects" && selectedSuspectId) {
          setSelectedSuspectId(null);
        }
        return;
      }
      if (inInput || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/") {
        const searchEl = document.querySelector("[data-search-input='true']");
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
        }
        return;
      }
      const match = ROUTES.find((r) => r.key === e.key);
      if (match) {
        e.preventDefault();
        setRoute(match.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [route, selectedSuspectId]);

  if (error) {
    return (
      <div className="op-boot-screen">
        <div className="op-boot-card">
          <h1>{s.loadError}</h1>
          <p>{error}</p>
          <p className="mono">{s.loadHint}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="op-boot-screen">
        <div className="op-boot-card">
          <div className="op-boot-siren" />
          <h1>{s.brandMain}</h1>
          <p className="mono">{s.loading}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <StageProvider>
        <LangBridge lang={lang} theme={theme} />
        <CommandMenuCard
          route={route}
          onNavigate={navigate}
          data={data}
          lang={lang}
          onToggleLang={toggleLang}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <BroadcastBadgeCard data={data} route={route} lang={lang} />
        <StageHost
          route={route}
          renderRoute={(routeId) => {
            switch (routeId) {
              case "evidence":
                return (
                  <EvidenceTheaterView
                    data={data}
                    lang={lang}
                    selectedEvidenceId={selectedEvidenceId}
                    suspectFilter={evidenceSuspectFilter}
                    onSelectEvidence={setSelectedEvidenceId}
                    onSetSuspectFilter={setEvidenceSuspectFilter}
                    onSelectSuspect={openSuspect}
                    onOpenReport={openReport}
                  />
                );
              case "suspects":
                return (
                  <SuspectBoardView
                    data={data}
                    lang={lang}
                    selectedSuspectId={selectedSuspectId}
                    onSelectSuspect={setSelectedSuspectId}
                    onClearSuspect={() => setSelectedSuspectId(null)}
                    onPlayEvidence={openEvidence}
                    onOpenReport={openReport}
                  />
                );
              case "stats":
                return (
                  <CrimeStatsView
                    data={data}
                    lang={lang}
                    theme={theme}
                    onFilterCrime={openCrimeArchive}
                    onOpenReport={openReport}
                    onOpenDateArchive={openDateArchive}
                  />
                );
              case "archive":
                return (
                  <CaseArchiveView
                    data={data}
                    lang={lang}
                    selectedReportId={selectedReportId}
                    initialCrimeFilter={archiveCrimeFilter}
                    initialDateFilter={archiveDateFilter}
                    onSelectReport={setSelectedReportId}
                    onSelectSuspect={openSuspect}
                    onPlayEvidence={openEvidence}
                    onClearExternalFilters={() => {
                      setArchiveCrimeFilter("");
                      setArchiveDateFilter("");
                    }}
                  />
                );
              default:
                return (
                  <HqOverviewView
                    data={data}
                    lang={lang}
                    onSelectSuspect={openSuspect}
                    onPlaySuspectClips={openSuspectClips}
                    onOpenEvidence={openEvidence}
                    onOpenDateArchive={openDateArchive}
                    onOpenReport={openReport}
                    onNavigate={navigate}
                  />
                );
            }
          }}
        />
        <BottomGuideCard
          data={data}
          lang={lang}
          onToggleLang={toggleLang}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </StageProvider>
      {showThemeWelcome && (
        <ThemeWelcomeModal
          theme={theme}
          lang={lang}
          onPreviewTheme={setTheme}
          onConfirm={confirmTheme}
        />
      )}
    </>
  );
}

export default function App() {
  return <OozoraAppShell />;
}
