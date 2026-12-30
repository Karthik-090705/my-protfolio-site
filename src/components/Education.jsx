import { useEffect, useRef, useState } from 'react';
import { useReplayOnView } from '../hooks/useReplayOnView.js';
import {
  DESIGN_H,
  DESIGN_W,
  easeOutCubic,
  getBuildInState,
  progressBetween,
} from '../utils/timeline.js';
import {
  DESKTOP_NODES,
  GRADUATION_POINT,
  buildPathDots,
  buildYearDots,
  evalSegmentCurve,
} from '../utils/educationDots.js';
import SelectionOverlay, { ArrowCursorSvg } from './SelectionOverlay.jsx';
import './Education.css';

const HEADING_BUILD_IN = { start: 0.3, offsetX: -40, offsetY: 20 };

const CARDS = [
  {
    id: 0,
    year: '2021',
    dotYear: '2021',
    badge: 'Completed',
    badgeTone: 'green',
    title: '10th Grade',
    school: 'Victory High School',
    state: 'Telangana',
    x: 80,
    y: 365,
    nodeX: 250,
    nodeY: 575,
    yearCenterY: 642,
    buildStart: 2.1,
    offsetX: -30,
    offsetY: 28,
  },
  {
    id: 1,
    year: '2023',
    dotYear: '2023',
    badge: 'Completed',
    badgeTone: 'green',
    title: 'Intermediate',
    school: 'Aditya Junior College',
    state: 'Andhra Pradesh',
    x: 470,
    y: 260,
    nodeX: 640,
    nodeY: 470,
    yearCenterY: 538,
    buildStart: 4.2,
    offsetX: 0,
    offsetY: 32,
  },
  {
    id: 2,
    year: '2023\u20132027',
    dotYear: '2027',
    badge: 'In Progress',
    badgeTone: 'red',
    title: 'B.Tech',
    school: 'Sasi Institute of Technology and Engineering',
    state: 'Andhra Pradesh',
    x: 870,
    y: 155,
    nodeX: 1030,
    nodeY: 365,
    yearCenterY: 432,
    buildStart: 6.3,
    offsetX: 30,
    offsetY: 28,
  },
];

// Path drawing windows: [start, end] for each segment
const SEG_WINDOWS = [
  [1.2, 2.1],
  [3.3, 4.2],
  [5.4, 6.3],
];

