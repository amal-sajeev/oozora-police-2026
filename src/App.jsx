import React, { useCallback, useEffect, useRef, useState } from "react";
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

function LangBridge({ lang, theme, editionId, editionYear }) {
  const { engine } = useStage();
  const initializedRef = useRef(false);
  useEffect(() => {
    engine?.setLang(lang);
  }, [lang, engine]);
  useEffect(() => {
    engine?.setTheme(theme);
  }, [theme, engine]);
  useEffect(() => {
    if (!engine) return;
    engine.setEdition(editionId, editionYear, { pulse: initializedRef.current });
    initializedRef.current = true;
  }, [editionId, editionYear, engine]);
  return null;
}

const VALID_ROUTE_IDS = new Set(["hq", "evidence", "suspects", "stats", "archive"]);
const VALID_EDITION_IDS = new Set([
  "all",
  "2026",
  "2025",
  "2024",
  "2023",
  "2022",
  "2021_july",
  "2021_march",
]);

const DEFAULT_EDITIONS = [
  { id: "all", label: "ALL", labelJa: "全期間", file: "./data/oozora_police_all_enriched.json" },
  { id: "2026", label: "2026", labelJa: "2026", file: "./data/oozora_police_2026_enriched.json" },
  { id: "2025", label: "2025", labelJa: "2025", file: "./data/oozora_police_2025_enriched.json" },
  { id: "2024", label: "2024", labelJa: "2024", file: "./data/oozora_police_2024_enriched.json" },
  { id: "2023", label: "2023", labelJa: "2023", file: "./data/oozora_police_2023_enriched.json" },
  { id: "2022", label: "2022", labelJa: "2022", file: "./data/oozora_police_2022_enriched.json" },
  { id: "2021_july", label: "2021 JUL", labelJa: "2021 夏", file: "./data/oozora_police_2021_july_enriched.json" },
  { id: "2021_march", label: "2021 MAR", labelJa: "2021 春", file: "./data/oozora_police_2021_march_enriched.json" },
];

const EMPTY_NAV = {
  edition: "2026",
  route: "hq",
  selectedSuspectId: null,
  selectedEvidenceId: null,
  evidenceSuspectFilter: null,
  selectedReportId: null,
  archiveCrimeFilter: "",
  archiveDateFilter: "",
};

function navToHash(n) {
  const params = new URLSearchParams();
  let path = `/${n.route}`;
  if (n.edition && n.edition !== "2026") {
    params.set("ed", n.edition);
  }
  if (n.route === "suspects" && n.selectedSuspectId) {
    path += `/${encodeURIComponent(n.selectedSuspectId)}`;
  } else if (n.route === "evidence") {
    if (n.selectedEvidenceId) params.set("ev", n.selectedEvidenceId);
    if (n.evidenceSuspectFilter) params.set("suspect", n.evidenceSuspectFilter);
  } else if (n.route === "archive") {
    if (n.selectedReportId) params.set("report", n.selectedReportId);
    if (n.archiveCrimeFilter) params.set("crime", n.archiveCrimeFilter);
    if (n.archiveDateFilter) params.set("date", n.archiveDateFilter);
  }
  const qs = params.toString();
  return `#${path}${qs ? `?${qs}` : ""}`;
}

