// Dot-sampled icons for Services: globe, sparkle, bug, people, briefcase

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

export const ICON_SIZE = 72;

function drawIconShape(ctx, kind) {
  ctx.clearRect(0, 0, ICON_SIZE, ICON_SIZE);
  ctx.strokeStyle = '#FF2E3E';
  ctx.fillStyle = '#FF2E3E';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const c = ICON_SIZE / 2;

  if (kind === 'globe') {
    ctx.beginPath();
    ctx.arc(c, c, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(c, c, 10, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c - 22, c);
    ctx.lineTo(c + 22, c);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c - 18, c - 10);
    ctx.lineTo(c + 18, c - 10);
    ctx.moveTo(c - 18, c + 10);
    ctx.lineTo(c + 18, c + 10);
    ctx.stroke();
  } else if (kind === 'sparkle') {
    // Main 4-point star
    ctx.beginPath();
    ctx.moveTo(c - 4, 12);
    ctx.quadraticCurveTo(c - 4, c - 4, 12, c - 2);
    ctx.quadraticCurveTo(c - 4, c, c - 4, 58);
    ctx.quadraticCurveTo(c - 4, c, 52, c - 2);
    ctx.quadraticCurveTo(c - 4, c - 4, c - 4, 12);
    ctx.closePath();
    ctx.stroke();
    // Small secondary sparkle
    ctx.beginPath();
    ctx.moveTo(54, 14);
    ctx.lineTo(54, 26);
    ctx.moveTo(48, 20);
    ctx.lineTo(60, 20);
    ctx.stroke();
  } else if (kind === 'bug') {
    // Body
    ctx.beginPath();
    ctx.ellipse(c, c + 3, 13, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Head
    ctx.beginPath();
    ctx.arc(c, c - 14, 7, Math.PI, 0);
    ctx.stroke();
    // Antennae
    ctx.beginPath();
    ctx.moveTo(c - 4, c - 20);
    ctx.lineTo(c - 10, c - 26);
    ctx.moveTo(c + 4, c - 20);
    ctx.lineTo(c + 10, c - 26);
    ctx.stroke();
    // Center line
    ctx.beginPath();
    ctx.moveTo(c, c - 10);
    ctx.lineTo(c, c + 19);
    ctx.stroke();
    // Legs
    for (const dy of [-4, 4, 12]) {
      ctx.beginPath();
      ctx.moveTo(c - 13, c + dy);
      ctx.lineTo(c - 23, c + dy + (dy > 0 ? 3 : -2));
      ctx.moveTo(c + 13, c + dy);
      ctx.lineTo(c + 23, c + dy + (dy > 0 ? 3 : -2));
      ctx.stroke();
    }
  } else if (kind === 'people') {
    // Left person
    ctx.beginPath();
    ctx.arc(27, 25, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(27, 50, 14, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    // Right person
    ctx.beginPath();
    ctx.arc(46, 27, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(46, 50, 12, Math.PI * 1.15, Math.PI * 1.95);
    ctx.stroke();
  } else if (kind === 'briefcase') {
    // Case body
    ctx.beginPath();
    ctx.roundRect(14, 24, 44, 30, 5);
    ctx.stroke();
    // Handle
    ctx.beginPath();
    ctx.roundRect(27, 15, 18, 9, 3);
    ctx.stroke();
    // Clasp line
    ctx.beginPath();
    ctx.moveTo(14, 36);
    ctx.lineTo(58, 36);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, 36, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Builds dot array for a service icon with scattered cloud origins.
 */
export function buildServiceIconDots(kind, seed = 300) {
  const off = document.createElement('canvas');
  off.width = ICON_SIZE;
  off.height = ICON_SIZE;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  drawIconShape(ctx, kind);

  const data = ctx.getImageData(0, 0, ICON_SIZE, ICON_SIZE).data;
  const rand = mulberry32(seed);
  const dots = [];
  const step = 3;

  for (let y = 0; y < ICON_SIZE; y += step) {
    for (let x = 0; x < ICON_SIZE; x += step) {
      const idx = (y * ICON_SIZE + x) * 4;
      const a = data[idx + 3];
      if (a < 90) continue;

      const angle = rand() * Math.PI * 2;
      const dist = (0.3 + 0.7 * Math.sqrt(rand())) * 46;
      dots.push({
        tx: x,
        ty: y,
        sx: x + Math.cos(angle) * dist,
        sy: y + Math.sin(angle) * dist,
        wait: rand() * 0.25,
      });
    }
  }
  return dots;
}
