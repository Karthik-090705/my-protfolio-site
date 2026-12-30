// Developer sprite dot sampler: 8 frames side-by-side (each 640x600) in /developer_sprite_v2.png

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

export const FRAME_W = 640;
export const FRAME_H = 600;
export const FRAME_COUNT = 8;

/**
 * Samples each of the 8 frames every 3px, skipping transparent pixels,
 * brightening very dark pixels, and pairing each dot position with
 * deterministic cloud scatter + swirl parameters.
 */
export function buildDeveloperSpriteDots(img) {
  const off = document.createElement('canvas');
  off.width = FRAME_W * FRAME_COUNT;
  off.height = FRAME_H;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, off.width, off.height);

  const step = 3;
  const rand = mulberry32(7331);
  const frames = [];

  // Build deterministic scatter offsets keyed by (x, y) so all 8 frames share the same particle origins
  const scatterMap = new Map();
  const getScatter = (x, y) => {
    const key = y * FRAME_W + x;
    let entry = scatterMap.get(key);
    if (!entry) {
      const angle = rand() * Math.PI * 2;
      const dist = (0.25 + 0.75 * Math.sqrt(rand())) * 240;
      const swirl = (rand() - 0.5) * 2.2;
      const wait = rand() * 0.25;
      entry = {
        sx: x + Math.cos(angle) * dist,
        sy: y + Math.sin(angle) * dist,
        swirl,
        wait,
      };
      scatterMap.set(key, entry);
    }
    return entry;
  };

  for (let f = 0; f < FRAME_COUNT; f++) {
    const imgData = ctx.getImageData(f * FRAME_W, 0, FRAME_W, FRAME_H);
    const px = imgData.data;
    const dots = [];

    for (let y = 0; y < FRAME_H; y += step) {
      for (let x = 0; x < FRAME_W; x += step) {
        const idx = (y * FRAME_W + x) * 4;
        const a = px[idx + 3];
        if (a < 40) continue;

        let r = px[idx];
        let g = px[idx + 1];
        let b = px[idx + 2];

        // Brighten very dark pixels so silhouette details remain visible on #000000
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum < 48) {
          const boost = 48 - lum;
          r = Math.min(255, Math.round(r + boost * 0.85));
          g = Math.min(255, Math.round(g + boost * 0.55));
          b = Math.min(255, Math.round(b + boost * 0.55));
        }

        const sc = getScatter(x, y);
        dots.push({
          tx: x,
          ty: y,
          sx: sc.sx,
          sy: sc.sy,
          swirl: sc.swirl,
          wait: sc.wait,
          r,
          g,
          b,
          a,
        });
      }
    }
    frames.push(dots);
  }

  return frames;
}
