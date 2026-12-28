// Particle portrait generator from /me.png

const COLOR_STOPS = [
  { t: 0.0, r: 22, g: 6, b: 8 },       // #160608
  { t: 0.12, r: 58, g: 10, b: 16 },    // #3A0A10
  { t: 0.35, r: 150, g: 22, b: 36 },   // #961624
  { t: 0.6, r: 235, g: 70, b: 72 },    // #EB4648
  { t: 0.82, r: 255, g: 170, b: 160 }, // #FFAAA0
  { t: 1.0, r: 250, g: 244, b: 238 },  // #FAF4EE
];

const EDGE_COLOR = { r: 200, g: 30, b: 45 }; // #C81E2D

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function sampleColorRamp(v) {
  const t = clamp01(v);
  for (let i = 0; i < COLOR_STOPS.length - 1; i++) {
    const a = COLOR_STOPS[i];
    const b = COLOR_STOPS[i + 1];
    if (t >= a.t && t <= b.t) {
      const f = (t - a.t) / (b.t - a.t);
      return {
        r: Math.round(a.r + (b.r - a.r) * f),
        g: Math.round(a.g + (b.g - a.g) * f),
        b: Math.round(a.b + (b.b - a.b) * f),
      };
    }
  }
  const last = COLOR_STOPS[COLOR_STOPS.length - 1];
  return { r: last.r, g: last.g, b: last.b };
}

// Deterministic PRNG so particle scatter/stagger looks consistent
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

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Generates particle array in 1280x720 design coordinates (or custom target box).
 * @param {HTMLImageElement} img
 * @param {Object} opts
 * @param {number} opts.canvasW - Design width (1280 desktop, or mobile width)
 * @param {number} opts.canvasH - Design height (720 desktop, or mobile height)
 * @param {number} opts.headCenterX - Target X for head center (default 640)
 * @param {number} opts.topY - Target Y for top of hair (default 90)
 * @param {number} opts.bottomY - Target Y for bottom of photo (default 690)
 * @param {number} opts.step - Sampling grid step in px (4 desktop, 6 mobile)
 */
