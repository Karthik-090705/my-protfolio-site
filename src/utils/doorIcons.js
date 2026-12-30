// Dotted icons for the 4 doors: code (</>), neural network, "Py", phone

export const DOOR_ICON_SIZE = 88;

function drawDoorIcon(ctx, kind) {
  ctx.clearRect(0, 0, DOOR_ICON_SIZE, DOOR_ICON_SIZE);
  ctx.strokeStyle = '#FF2E3E';
  ctx.fillStyle = '#FF2E3E';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const c = DOOR_ICON_SIZE / 2;

  if (kind === 'code') {
    // < / >
    ctx.beginPath();
    ctx.moveTo(28, 30);
    ctx.lineTo(14, c);
    ctx.lineTo(28, 58);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(60, 30);
    ctx.lineTo(74, c);
    ctx.lineTo(60, 58);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(50, 22);
    ctx.lineTo(38, 66);
    ctx.stroke();
  } else if (kind === 'neural') {
    const left = [
      { x: 18, y: 24 },
      { x: 18, y: 44 },
      { x: 18, y: 64 },
    ];
    const mid = [
      { x: 44, y: 31 },
      { x: 44, y: 57 },
    ];
    const right = [{ x: 70, y: 44 }];

    ctx.lineWidth = 2.6;
    for (const a of left) {
      for (const b of mid) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    for (const a of mid) {
      for (const b of right) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    for (const pt of [...left, ...mid, ...right]) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'py') {
    ctx.font = '900 44px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Py', c, c + 2);
  } else if (kind === 'phone') {
    ctx.beginPath();
    ctx.roundRect(26, 12, 36, 64, 7);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(39, 20);
    ctx.lineTo(49, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, 67, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function buildDoorIconDots(kind) {
  const off = document.createElement('canvas');
  off.width = DOOR_ICON_SIZE;
  off.height = DOOR_ICON_SIZE;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  drawDoorIcon(ctx, kind);

  const data = ctx.getImageData(0, 0, DOOR_ICON_SIZE, DOOR_ICON_SIZE).data;
  const dots = [];
  const step = 3.5;

  for (let y = 0; y < DOOR_ICON_SIZE; y += step) {
    for (let x = 0; x < DOOR_ICON_SIZE; x += step) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      const a = data[(iy * DOOR_ICON_SIZE + ix) * 4 + 3];
      if (a >= 90) {
        dots.push({ x: ix, y: iy });
      }
    }
  }
  return dots;
}
