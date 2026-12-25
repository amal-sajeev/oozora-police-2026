import React from "react";

export function formatNumber(n) {
  if (n === null || n === undefined) return "0";
  return Number(n).toLocaleString("en-US");
}

export function formatCompact(n) {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export function formatSecondsLabel(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function formatJstShort(iso) {
  if (!iso) return "";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return iso.slice(0, 16);
  return `${m[2]}/${m[3]} ${m[4]}:${m[5]}`;
}

/* Crisp authored SVG icon set — uniform 2px stroke, no emoji UI buttons */
export function Icon({ name, size = 14, className = "" }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.2,
    strokeLinecap: "square",
    strokeLinejoin: "miter",
    className: `op-icon ${className}`,
    "aria-hidden": "true",
  };
  switch (name) {
    case "play":
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <polygon points="6,4 20,12 6,20" />
        </svg>
      );
    case "clock":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polyline points="12,7 12,12 16,14" />
        </svg>
      );
    case "external":
      return (
        <svg {...props}>
          <path d="M14 4h6v6" />
          <line x1="10" y1="14" x2="20" y2="4" />
          <path d="M18 13v6H5V6h6" />
        </svg>
      );
    case "back":
      return (
        <svg {...props}>
          <polyline points="15,5 8,12 15,19" />
          <line x1="9" y1="12" x2="21" y2="12" />
        </svg>
      );
    case "search":
      return (
        <svg {...props}>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <line x1="15.5" y1="15.5" x2="21" y2="21" />
        </svg>
      );
    case "video":
      return (
        <svg {...props}>
          <rect x="3" y="6" width="13" height="12" />
          <polygon points="16,10 21,7 21,17 16,14" />
        </svg>
      );
    case "photo":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <polyline points="4,17 10,12 14,15 17,12 20,16" />
        </svg>
      );
    case "heart":
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path d="M12 21s-7.5-4.7-9.5-9.1C1.1 8.6 3.1 5 6.8 5c2.1 0 3.7 1.1 5.2 2.9C13.5 6.1 15.1 5 17.2 5c3.7 0 5.7 3.6 4.3 6.9C19.5 16.3 12 21 12 21z" />
        </svg>
      );
    case "eye":
      return (
        <svg {...props}>
          <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );
    case "siren":
      return (
        <svg {...props}>
          <path d="M7 17v-5a5 5 0 0 1 10 0v5" />
          <line x1="4" y1="17" x2="20" y2="17" />
          <line x1="12" y1="2" x2="12" y2="4.5" />
          <line x1="4.5" y1="5.5" x2="6.3" y2="7.3" />
          <line x1="19.5" y1="5.5" x2="17.7" y2="7.3" />
        </svg>
      );
    case "thread":
      return (
        <svg {...props}>
          <rect x="4" y="4" width="14" height="5" />
          <rect x="7" y="13" width="13" height="7" />
          <line x1="10" y1="9" x2="10" y2="13" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6l8-3z" />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      );
    case "motion":
      return (
        <svg {...props}>
          <path d="M4 12h4l3-6 3 12 3-6h3" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path d="M22.5 7.2a2.9 2.9 0 0 0-2-2C18.7 4.7 12 4.7 12 4.7s-6.7 0-8.5.5a2.9 2.9 0 0 0-2 2A30 30 0 0 0 1 12a30 30 0 0 0 .5 4.8 2.9 2.9 0 0 0 2 2c1.8.5 8.5.5 8.5.5s6.7 0 8.5-.5a2.9 2.9 0 0 0 2-2A30 30 0 0 0 23 12a30 30 0 0 0-.5-4.8zM9.8 15.1V8.9l5.5 3.1-5.5 3.1z" />
        </svg>
      );
    case "sun":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4.2" />
          <line x1="12" y1="2.5" x2="12" y2="5" />
          <line x1="12" y1="19" x2="12" y2="21.5" />
          <line x1="2.5" y1="12" x2="5" y2="12" />
          <line x1="19" y1="12" x2="21.5" y2="12" />
          <line x1="5.3" y1="5.3" x2="7.1" y2="7.1" />
          <line x1="16.9" y1="16.9" x2="18.7" y2="18.7" />
          <line x1="18.7" y1="5.3" x2="16.9" y2="7.1" />
          <line x1="7.1" y1="16.9" x2="5.3" y2="18.7" />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Returns anchor props that open a talent's official YouTube channel in a new tab on desktop,
 * trigger Universal Links on iOS, and open the native YouTube app via intent:// on Android.
 */
export function getYouTubeChannelLinkProps(url, userAgent) {
  if (!url) return null;
  const ua = userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  const isAndroid = /Android/i.test(ua);
  if (isAndroid) {
    const stripped = String(url).replace(/^https?:\/\//i, "");
    const fallback = encodeURIComponent(url);
    return {
      href: `intent://${stripped}#Intent;package=com.google.android.youtube;scheme=https;S.browser_fallback_url=${fallback};end`,
    };
  }
  return {
    href: url,
    target: "_blank",
    rel: "noopener noreferrer",
  };
}

/* Single clean skewed header band — no decorative code stubs */
export function SkewBand({ tone = "ink", right, children, className = "" }) {
  return (
    <div className={`op-band op-band-${tone} ${className}`}>
      <span className="op-band-body">
        <span className="op-band-inner">{children}</span>
        {right !== undefined && right !== null && right !== "" && (
          <span className="op-band-r mono">{right}</span>
        )}
      </span>
    </div>
  );
}

/* Modeled on .r2-gauge (-24deg segmented tactical meter) */
export function SegGauge({ value, max = 1, tone = "cyan", seg = true, label = "meter", height = 10 }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1e-6, max)) * 100));
  return (
    <span
      className={`op-gauge ${seg ? "is-seg" : ""}`}
      data-tone={tone}
      style={{ height }}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
    >
      <i style={{ width: `${Math.max(value > 0 ? 3 : 0, pct)}%` }} />
    </span>
  );
}