export function buildPortraitParticles(
  img,
  {
    canvasW = 1280,
    canvasH = 720,
    headCenterX = 640,
    topY = 90,
    bottomY = 690,
    step = 4,
  } = {}
) {
  // 1. Draw source image at its native resolution to find opaque bounds & head center
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = img.naturalWidth || img.width;
  srcCanvas.height = img.naturalHeight || img.height;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  srcCtx.drawImage(img, 0, 0);
  const srcData = srcCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height).data;

  let minY = srcCanvas.height;
  let maxY = 0;
  let minX = srcCanvas.width;
  let maxX = 0;

  for (let y = 0; y < srcCanvas.height; y++) {
    for (let x = 0; x < srcCanvas.width; x++) {
      const a = srcData[(y * srcCanvas.width + x) * 4 + 3];
      if (a >= 128) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }

  // Compute horizontal center of the head (top 28% of opaque height)
  const headScanMaxY = minY + Math.round((maxY - minY) * 0.28);
  let headSumX = 0;
  let headCount = 0;
  for (let y = minY; y <= headScanMaxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = srcData[(y * srcCanvas.width + x) * 4 + 3];
      if (a >= 128) {
        headSumX += x;
        headCount++;
      }
    }
  }
  const srcHeadCenterX = headCount > 0 ? headSumX / headCount : (minX + maxX) / 2;

  // 2. Render into design-sized offscreen canvas with hair top at topY, bottom near bottomY, head at headCenterX
  const off = document.createElement('canvas');
  off.width = canvasW;
  off.height = canvasH;
  const offCtx = off.getContext('2d', { willReadFrequently: true });

  const targetHeight = bottomY - topY;
  const srcHeight = Math.max(1, maxY - minY);
  const scale = targetHeight / srcHeight;

  const drawW = srcCanvas.width * scale;
  const drawH = srcCanvas.height * scale;
  const drawX = headCenterX - srcHeadCenterX * scale;
  const drawY = topY - minY * scale;

  offCtx.drawImage(srcCanvas, drawX, drawY, drawW, drawH);
  const imgData = offCtx.getImageData(0, 0, canvasW, canvasH);
  const px = imgData.data;

  const totalPx = canvasW * canvasH;
  const gray = new Float32Array(totalPx);
  const alpha = new Uint8Array(totalPx);

  for (let i = 0; i < totalPx; i++) {
    const idx = i * 4;
    alpha[i] = px[idx + 3];
    if (alpha[i] >= 128) {
      gray[i] = (0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2]) / 255;
    }
  }

  // 3. Local contrast boost using separable box blur (radius 10)
  const radius = 10;
  const tmpBlur = new Float32Array(totalPx);
  const localMean = new Float32Array(totalPx);

  // Horizontal pass
  for (let y = 0; y < canvasH; y++) {
    const rowOffset = y * canvasW;
    for (let x = 0; x < canvasW; x++) {
      if (alpha[rowOffset + x] < 128) continue;
      let sum = 0;
      let cnt = 0;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(canvasW - 1, x + radius);
      for (let xx = x0; xx <= x1; xx++) {
        if (alpha[rowOffset + xx] >= 128) {
          sum += gray[rowOffset + xx];
          cnt++;
        }
      }
      tmpBlur[rowOffset + x] = cnt > 0 ? sum / cnt : gray[rowOffset + x];
    }
  }

  // Vertical pass
  for (let y = 0; y < canvasH; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(canvasH - 1, y + radius);
    for (let x = 0; x < canvasW; x++) {
      const idx = y * canvasW + x;
      if (alpha[idx] < 128) continue;
      let sum = 0;
      let cnt = 0;
      for (let yy = y0; yy <= y1; yy++) {
        const i2 = yy * canvasW + x;
        if (alpha[i2] >= 128) {
          sum += tmpBlur[i2];
          cnt++;
        }
      }
      localMean[idx] = cnt > 0 ? sum / cnt : gray[idx];
    }
  }

  // Apply local contrast boost
  const contrasted = new Float32Array(totalPx);
  for (let i = 0; i < totalPx; i++) {
    if (alpha[i] < 128) continue;
    contrasted[i] = clamp01(gray[i] + 0.45 * (gray[i] - localMean[i]));
  }

  // Slight 3x3 unsharp mask + gamma 0.68
  const processed = new Float32Array(totalPx);
  for (let y = 0; y < canvasH; y++) {
    for (let x = 0; x < canvasW; x++) {
      const idx = y * canvasW + x;
      if (alpha[idx] < 128) continue;

      let sum = 0;
      let cnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= canvasH) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= canvasW) continue;
          const i2 = yy * canvasW + xx;
          if (alpha[i2] >= 128) {
            sum += contrasted[i2];
            cnt++;
          }
        }
      }
      const blur3 = cnt > 0 ? sum / cnt : contrasted[idx];
      const sharp = clamp01(contrasted[idx] + 0.35 * (contrasted[idx] - blur3));
      processed[idx] = Math.pow(sharp, 0.68);
    }
  }

  // 4. Sample every `step` px (skip alpha < 50%, i.e. < 128)
  const rand = mulberry32(4219);
  const particles = [];
  const edgeRadius = 5;
  const edgeRadiusSq = edgeRadius * edgeRadius;
  const actualBottomY = Math.round(drawY + maxY * scale);

  for (let y = 0; y < canvasH; y += step) {
    for (let x = 0; x < canvasW; x += step) {
      const idx = y * canvasW + x;
      if (alpha[idx] < 128) continue;

      // Check outer 5px silhouette edge (not the bottom)
      let isEdge = false;
      if (y < actualBottomY - 6) {
        outer: for (let dy = -edgeRadius; dy <= edgeRadius; dy++) {
          const yy = y + dy;
          for (let dx = -edgeRadius; dx <= edgeRadius; dx++) {
            if (dx * dx + dy * dy > edgeRadiusSq) continue;
            const xx = x + dx;
            if (xx < 0 || xx >= canvasW || yy < 0 || yy >= canvasH || alpha[yy * canvasW + xx] < 128) {
              isEdge = true;
              break outer;
            }
          }
        }
      }

      const color = isEdge ? EDGE_COLOR : sampleColorRamp(processed[idx]);

      // Scattered start position (~230px spread)
      const angle = rand() * Math.PI * 2;
      const dist = (0.2 + 0.8 * Math.sqrt(rand())) * 230;
      const sx = x + Math.cos(angle) * dist;
      const sy = y + Math.sin(angle) * dist;

      particles.push({
        tx: x,
        ty: y,
        sx,
        sy,
        ox: 0,
        oy: 0,
        wait: rand() * 0.9,
        r: color.r,
        g: color.g,
        b: color.b,
        phaseX: rand() * Math.PI * 2,
        phaseY: rand() * Math.PI * 2,
        freqX: 0.6 + rand() * 0.6,
        freqY: 0.5 + rand() * 0.6,
      });
    }
  }

  return particles;
}
