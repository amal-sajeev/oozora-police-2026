import React, { useEffect } from "react";
import { t } from "../i18n/translations.js";
import { CornerAccent, Icon, SkewBand } from "./TacticalPrimitives.jsx";

/**
 * Non-blocking bottom-center floating HUD card shown on first visit.
 * Lets users preview TRON Dark Mode vs Dossier Light Mode live on the page behind it before confirming.
 */
export function ThemeWelcomeModal({ theme, lang, onPreviewTheme, onConfirm }) {
  const s = t(lang);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onConfirm]);

  const isDark = theme === "dark";

  return (
    <aside
      className="op-theme-welcome"
      role="dialog"
      aria-modal="false"
      aria-label={s.themeModalBand}
    >
      <CornerAccent color={isDark ? "#22e5ff" : "#ffd026"} size={14} />
      <SkewBand tone={isDark ? "cyan" : "ink"} right={isDark ? "TRON" : "DOSSIER"}>
        <span>{s.themeModalBand}</span>
      </SkewBand>

      <div className="op-tw-copy">
        <strong>{isDark ? s.themeModalTitle : s.themeModalTitleLight}</strong>
        <p>{s.themeModalSub}</p>
      </div>

      <div className="op-tw-preview-row" role="group" aria-label="Preview theme">
        <button
          type="button"
          className={`op-tw-mode-btn ${isDark ? "is-selected" : ""}`}
          aria-pressed={isDark}
          onClick={() => onPreviewTheme("dark")}
        >
          <Icon name="moon" size={14} />
          <span>{s.themeBtnDark}</span>
        </button>
        <button
          type="button"
          className={`op-tw-mode-btn ${!isDark ? "is-selected" : ""}`}
          aria-pressed={!isDark}
          onClick={() => onPreviewTheme("light")}
        >
          <Icon name="sun" size={14} />
          <span>{s.themeBtnLight}</span>
        </button>
      </div>

      <div className="op-tw-actions">
        <button type="button" className="op-btn op-btn-primary op-tw-confirm" onClick={onConfirm}>
          <span>{isDark ? s.themeKeepDark : s.themeUseLight}</span>
        </button>
      </div>
    </aside>
  );
}