/* Modeled on .r2-num */
export function BigNum({ label, value, unit, tone = "ink", size = "md" }) {
  return (
    <span className={`op-num op-num-${size}`} data-tone={tone}>
      {label && <small>{label}</small>}
      <b>{value}</b>
      {unit && <em>{unit}</em>}
    </span>
  );
}

/* Deterministic crisp barcode echoing demo's .r2-barcode */
export function Barcode({ text = "OP-2026-1228", height = 16, className = "" }) {
  const bars = [];
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 36; i++) {
    hash ^= i * 17 + 13;
    hash = Math.imul(hash, 16777619);
    const on = (hash & 3) !== 0;
    const w = (hash & 7) === 0 ? 3 : (hash & 3) === 1 ? 2 : 1;
    bars.push(
      <span
        key={i}
        style={{
          width: w,
          background: on ? "currentColor" : "transparent",
        }}
      />
    );
  }
  return (
    <span className={`op-barcode ${className}`} style={{ height }} aria-hidden="true">
      {bars}
    </span>
  );
}

export function TickRuler({ count = 40, className = "" }) {
  return <i className={`op-ruler ${className}`} aria-hidden="true" style={{ "--ticks": count }} />;
}

/* VTuber avatar tile with local official portrait + deterministic colored monogram fallback */
export function VtuberAvatar({ suspect, size = 48, className = "", showRole = false }) {
  const src = suspect?.avatar;
  const accent = suspect?.accentColor || "#38d6ff";
  const initials = (suspect?.nameEn || "??")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <span
      className={`op-avatar ${className}`}
      style={{
        width: size,
        height: size,
        "--accent": accent,
      }}
    >
      {src ? (
        <img
          src={src}
          alt={suspect?.nameEn || suspect?.nameJa || "VTuber"}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="op-avatar-fallback">{initials}</span>
      )}
      {showRole && suspect?.officerRole && (
        <span className={`op-role-pip ${suspect.officerRole === "CHIEF" ? "is-chief" : "is-officer"}`}>
          {suspect.officerRole}
        </span>
      )}
    </span>
  );
}

/* Chamfered plate corner badge SVG (matching demo's .r13u-tk-bg triangle accent) */
export function CornerAccent({ color = "#38d6ff", size = 14 }) {
  return (
    <svg
      className="op-corner-accent"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <polygon points={`0,0 ${size},0 0,${size}`} fill={color} />
    </svg>
  );
}