function EducationContent({
  active,
  runId,
  reducedMotion,
  viewport,
  isMobile,
  scale,
  stageW,
  stageH,
  stageX,
  stageY,
  pathDotsRef,
  yearDotsRef,
  offscreenRef,
  imgDataRef,
  uint32Ref,
  mouseRef,
}) {
  const canvasRef = useRef(null);
  const headingRef = useRef(null);
  const cardRefs = useRef([]);
  const hoveredCardRef = useRef(-1);

  const [hoveredCard, setHoveredCard] = useState(-1);
  const [overlayState, setOverlayState] = useState(null);
  const [drawCursor, setDrawCursor] = useState(null);
  const [gradOpacity, setGradOpacity] = useState(reducedMotion ? 1 : 0);

  const handleCardEnter = (idx) => {
    if (isMobile) return;
    hoveredCardRef.current = idx;
    setHoveredCard(idx);
  };

  const handleCardLeave = () => {
    hoveredCardRef.current = -1;
    setHoveredCard(-1);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (!reducedMotion && (!active || runId === 0)) {
      if (headingRef.current) headingRef.current.style.opacity = '0';
      cardRefs.current.forEach((el) => {
        if (el) el.style.opacity = '0';
      });
      setOverlayState(null);
      setDrawCursor(null);
      setGradOpacity(0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    // Reset dot mouse offsets on each run
    for (let i = 0; i < pathDotsRef.current.length; i++) {
      pathDotsRef.current[i].ox = 0;
      pathDotsRef.current[i].oy = 0;
    }
    for (let yIdx = 0; yIdx < yearDotsRef.current.length; yIdx++) {
      const arr = yearDotsRef.current[yIdx];
      for (let i = 0; i < arr.length; i++) {
        arr[i].ox = 0;
        arr[i].oy = 0;
      }
    }

    let rafId = 0;
    let startTimestamp = null;
    let isDocVisible = !document.hidden;
    let pausedAt = null;
    let accumulatedPause = 0;
    let lastOverlayActive = true;

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(viewport.w * dpr);
      const targetH = Math.round(viewport.h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return dpr;
    };

    const renderFrame = (now) => {
      if (!isDocVisible) {
        rafId = 0;
        return;
      }

      if (startTimestamp === null) startTimestamp = now;
      const t = reducedMotion ? 10 : (now - startTimestamp - accumulatedPause) / 1000;

      const dpr = syncCanvasSize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewport.w, viewport.h);

      // 1. Heading & Cards build-ins
      const hState = getBuildInState(t, HEADING_BUILD_IN, reducedMotion);
      if (headingRef.current) {
        headingRef.current.style.opacity = String(hState.opacity);
        headingRef.current.style.transform = `translate3d(${hState.dx * scale}px, ${hState.dy * scale}px, 0)`;
      }

      const cardStates = CARDS.map((c) =>
        getBuildInState(
          t,
          { start: c.buildStart, offsetX: c.offsetX, offsetY: c.offsetY },
          reducedMotion
        )
      );
      cardStates.forEach((s, idx) => {
        const el = cardRefs.current[idx];
        if (!el) return;
        el.style.opacity = String(s.opacity);
        const lift = !isMobile && hoveredCardRef.current === idx ? -6 * scale : 0;
        el.style.transform = `translate3d(${s.dx * scale}px, ${s.dy * scale + lift}px, 0)`;
      });

      if (!reducedMotion && t <= 7.8) {
        setOverlayState({
          heading: hState,
          cards: cardStates,
        });
      } else if (lastOverlayActive) {
        lastOverlayActive = false;
        setOverlayState(null);
      }

      // 2. Desktop S-curve canvas dots, connectors, nodes, dashed graduation line
      if (!isMobile) {
        // Determine segment drawing progress & large white drawing cursor position
        const segProgress = SEG_WINDOWS.map(([s, e]) =>
          reducedMotion ? 1 : easeOutCubic(progressBetween(t, s, e))
        );

        let activeDrawPos = null;
        if (!reducedMotion) {
          for (let s = 0; s < 3; s++) {
            const [startT, endT] = SEG_WINDOWS[s];
            if (t >= startT && t <= endT) {
              const p = easeOutCubic(progressBetween(t, startT, endT));
              const pt = evalSegmentCurve(s, p);
              activeDrawPos = {
                x: stageX + pt.x * scale,
                y: stageY + pt.y * scale,
              };
              break;
            }
          }
        }
        setDrawCursor(activeDrawPos);

        // Travel pulse along path every 2s after all 3 stages finish (t >= 7.6s)
        const pulseActive = !reducedMotion && t >= 7.6;
        const pulseNorm = pulseActive ? ((t - 7.6) % 2.0) / 1.4 : -1; // 0..1 over 1.4s, then 0.6s gap

        // Render ImageData dots (path dots + year dots)
        const off = offscreenRef.current;
        const imgData = imgDataRef.current;
        const u32 = uint32Ref.current;

        if (off && imgData && u32) {
          const pW = off.width;
          const pH = off.height;
          u32.fill(0);

          const mx = (mouseRef.current.x - stageX) / scale;
          const my = (mouseRef.current.y - stageY) / scale;
          const mouseActive = mouseRef.current.active && !reducedMotion;
          const repR = 100;
          const repRSq = repR * repR;
          const repStrength = 60;
          const sqSize = 3;

          const drawSquare = (px, py, r, g, b, alpha) => {
            const ix = Math.round(px) - 1;
            const iy = Math.round(py) - 1;
            if (ix + sqSize < 0 || ix >= pW || iy + sqSize < 0 || iy >= pH) return;
            const a = Math.round(alpha * 255);
            const packed = (a << 24) | (b << 16) | (g << 8) | r;
            const yStart = iy < 0 ? 0 : iy;
            const yEnd = iy + sqSize > pH ? pH : iy + sqSize;
            const xStart = ix < 0 ? 0 : ix;
            const xEnd = ix + sqSize > pW ? pW : ix + sqSize;
            for (let yy = yStart; yy < yEnd; yy++) {
              const row = yy * pW;
              for (let xx = xStart; xx < xEnd; xx++) {
                u32[row + xx] = packed;
              }
            }
          };

          // Path dots
          const pDots = pathDotsRef.current;
          for (let i = 0; i < pDots.length; i++) {
            const d = pDots[i];
            const sp = segProgress[d.seg];
            if (d.localT > sp) continue;

            let px = d.tx;
            let py = d.ty;
            if (!reducedMotion) {
              px += Math.sin(t * d.freqX + d.phaseX) * 0.5;
              py += Math.cos(t * d.freqY + d.phaseY) * 0.5;

              let targetOx = 0;
              let targetOy = 0;
              if (mouseActive) {
                const dx = px - mx;
                const dy = py - my;
                const distSq = dx * dx + dy * dy;
                if (distSq < repRSq && distSq > 0.01) {
                  const dist = Math.sqrt(distSq);
                  const force = Math.pow(1 - dist / repR, 1.5) * repStrength;
                  targetOx = (dx / dist) * force;
                  targetOy = (dy / dist) * force;
                }
              }
              d.ox += (targetOx - d.ox) * 0.14;
              d.oy += (targetOy - d.oy) * 0.14;
              px += d.ox;
              py += d.oy;
            }

            // Bright pulse traveling up the path
            let r = d.r;
            let g = d.g;
            let b = d.b;
            if (pulseActive && pulseNorm >= 0 && pulseNorm <= 1) {
              const globalPathT = (d.seg + d.localT) / 3;
              const diff = Math.abs(globalPathT - pulseNorm);
              if (diff < 0.055) {
                const boost = 1 - diff / 0.055;
                r = Math.min(255, Math.round(r + (255 - r) * boost * 0.85));
                g = Math.min(255, Math.round(g + (220 - g) * boost * 0.85));
                b = Math.min(255, Math.round(b + (220 - b) * boost * 0.85));
              }
            }

            drawSquare(px, py, r, g, b, 1);
          }

          // Year dots (2021, 2023, 2027) — assemble over 1s after cursor reaches node
          for (let yIdx = 0; yIdx < CARDS.length; yIdx++) {
            const nodeReachT = CARDS[yIdx].buildStart;
            if (!reducedMotion && t < nodeReachT) continue;

            const assembleP = reducedMotion
              ? 1
              : easeOutCubic(progressBetween(t, nodeReachT, nodeReachT + 1.0));
            const arr = yearDotsRef.current[yIdx];

            for (let i = 0; i < arr.length; i++) {
              const d = arr[i];
              const localP = reducedMotion
                ? 1
                : easeOutCubic(
                    progressBetween(t, nodeReachT + d.wait, nodeReachT + d.wait + 0.85)
                  );
              let px = d.sx + (d.tx - d.sx) * localP;
              let py = d.sy + (d.ty - d.sy) * localP;

              if (!reducedMotion && localP > 0.9) {
                px += Math.sin(t * d.freqX + d.phaseX) * 0.3;
                py += Math.cos(t * d.freqY + d.phaseY) * 0.3;
              }

              if (mouseActive && localP > 0.5) {
                const dx = px - mx;
                const dy = py - my;
                const distSq = dx * dx + dy * dy;
                if (distSq < repRSq && distSq > 0.01) {
                  const dist = Math.sqrt(distSq);
                  const force = Math.pow(1 - dist / repR, 1.5) * repStrength;
                  d.ox += ((dx / dist) * force - d.ox) * 0.14;
                  d.oy += ((dy / dist) * force - d.oy) * 0.14;
                } else {
                  d.ox += (0 - d.ox) * 0.14;
                  d.oy += (0 - d.oy) * 0.14;
                }
              } else {
                d.ox += (0 - d.ox) * 0.14;
                d.oy += (0 - d.oy) * 0.14;
              }

              px += d.ox;
              py += d.oy;
              drawSquare(px, py, d.r, d.g, d.b, Math.min(1, assembleP * 1.4));
            }
          }

          off.getContext('2d').putImageData(imgData, 0, 0);
          ctx.drawImage(off, stageX, stageY, stageW, stageH);
        }

        // Vector overlays: vertical connectors, 10px nodes, dashed line to GRADUATION
        ctx.save();
        ctx.translate(stageX, stageY);
        ctx.scale(scale, scale);

        // Dashed path from node 3 (1030, 365) to GRADUATION (1250, 295) at 6.6..7.6s
        const dashP = reducedMotion ? 1 : easeOutCubic(progressBetween(t, 6.6, 7.6));
        if (dashP > 0) {
          const p3 = DESKTOP_NODES[3];
          const gx = p3.x + (GRADUATION_POINT.x - p3.x) * dashP;
          const gy = p3.y + (GRADUATION_POINT.y - p3.y) * dashP;

          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = 'rgba(255, 46, 62, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p3.x, p3.y);
          ctx.lineTo(gx, gy);
          ctx.stroke();
          ctx.restore();
        }
        setGradOpacity(dashP > 0.75 ? (dashP - 0.75) / 0.25 : 0);

        // Nodes and thin vertical lines to cards
        CARDS.forEach((card, idx) => {
          const reached = reducedMotion || t >= card.buildStart;
          if (!reached) return;

          const cardBottomY = card.y + 160;
          const isHov = hoveredCardRef.current === idx;

          // Thin vertical connector line
          ctx.strokeStyle = isHov
            ? 'rgba(255, 46, 62, 0.95)'
            : 'rgba(255, 46, 62, 0.45)';
          ctx.lineWidth = isHov ? 1.5 : 1;
          ctx.beginPath();
          ctx.moveTo(card.nodeX, card.nodeY);
          ctx.lineTo(card.nodeX, cardBottomY);
          ctx.stroke();

          // Pulse ring (brief on node 1 & 2, continuous on node 3)
          if (!reducedMotion) {
            const sinceReach = t - card.buildStart;
            let ringAlpha = 0;
            let ringR = 5;
            if (idx === 2) {
              const cycle = (sinceReach % 1.6) / 1.6;
              ringR = 5 + cycle * 16;
              ringAlpha = (1 - cycle) * 0.65;
            } else if (sinceReach >= 0 && sinceReach <= 1.2) {
              const cycle = sinceReach / 1.2;
              ringR = 5 + cycle * 16;
              ringAlpha = (1 - cycle) * 0.75;
            }
            if (ringAlpha > 0.01) {
              ctx.strokeStyle = `rgba(255, 46, 62, ${ringAlpha})`;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(card.nodeX, card.nodeY, ringR, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // 10px node (radius 5)
          ctx.fillStyle = isHov ? '#FAF4EE' : '#FF2E3E';
          ctx.beginPath();
          ctx.arc(card.nodeX, card.nodeY, isHov ? 6 : 5, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#FAF4EE';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(card.nodeX, card.nodeY, isHov ? 6 : 5, 0, Math.PI * 2);
          ctx.stroke();
        });

        ctx.restore();
      } else {
        setGradOpacity(1);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible && !rafId) {
        if (pausedAt !== null && startTimestamp !== null) {
          accumulatedPause += performance.now() - pausedAt;
          pausedAt = null;
        }
        rafId = requestAnimationFrame(renderFrame);
      } else if (!isDocVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        pausedAt = performance.now();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    active,
    runId,
    reducedMotion,
    viewport.w,
    viewport.h,
    isMobile,
    scale,
    stageW,
    stageH,
    stageX,
    stageY,
    pathDotsRef,
    yearDotsRef,
    offscreenRef,
    imgDataRef,
    uint32Ref,
    mouseRef,
  ]);

  return (
    <div className="edu-inner">
      <canvas ref={canvasRef} className="edu-canvas" aria-hidden="true" />

      {/* Large white fake cursor drawing the path */}
      {drawCursor && !isMobile && (
        <div
          className="edu-draw-cursor"
          style={{
            transform: `translate3d(${drawCursor.x}px, ${drawCursor.y}px, 0)`,
          }}
          aria-hidden="true"
        >
          <ArrowCursorSvg size={22} />
        </div>
      )}

      <div className="edu-stage">
        {/* Red line + "EDUCATION" at (64, 59) + "MY JOURNEY" at (62, 88) */}
        <div ref={headingRef} className="edu-header">
          <div className="edu-label-row">
            <span className="edu-label-line" aria-hidden="true" />
            <span className="edu-label-text">EDUCATION</span>
          </div>
          <h2 className="edu-heading">
            <span className="edu-heading-my">MY </span>
            <span className="edu-heading-journey">JOURNEY</span>
          </h2>
          <SelectionOverlay state={overlayState?.heading} />
        </div>

        {/* Mobile vertical timeline rail */}
        {isMobile && <div className="edu-mobile-rail" aria-hidden="true" />}

        {/* Three Education Cards */}
        {CARDS.map((card, idx) => (
          <article
            key={card.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className={`edu-card edu-card--${idx + 1} ${
              hoveredCard === idx ? 'edu-card--hovered' : ''
            }`}
            style={
              isMobile
                ? undefined
                : {
                    left: `calc(${card.x}px * var(--scale))`,
                    top: `calc(${card.y}px * var(--scale))`,
                  }
            }
            onMouseEnter={() => handleCardEnter(idx)}
            onMouseLeave={handleCardLeave}
          >
            {isMobile && <span className="edu-mobile-node" aria-hidden="true" />}
            <div className="edu-card-top">
              <span className="edu-card-year">{card.year}</span>
              <span className={`edu-card-badge edu-card-badge--${card.badgeTone}`}>
                {card.badge}
              </span>
            </div>
            <h3 className="edu-card-title">{card.title}</h3>
            <p className="edu-card-school">{card.school}</p>
            <p className="edu-card-state">{card.state}</p>
            <SelectionOverlay state={overlayState?.cards?.[idx]} />
          </article>
        ))}

        {/* GRADUATION label just below (1250, 295) */}
        {!isMobile && (
          <div
            className="edu-graduation"
            style={{ opacity: gradOpacity }}
          >
            GRADUATION
          </div>
        )}
      </div>
    </div>
  );
}

export default function Education() {
  const sectionRef = useRef(null);
  const pathDotsRef = useRef([]);
  const yearDotsRef = useRef([[], [], []]);
  const offscreenRef = useRef(null);
  const imgDataRef = useRef(null);
  const uint32Ref = useRef(null);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : DESIGN_W,
    h: typeof window !== 'undefined' ? window.innerHeight : DESIGN_H,
  }));
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const { active, runId } = useReplayOnView(sectionRef, { reducedMotion });

  const isMobile = viewport.w < 768;
  const scale = isMobile
    ? 1
    : Math.min(viewport.w / DESIGN_W, viewport.h / DESIGN_H);
  const stageW = isMobile ? viewport.w : DESIGN_W * scale;
  const stageH = isMobile ? viewport.h : DESIGN_H * scale;
  const stageX = isMobile ? 0 : (viewport.w - stageW) / 2;
  const stageY = isMobile ? 0 : (viewport.h - stageH) / 2;

  useEffect(() => {
    const onResize = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMqChange = (e) => setReducedMotion(e.matches);

    window.addEventListener('resize', onResize);
    mq.addEventListener('change', onMqChange);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMqChange);
    };
  }, []);

  // Build path & year dot arrays once
  useEffect(() => {
    pathDotsRef.current = buildPathDots();
    yearDotsRef.current = CARDS.map((c, idx) =>
      buildYearDots(c.dotYear, c.nodeX, c.yearCenterY, 500 + idx * 77)
    );

    const off = document.createElement('canvas');
    off.width = DESIGN_W;
    off.height = DESIGN_H;
    const offCtx = off.getContext('2d');
    const imgData = offCtx.createImageData(DESIGN_W, DESIGN_H);
    offscreenRef.current = off;
    imgDataRef.current = imgData;
    uint32Ref.current = new Uint32Array(imgData.data.buffer);
  }, []);

  // Track mouse for dot repulsion
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };
    const onPointerLeave = () => {
      mouseRef.current.active = false;
    };

    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerleave', onPointerLeave);
    return () => {
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="education"
      className={`education ${isMobile ? 'education--mobile' : 'education--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-y': `${stageY}px`,
        '--stage-w': `${stageW}px`,
        '--stage-h': `${stageH}px`,
      }}
    >
      <EducationContent
        key={runId}
        active={active}
        runId={runId}
        reducedMotion={reducedMotion}
        viewport={viewport}
        isMobile={isMobile}
        scale={scale}
        stageW={stageW}
        stageH={stageH}
        stageX={stageX}
        stageY={stageY}
        pathDotsRef={pathDotsRef}
        yearDotsRef={yearDotsRef}
        offscreenRef={offscreenRef}
        imgDataRef={imgDataRef}
        uint32Ref={uint32Ref}
        mouseRef={mouseRef}
      />
    </section>
  );
}
