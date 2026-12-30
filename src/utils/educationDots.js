// Dot generator for Education S-curve path and dot-sampled years (2021, 2023, 2027)

// Mostly #FF2E3E and #C4162A, with a few pink (#FFAAA0) and off-white (#FAF4EE)
const PALETTE = [
  { r: 255, g: 46, b: 62 },   // #FF2E3E
  { r: 255, g: 46, b: 62 },   // #FF2E3E
  { r: 255, g: 46, b: 62 },   // #FF2E3E
  { r: 196, g: 22, b: 42 },   // #C4162A
  { r: 196, g: 22, b: 42 },   // #C4162A
  { r: 196, g: 22, b: 42 },   // #C4162A
  { r: 255, g: 170, b: 160 }, // #FFAAA0 (few pink)
  { r: 250, g: 244, b: 238 }, // #FAF4EE (few off-white)
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Catmull-Rom / smooth S-curve evaluation through 4 control points
export const DESKTOP_NODES = [
  { x: -20, y: 660 },
  { x: 250, y: 575 },
  { x: 640, y: 470 },
  { x: 1030, y: 365 },
];

export const GRADUATION_POINT = { x: 1250, y: 295 };

/**
 * Evaluates smooth cubic S-curve point for segment `segIdx` (0, 1, 2) at local t in [0, 1].
 */
export function evalSegmentCurve(segIdx, t) {
  const p0 = DESKTOP_NODES[segIdx];
  const p1 = DESKTOP_NODES[segIdx + 1];
  const dx = p1.x - p0.x;
  // Horizontal-tangent S-curve control points for smooth climbing wave
  const cp1x = p0.x + dx * 0.45;
  const cp1y = p0.y - 12;
  const cp2x = p0.x + dx * 0.55;
  const cp2y = p1.y + 12;

  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * cp1x + 3 * u * tt * cp2x + ttt * p1.x,
    y: uuu * p0.y + 3 * uu * t * cp1y + 3 * u * tt * cp2y + ttt * p1.y,
  };
}

/**
 * Builds ~520 dots per segment scattered within 3px of the S-curve.
 */
export function buildPathDots() {
  const rand = mulberry32(9103);
  const dots = [];
  const perSeg = 520;

  for (let seg = 0; seg < 3; seg++) {
    for (let i = 0; i < perSeg; i++) {
      const localT = i / (perSeg - 1);
      const pt = evalSegmentCurve(seg, localT);
      const angle = rand() * Math.PI * 2;
      const dist = rand() * 3;
      const color = PALETTE[Math.floor(rand() * PALETTE.length)];

      dots.push({
        seg,
        localT,
        tx: pt.x + Math.cos(angle) * dist,
        ty: pt.y + Math.sin(angle) * dist,
        ox: 0,
        oy: 0,
        r: color.r,
        g: color.g,
        b: color.b,
        phaseX: rand() * Math.PI * 2,
        phaseY: rand() * Math.PI * 2,
        freqX: 0.7 + rand() * 0.7,
        freqY: 0.7 + rand() * 0.7,
      });
    }
  }
  return dots;
}

/**
 * Samples text (e.g. "2021", "2023", "2027") every 4px in Inter 900 ~98px,
 * centered at (centerX, centerY), with scattered start positions (~150px away).
 */
export function buildYearDots(text, centerX, centerY, seed = 100) {
  const rand = mulberry32(seed);
  const w = 360;
  const h = 140;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 98px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);

  const data = ctx.getImageData(0, 0, w, h).data;
  const dots = [];
  const step = 4;

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const a = data[(y * w + x) * 4 + 3];
      if (a < 128) continue;

      const tx = centerX - w / 2 + x;
      const ty = centerY - h / 2 + y;
      const angle = rand() * Math.PI * 2;
      const dist = (0.3 + 0.7 * Math.sqrt(rand())) * 150;
      const color = PALETTE[Math.floor(rand() * PALETTE.length)];

      dots.push({
        tx,
        ty,
        sx: tx + Math.cos(angle) * dist,
        sy: ty + Math.sin(angle) * dist,
        ox: 0,
        oy: 0,
        wait: rand() * 0.25,
        r: color.r,
        g: color.g,
        b: color.b,
        phaseX: rand() * Math.PI * 2,
        phaseY: rand() * Math.PI * 2,
        freqX: 0.6 + rand() * 0.6,
        freqY: 0.6 + rand() * 0.6,
      });
    }
  }
  return dots;
}
