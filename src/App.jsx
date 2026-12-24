import React, { useCallback, useEffect, useState } from "react";
import { StageHost, StageProvider, ROUTES } from "./stage/StageContext.jsx";
import { BottomGuideCard, BroadcastBadgeCard, CommandMenuCard } from "./components/PersistentChrome.jsx";
import { HqOverviewView } from "./views/HqOverviewView.jsx";
import { EvidenceTheaterView } from "./views/EvidenceTheaterView.jsx";
import { SuspectBoardView } from "./views/SuspectBoardView.jsx";
import { CrimeStatsView } from "./views/CrimeStatsView.jsx";
import { CaseArchiveView } from "./views/CaseArchiveView.jsx";

function OozoraAppShell() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const [route, setRoute] = useState("hq");
  const [selectedSuspectId, setSelectedSuspectId] = useState(null);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState(null);
  const [evidenceSuspectFilter, setEvidenceSuspectFilter] = useState(null);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [archiveCrimeFilter, setArchiveCrimeFilter] = useState("");
  const [archiveDateFilter, setArchiveDateFilter] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("./data/oozora_police_2026_enriched.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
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
    if (nextRoute !== "suspects") {
      // Keep selection cleared unless explicitly jumped
    }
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

  // Global keyboard shortcuts (1-5 views, / search focus, Esc close dossier)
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
          <h1>DATA LOAD ERROR</h1>
          <p>{error}</p>
          <p className="mono">Run `node scripts/build-dataset.mjs` to generate public/data/oozora_police_2026_enriched.json.</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="op-boot-screen">
        <div className="op-boot-card">
          <div className="op-boot-siren" />
          <h1>大空警察2026</h1>
          <p className="mono">LOADING CASE FILES...</p>
        </div>
      </div>
    );
  }

  return (
    <StageProvider>
      <CommandMenuCard route={route} onNavigate={navigate} data={data} />
      <BroadcastBadgeCard data={data} route={route} />
      <StageHost
        route={route}
        renderRoute={(routeId) => {
          switch (routeId) {
            case "evidence":
              return (
                <EvidenceTheaterView
                  data={data}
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
                  onFilterCrime={openCrimeArchive}
                  onOpenReport={openReport}
                  onOpenDateArchive={openDateArchive}
                />
              );
            case "archive":
              return (
                <CaseArchiveView
                  data={data}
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
      <BottomGuideCard data={data} onOpenReport={openReport} />
    </StageProvider>
  );
}

export default function App() {
  return <OozoraAppShell />;
}
