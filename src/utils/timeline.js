// Timeline math, easing, tracing lines, and cursor helpers for final hero

export const DESIGN_W = 1280;
export const DESIGN_H = 720;

export function easeOutCubic(t) {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return 1 - Math.pow(1 - c, 3);
}

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function progressBetween(time, start, end) {
  if (time <= start) return 0;
  if (time >= end) return 1;
  return (time - start) / (end - start);
}

// Tracing lines on 1280x720 canvas (1px white at 22% opacity, behind everything)
export const TRACING_LINES = [
  [
    { x: -20, y: 430 },
    { x: 120, y: 350 },
    { x: 400, y: 270 },
    { x: 470, y: 250 },
  ],
  [
    { x: 470, y: 190 },
    { x: 462, y: 420 },
    { x: 468, y: 640 },
  ],
  [
    { x: 720, y: 270 },
    { x: 860, y: 215 },
    { x: 960, y: 330 },
    { x: 1070, y: 240 },
    { x: 1190, y: 150 },
  ],
];

// Build-in definitions
export const BUILD_INS = {
  greeting: { start: 2.0, offsetX: -46, offsetY: 22 },
  headline1: { start: 2.4, offsetX: 0, offsetY: 50 },
  headline2: { start: 2.7, offsetX: 0, offsetY: 50 },
  headline3: { start: 3.0, offsetX: 0, offsetY: 50 },
  roles: { start: 3.4, offsetX: -34, offsetY: 20 },
  description: { start: 3.6, offsetX: -34, offsetY: -20 },
  button: { start: 3.9, offsetX: 40, offsetY: 30 },
};

/**
 * Computes build-in animation state for a DOM element at elapsed time `time` (seconds).
 * Build-in cursors, selection boxes, carets, sparkles, and guides are gone by 5.4s.
 */
export function getBuildInState(time, cfg, reducedMotion) {
  if (reducedMotion || time > 5.4) {
    return {
      opacity: 1,
      dx: 0,
      dy: 0,
      boxOpacity: 0,
      guidesOpacity: 0,
      caretVisible: false,
      sparklesOpacity: 0,
      cursor: null,
    };
  }

  const t = cfg.start;
  if (time < t) {
    return {
      opacity: 0,
      dx: cfg.offsetX,
      dy: cfg.offsetY,
      boxOpacity: 0,
      guidesOpacity: 0,
      caretVisible: false,
      sparklesOpacity: 0,
      cursor: null,
    };
  }

  const fadeP = easeOutCubic(progressBetween(time, t, t + 0.25));
  const dragP = easeOutCubic(progressBetween(time, t + 0.35, t + 0.9));
  const dx = cfg.offsetX * (1 - dragP);
  const dy = cfg.offsetY * (1 - dragP);

  let boxOpacity = 0;
  if (time >= t && time <= t + 1.4) {
    if (time < t + 0.2) {
      boxOpacity = easeOutCubic(progressBetween(time, t, t + 0.2));
    } else if (time <= t + 1.0) {
      boxOpacity = 1;
    } else {
      boxOpacity = 1 - easeOutCubic(progressBetween(time, t + 1.0, t + 1.4));
    }
  }

  let guidesOpacity = 0;
  if (time >= t + 0.15 && time <= t + 1.3) {
    if (time < t + 0.35) {
      guidesOpacity = easeOutCubic(progressBetween(time, t + 0.15, t + 0.35));
    } else if (time <= t + 0.9) {
      guidesOpacity = 1;
    } else {
      guidesOpacity = 1 - easeOutCubic(progressBetween(time, t + 0.9, t + 1.3));
    }
  }

  const caretVisible = boxOpacity > 0.15 && Math.floor((time - t) * 4) % 2 === 0;
  const sparklesOpacity = boxOpacity;

  let cursor = null;
  if (time >= t && time <= t + 1.3) {
    if (time < t + 0.35) {
      const p = easeOutCubic(progressBetween(time, t, t + 0.35));
      cursor = {
        relX: 180 * (1 - p),
        relY: -150 * (1 - p),
        opacity: clamp01(p * 2.5),
      };
    } else if (time <= t + 0.9) {
      cursor = { relX: 0, relY: 0, opacity: 1 };
    } else {
      const p = easeOutCubic(progressBetween(time, t + 0.9, t + 1.3));
      cursor = {
        relX: 220 * p,
        relY: -180 * p,
        opacity: 1 - p,
      };
    }
  }

  return {
    opacity: fadeP,
    dx,
    dy,
    boxOpacity,
    guidesOpacity,
    caretVisible,
    sparklesOpacity,
    cursor,
  };
}

// 10 extra white cursors: fade in 2.0..3.0s, drift ~45x30px, then transition (4.9..6.0s) to follow mouse
export const EXTRA_CURSORS = [
  { baseX: 220, baseY: 95, ampX: 22, ampY: 15, freqX: 0.42, freqY: 0.33, phase: 0.2 },
  { baseX: 560, baseY: 115, ampX: 20, ampY: 14, freqX: 0.39, freqY: 0.45, phase: 0.8 },
  { baseX: 720, baseY: 150, ampX: 21, ampY: 14, freqX: 0.37, freqY: 0.47, phase: 1.4 },
  { baseX: 760, baseY: 300, ampX: 24, ampY: 15, freqX: 0.31, freqY: 0.41, phase: 2.1 },
  { baseX: 700, baseY: 440, ampX: 21, ampY: 15, freqX: 0.45, freqY: 0.29, phase: 2.8 },
  { baseX: 1170, baseY: 140, ampX: 23, ampY: 14, freqX: 0.36, freqY: 0.44, phase: 3.4 },
  { baseX: 1185, baseY: 330, ampX: 22, ampY: 15, freqX: 0.40, freqY: 0.32, phase: 4.1 },
  { baseX: 690, baseY: 600, ampX: 23, ampY: 15, freqX: 0.34, freqY: 0.39, phase: 4.7 },
  { baseX: 340, baseY: 645, ampX: 20, ampY: 14, freqX: 0.43, freqY: 0.35, phase: 5.3 },
  { baseX: 1150, baseY: 560, ampX: 22, ampY: 15, freqX: 0.38, freqY: 0.42, phase: 5.9 },
];

/**
 * Samples a point at `targetDist` pixels along a recorded mouse path (path[0] = latest).
 */
export function samplePathAtDistance(path, targetDist, fallback) {
  if (!path || path.length === 0) return fallback;
  if (path.length === 1 || targetDist <= 0) return path[0];

  let accum = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const p0 = path[i];
    const p1 = path[i + 1];
    const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    if (accum + segLen >= targetDist && segLen > 0.001) {
      const f = (targetDist - accum) / segLen;
      return {
        x: p0.x + (p1.x - p0.x) * f,
        y: p0.y + (p1.y - p0.y) * f,
      };
    }
    accum += segLen;
  }
  return path[path.length - 1];
}
