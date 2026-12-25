// Centralized dynamic 3D layout solver for native-pixel (scale = 1.0) desktop stages.
// Every view computes exact non-overlapping card rectangles from the real viewport size (sw x sh)
// so desktop browsers stay in crisp 3D physical mode at any laptop/DPI height without scaling down.

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function rect(left, top, w, h) {
  const rw = Math.max(40, Math.round(w));
  const rh = Math.max(32, Math.round(h));
  return {
    x: Math.round(left + rw * 0.5),
    y: Math.round(top + rh * 0.5),
    w: rw,
    h: rh,
  };
}

export function computeStageLayout(sw, sh) {
  const compact = sh < 660 || sw < 1180;
  const padX = sw < 1100 ? 10 : 18;
  const padTop = compact ? 8 : 16;
  const padBot = compact ? 8 : 14;
  const gap = compact ? 10 : 14;
  const barH = compact ? 32 : 38;
  const mainH = Math.max(400, sh - padTop - padBot - barH - gap);

  const hqMenuW = clamp(Math.round(sw * 0.19), 196, 290);
  const subMenuW = clamp(Math.round(sw * 0.155), 172, 224);

  const chrome = {
    menuHq: rect(padX, padTop, hqMenuW, mainH),
    menuRail: rect(padX, padTop, subMenuW, mainH),
    bottomBar: rect(padX, sh - padBot - barH, sw - padX * 2, barH),
  };

  // 01 // HQ Overview
  const hqLeft = padX + hqMenuW + gap;
  const hqW = sw - padX - hqLeft;
  const timelineH = clamp(Math.round(mainH * 0.215), 108, 148);
  const upperH = mainH - timelineH - gap;
  const rightColW = clamp(Math.round(hqW * 0.31), 258, 360);
  const leftColW = hqW - rightColW - gap;
  const heroH = clamp(Math.round(upperH * 0.42), 132, 248);
  const wantedH = upperH - heroH - gap;
  const badgeH = clamp(Math.round(upperH * 0.165), 60, 102);
  const kpiH = clamp(Math.round((upperH - badgeH - gap * 2) * 0.45), 120, 174);
  const featH = Math.max(92, upperH - badgeH - kpiH - gap * 2);

  const hq = {
    badge: rect(hqLeft + leftColW + gap, padTop, rightColW, badgeH),
    hero: rect(hqLeft, padTop, leftColW, heroH),
    wanted: rect(hqLeft, padTop + heroH + gap, leftColW, wantedH),
    kpis: rect(hqLeft + leftColW + gap, padTop + badgeH + gap, rightColW, kpiH),
    featured: rect(hqLeft + leftColW + gap, padTop + badgeH + gap + kpiH + gap, rightColW, featH),
    timeline: rect(hqLeft, padTop + upperH + gap, hqW, timelineH),
  };

  // Shared sub-route workspace bounds (02–05)
  const subLeft = padX + subMenuW + gap;
  const subW = sw - padX - subLeft;

  // 02 // Clips (Evidence Theater)
  const deckW = clamp(Math.round(subW * 0.35), 288, 440);
  const rightW = subW - deckW - gap;
  const monH = Math.round((mainH - gap) * 0.60);
  const ctxH = mainH - gap - monH;
  const evidence = {
    deck: rect(subLeft, padTop, deckW, mainH),
    monitor: rect(subLeft + deckW + gap, padTop, rightW, monH),
    context: rect(subLeft + deckW + gap, padTop + monH + gap, rightW, ctxH),
  };

  // 03 // Suspects
  const dossierW = Math.round((subW - gap) * 0.47);
  const reportsW = subW - gap - dossierW;
  const suspects = {
    wall: rect(subLeft, padTop, subW, mainH),
    dossier: rect(subLeft, padTop, dossierW, mainH),
    reports: rect(subLeft + dossierW + gap, padTop, reportsW, mainH),
  };

  // 04 // Stats
  const statsLeftW = Math.round((subW - gap) * 0.495);
  const statsRightW = subW - gap - statsLeftW;
  const statsTopH = Math.round((mainH - gap) * 0.49);
  const statsBotH = mainH - gap - statsTopH;
  const stats = {
    crimes: rect(subLeft, padTop, statsLeftW, statsTopH),
    divisions: rect(subLeft + statsLeftW + gap, padTop, statsRightW, statsTopH),
    time: rect(subLeft, padTop + statsTopH + gap, statsLeftW, statsBotH),
    viral: rect(subLeft + statsLeftW + gap, padTop + statsTopH + gap, statsRightW, statsBotH),
  };

  // 05 // Archive
  const ledgerW = Math.round((subW - gap) * 0.48);
  const folderW = subW - gap - ledgerW;
  const archive = {
    ledger: rect(subLeft, padTop, ledgerW, mainH),
    folder: rect(subLeft + ledgerW + gap, padTop, folderW, mainH),
  };

  return { compact, chrome, hq, evidence, suspects, stats, archive };
}