function parseHashToNav(hash) {
  const raw = String(hash || "").replace(/^#/, "");
  if (!raw || raw === "/") return { ...EMPTY_NAV };
  const [pathPart, queryPart = ""] = raw.split("?");
  const segs = pathPart.split("/").filter(Boolean);
  const route = VALID_ROUTE_IDS.has(segs[0]) ? segs[0] : "hq";
  const params = new URLSearchParams(queryPart);
  const rawEd = params.get("ed") || "2026";
  const edition = VALID_EDITION_IDS.has(rawEd) ? rawEd : "2026";
  return {
    edition,
    route,
    selectedSuspectId: route === "suspects" && segs[1] ? decodeURIComponent(segs[1]) : null,
    selectedEvidenceId: route === "evidence" ? params.get("ev") || null : null,
    evidenceSuspectFilter: route === "evidence" ? params.get("suspect") || null : null,
    selectedReportId: route === "archive" ? params.get("report") || null : null,
    archiveCrimeFilter: route === "archive" ? params.get("crime") || "" : "",
    archiveDateFilter: route === "archive" ? params.get("date") || "" : "",
  };
}

function OozoraAppShell() {
  const [data, setData] = useState(null);
  const [editions, setEditions] = useState(DEFAULT_EDITIONS);
  const [editionLoading, setEditionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lang, setLang] = useState(() => getInitialLang());
  const [theme, setTheme] = useState(() => getInitialTheme());
  const [showThemeWelcome, setShowThemeWelcome] = useState(() => shouldShowThemeWelcome());
  const editionCacheRef = useRef(new Map());

  const [nav, setNav] = useState(() =>
    typeof window !== "undefined" ? parseHashToNav(window.location.hash) : { ...EMPTY_NAV }
  );
  const navRef = useRef(nav);
  navRef.current = nav;

  const {
    edition,
    route,
    selectedSuspectId,
    selectedEvidenceId,
    evidenceSuspectFilter,
    selectedReportId,
    archiveCrimeFilter,
    archiveDateFilter,
  } = nav;

  useEffect(() => {
    const initial = navRef.current;
    try {
      window.history.replaceState(initial, "", navToHash(initial));
    } catch {}
    const onPopState = (e) => {
      const restored =
        e.state && VALID_ROUTE_IDS.has(e.state.route)
          ? { ...EMPTY_NAV, ...e.state }
          : parseHashToNav(window.location.hash);
      navRef.current = restored;
      setNav(restored);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const commitNav = useCallback((updater, { mode = "push" } = {}) => {
    const prev = navRef.current;
    const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
    const prevHash = navToHash(prev);
    const nextHash = navToHash(next);
    navRef.current = next;
    setNav(next);
    try {
      if (mode === "replace") {
        window.history.replaceState(next, "", nextHash);
      } else if (nextHash !== prevHash) {
        window.history.pushState(next, "", nextHash);
      }
    } catch {}
  }, []);

  const s = t(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    const title = lang === "ja" ? data?.meta?.eventJa || s.docTitle : data?.meta?.event || s.docTitle;
    document.title = title;
    try {
      window.localStorage?.setItem("op2026_lang", lang);
    } catch {}
  }, [lang, s.docTitle, data]);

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
    fetch("./data/editions.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (alive && Array.isArray(list) && list.length) setEditions(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const edId = VALID_EDITION_IDS.has(edition) ? edition : "2026";
    const cached = editionCacheRef.current.get(edId);
    if (cached) {
      setData(cached);
      setEditionLoading(false);
      return;
    }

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

    const isInitialLoad = !data;
    if (!isInitialLoad) setEditionLoading(true);

    fetch(`./data/oozora_police_${edId}_enriched.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(async (json) => {
        for (const r of json.reports || []) {
          if (!r.fullText) r.fullText = r.text || "";
          if (!r.fullTextEn) r.fullTextEn = r.textEn || r.fullText || "";
        }
        if (isInitialLoad) {
          const heroUrls = [
            json.meta?.officialBanner,
            ...(json.suspects || []).filter((x) => x.reportCount > 0).slice(0, 8).map((x) => x.avatar),
          ].filter(Boolean);
          await Promise.all([
            Promise.race([document.fonts?.ready || Promise.resolve(), sleep(180)]),
            Promise.race([Promise.all(heroUrls.map(preloadImg)), sleep(160)]),
          ]);
        }
        editionCacheRef.current.set(edId, json);
        if (alive) {
          setData(json);
          setEditionLoading(false);
        }
      })
      .catch((err) => {
        if (alive) {
          setEditionLoading(false);
          if (isInitialLoad) setError(String(err));
        }
      });
    return () => {
      alive = false;
    };
  }, [edition]);

  const selectEdition = useCallback(
    (nextEdition) => {
      const target = VALID_EDITION_IDS.has(nextEdition) ? nextEdition : "2026";
      commitNav((prev) => ({
        ...prev,
        edition: target,
        selectedEvidenceId: null,
        selectedReportId: null,
        archiveDateFilter: "",
      }));
    },
    [commitNav]
  );

  const navigate = useCallback(
    (nextRoute) => {
      commitNav((prev) => ({
        ...prev,
        route: nextRoute,
        selectedSuspectId:
          nextRoute === "suspects" && prev.route === "suspects" ? null : prev.selectedSuspectId,
      }));
    },
    [commitNav]
  );

  const openSuspect = useCallback(
    (suspectId) => {
      commitNav((prev) => ({
        ...prev,
        route: "suspects",
        selectedSuspectId: suspectId,
      }));
    },
    [commitNav]
  );

  const clearSuspect = useCallback(() => {
    commitNav((prev) => ({ ...prev, selectedSuspectId: null }));
  }, [commitNav]);

  const openSuspectClips = useCallback(
    (suspectId) => {
      const firstEv = data?.evidenceItems?.find(
        (e) => e.suspects.includes(suspectId) && e.mediaKind !== "photo"
      );
      commitNav((prev) => ({
        ...prev,
        route: "evidence",
        evidenceSuspectFilter: suspectId,
        selectedEvidenceId: firstEv?.id || null,
      }));
    },
    [data, commitNav]
  );

  const openEvidence = useCallback(
    (evidenceId) => {
      commitNav((prev) => ({
        ...prev,
        route: "evidence",
        selectedEvidenceId: evidenceId,
        evidenceSuspectFilter: null,
      }));
    },
    [commitNav]
  );

  const openReport = useCallback(
    (reportId) => {
      commitNav((prev) => ({
        ...prev,
        route: "archive",
        selectedReportId: reportId,
      }));
    },
    [commitNav]
  );

  const openCrimeArchive = useCallback(
    (crimeId) => {
      commitNav((prev) => ({
        ...prev,
        route: "archive",
        archiveCrimeFilter: crimeId,
        archiveDateFilter: "",
        selectedReportId: null,
      }));
    },
    [commitNav]
  );

  const openDateArchive = useCallback(
    (dateKey) => {
      commitNav((prev) => ({
        ...prev,
        route: "archive",
        archiveDateFilter: dateKey,
        archiveCrimeFilter: "",
        selectedReportId: null,
      }));
    },
    [commitNav]
  );

  const selectEvidenceInline = useCallback(
    (evidenceId) => commitNav((prev) => ({ ...prev, selectedEvidenceId: evidenceId }), { mode: "replace" }),
    [commitNav]
  );

  const setEvidenceSuspectFilterInline = useCallback(
    (suspectId) => commitNav((prev) => ({ ...prev, evidenceSuspectFilter: suspectId }), { mode: "replace" }),
    [commitNav]
  );

  const selectReportInline = useCallback(
    (reportId) => commitNav((prev) => ({ ...prev, selectedReportId: reportId }), { mode: "replace" }),
    [commitNav]
  );

  const clearArchiveFiltersInline = useCallback(
    () => commitNav((prev) => ({ ...prev, archiveCrimeFilter: "", archiveDateFilter: "" }), { mode: "replace" }),
    [commitNav]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      const inInput = e.target?.closest?.("input, textarea, select, [contenteditable='true']");
      if (e.key === "Escape") {
        if (inInput) {
          e.target.blur();
        } else if (route === "suspects" && selectedSuspectId) {
          clearSuspect();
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
        navigate(match.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [route, selectedSuspectId, clearSuspect, navigate]);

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

  const loadedEditionId = data?.meta?.editionId || "2026";
  const loadedEditionYear = data?.meta?.year || "2026";

  return (
    <>
      <StageProvider>
        <LangBridge lang={lang} theme={theme} editionId={loadedEditionId} editionYear={loadedEditionYear} />
        <CommandMenuCard
          route={route}
          onNavigate={navigate}
          data={data}
          lang={lang}
          onToggleLang={toggleLang}
          theme={theme}
          onToggleTheme={toggleTheme}
          edition={edition}
          editions={editions}
          editionLoading={editionLoading}
          onSelectEdition={selectEdition}
        />
        <BroadcastBadgeCard data={data} route={route} lang={lang} />
        <StageHost
          route={route}
          editionKey={loadedEditionId}
          data={data}
          renderRoute={(routeId, viewData) => {
            const activeData = viewData || data;
            switch (routeId) {
              case "evidence":
                return (
                  <EvidenceTheaterView
                    data={activeData}
                    lang={lang}
                    selectedEvidenceId={selectedEvidenceId}
                    suspectFilter={evidenceSuspectFilter}
                    onSelectEvidence={selectEvidenceInline}
                    onSetSuspectFilter={setEvidenceSuspectFilterInline}
                    onSelectSuspect={openSuspect}
                    onOpenReport={openReport}
                  />
                );
              case "suspects":
                return (
                  <SuspectBoardView
                    data={activeData}
                    lang={lang}
                    selectedSuspectId={selectedSuspectId}
                    onSelectSuspect={openSuspect}
                    onClearSuspect={clearSuspect}
                    onPlayEvidence={openEvidence}
                    onOpenReport={openReport}
                  />
                );
              case "stats":
                return (
                  <CrimeStatsView
                    data={activeData}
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
                    data={activeData}
                    lang={lang}
                    selectedReportId={selectedReportId}
                    initialCrimeFilter={archiveCrimeFilter}
                    initialDateFilter={archiveDateFilter}
                    onSelectReport={selectReportInline}
                    onSelectSuspect={openSuspect}
                    onPlayEvidence={openEvidence}
                    onClearExternalFilters={clearArchiveFiltersInline}
                  />
                );
              default:
                return (
                  <HqOverviewView
                    data={activeData}
                    lang={lang}
                    onSelectSuspect={openSuspect}
                    onPlaySuspectClips={openSuspectClips}
                    onOpenEvidence={openEvidence}
                    onOpenDateArchive={openDateArchive}
                    onOpenReport={openReport}
                    onNavigate={navigate}
                    onSelectEdition={selectEdition}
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
          edition={edition}
          editions={editions}
          editionLoading={editionLoading}
          onSelectEdition={selectEdition}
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
