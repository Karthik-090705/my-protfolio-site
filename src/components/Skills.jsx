import { useEffect, useRef, useState } from 'react';
import { useReplayOnView } from '../hooks/useReplayOnView.js';
import {
  FRAME_COUNT,
  FRAME_H,
  FRAME_W,
  buildDeveloperSpriteDots,
} from '../utils/developerDots.js';
import { loadImage } from '../utils/portrait.js';
import {
  DESIGN_H,
  DESIGN_W,
  easeOutCubic,
  getBuildInState,
  progressBetween,
} from '../utils/timeline.js';
import SelectionOverlay from './SelectionOverlay.jsx';
import './Skills.css';

const HEADING_BUILD_IN = { start: 0.3, offsetX: -40, offsetY: 20 };
const PANEL_BUILD_IN = { start: 1.6, offsetX: 50, offsetY: 36 };

const SKILL_CATEGORIES = [
  {
    num: '01',
    title: 'FRONTEND',
    subtitle: 'Interfaces',
    chips: ['React.js', 'HTML5', 'CSS3', 'Vite', 'JavaScript'],
  },
  {
    num: '02',
    title: 'BACKEND',
    subtitle: 'Services and data',
    chips: ['Node.js', 'Express.js', 'MongoDB', 'Firebase', 'MySQL'],
  },
  {
    num: '03',
    title: 'AI AND ML',
    subtitle: 'Models and data',
    chips: [
      'NumPy',
      'Pandas',
      'Scikit-learn',
      'OpenCV',
      'Generative AI',
      'Deep Learning',
      'Machine Learning',
    ],
  },
  {
    num: '04',
    title: 'PROGRAMMING',
    subtitle: 'Languages',
    chips: ['Python', 'JavaScript', 'C', 'SQL'],
  },
  {
    num: '05',
    title: 'TOOLS AND CORE',
    subtitle: 'Daily kit',
    chips: [
      'Git',
      'GitHub',
      'VS Code',
      'Google Colab',
      'Arduino',
      'DSA',
      'OOP',
      'OS',
      'DBMS',
    ],
  },
  {
    num: '06',
    title: 'SOFT SKILLS',
    subtitle: 'How I work',
    chips: [
      'Problem Solving',
      'Quick Learner',
      'Adaptability',
      'Self-Motivated',
      'Team Collaboration',
    ],
  },
];

const FLOAT_SYMBOLS = [
  { text: '</>', delay: 0, dx: -26 },
  { text: '{ }', delay: 1.0, dx: 6 },
  { text: '( )', delay: 2.0, dx: 28 },
];

const CAT_COUNT = SKILL_CATEGORIES.length;

function SkillsContent({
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
  framesRef,
  offscreenRef,
  imgDataRef,
  uint32Ref,
  mouseRef,
}) {
  const canvasRef = useRef(null);
  const headingRef = useRef(null);
  const panelRef = useRef(null);
  const listTrackRef = useRef(null);
  const devOffsetsRef = useRef(new Map());
  const isHoveringPanelRef = useRef(false);
  const panelMouseNormYRef = useRef(0);
  const scrollPosRef = useRef(0); // continuous index [0, CAT_COUNT)

  const [overlayState, setOverlayState] = useState(null);
  const [activeCatIdx, setActiveCatIdx] = useState(0);

  // Continuous smooth vertical scroll: auto-scrolls after 3.6s, or follows cursor up/down when hovering panel
  useEffect(() => {
    if (reducedMotion || !active || runId === 0) return;

    let rafId = 0;
    let lastNow = null;
    let startNow = null;

    const tick = (now) => {
      if (startNow === null) startNow = now;
      if (lastNow === null) lastNow = now;
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const elapsed = (now - startNow) / 1000;

      if (isHoveringPanelRef.current) {
        const ny = panelMouseNormYRef.current; // -1 (top) .. +1 (bottom)
        // Deadzone in the center so user can read/click without drift
        if (Math.abs(ny) > 0.16) {
          const dir = ny > 0 ? 1 : -1;
          const mag = (Math.abs(ny) - 0.16) / 0.84;
          scrollPosRef.current += dir * mag * 1.35 * dt;
        }
      } else if (elapsed >= 3.6) {
        // Endless auto-scroll: 1 category every 2.1s
        scrollPosRef.current += dt / 2.1;
      }

      // Wrap cleanly into [0, CAT_COUNT)
      const wrapped = ((scrollPosRef.current % CAT_COUNT) + CAT_COUNT) % CAT_COUNT;
      scrollPosRef.current = wrapped;

      const centerIdx = Math.round(wrapped) % CAT_COUNT;
      setActiveCatIdx((prev) => (prev === centerIdx ? prev : centerIdx));

      if (listTrackRef.current) {
        let frac = wrapped - Math.round(wrapped);
        if (frac > 0.5) frac -= 1;
        if (frac < -0.5) frac += 1;
        const shiftPx = -frac * 56 * scale;
        listTrackRef.current.style.transform = `translate3d(0, ${shiftPx}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, runId, reducedMotion, scale]);

  // Main rAF loop for build-ins & dotted developer canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (!reducedMotion && (!active || runId === 0)) {
      if (headingRef.current) headingRef.current.style.opacity = '0';
      if (panelRef.current) panelRef.current.style.opacity = '0';
      setOverlayState(null);
      devOffsetsRef.current.clear();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    devOffsetsRef.current.clear();

    let rafId = 0;
    let startTimestamp = null;
    let isDocVisible = !document.hidden;
    let pausedAt = null;
    let accumulatedPause = 0;
    let overlaysCleared = reducedMotion;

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

    const devDesignX = isMobile ? 0 : 40;
    const devDesignY = isMobile ? 0 : 130;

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

      // 1. Heading (0.3s) & Panel (1.6s) build-ins
      const hState = getBuildInState(t, HEADING_BUILD_IN, reducedMotion);
      const pState = getBuildInState(t, PANEL_BUILD_IN, reducedMotion);

      if (headingRef.current) {
        headingRef.current.style.opacity = String(hState.opacity);
        headingRef.current.style.transform = `translate3d(${hState.dx * scale}px, ${hState.dy * scale}px, 0)`;
      }
      if (panelRef.current) {
        panelRef.current.style.opacity = String(pState.opacity);
        panelRef.current.style.transform = `translate3d(${pState.dx * scale}px, ${pState.dy * scale}px, 0)`;
      }

      if (!reducedMotion && t <= 3.1) {
        setOverlayState({ heading: hState, panel: pState });
      } else if (!overlaysCleared && (t > 3.1 || reducedMotion)) {
        overlaysCleared = true;
        setOverlayState(null);
      }

      // 2. Dotted developer canvas (starts at 0.6s, assembles over 1.4s, 32fps frame cycle)
      const frames = framesRef.current;
      const off = offscreenRef.current;
      const imgData = imgDataRef.current;
      const u32 = uint32Ref.current;

      if (frames && frames.length > 0 && off && imgData && u32) {
        const frameIdx = reducedMotion
          ? 0
          : Math.floor(Math.max(0, t - 0.6) * 32) % FRAME_COUNT;
        const dots = frames[frameIdx];

        u32.fill(0);
        const globalFade = reducedMotion ? 1 : easeOutCubic(progressBetween(t, 0.6, 1.1));

        if (globalFade > 0.005) {
          // Mouse position in 640x600 developer local space
          let mx = -9999;
          let my = -9999;
          if (mouseRef.current.active && !reducedMotion) {
            if (isMobile) {
              const mobW = Math.min(viewport.w - 32, 380);
              const mobX = (viewport.w - mobW) / 2;
              const mobY = 128;
              const mobScale = mobW / FRAME_W;
              mx = (mouseRef.current.x - mobX) / mobScale;
              my = (mouseRef.current.y - mobY) / mobScale;
            } else {
              mx = (mouseRef.current.x - stageX) / scale - devDesignX;
              my = (mouseRef.current.y - stageY) / scale - devDesignY;
            }
          }

          const mouseActive = mouseRef.current.active && !reducedMotion;
          const repR = 80;
          const repRSq = repR * repR;
          const repStrength = 48;
          const sqSize = 2;
          const offsets = devOffsetsRef.current;

          for (let i = 0; i < dots.length; i++) {
            const d = dots[i];
            let px = d.tx;
            let py = d.ty;

            if (!reducedMotion) {
              const assembleP = easeOutCubic(
                progressBetween(t, 0.6 + d.wait, 0.6 + d.wait + 1.4)
              );
              const remain = 1 - assembleP;
              if (remain > 0.001) {
                const swirlAngle = d.swirl * remain;
                const dx0 = d.sx - d.tx;
                const dy0 = d.sy - d.ty;
                const cosA = Math.cos(swirlAngle);
                const sinA = Math.sin(swirlAngle);
                px = d.tx + (dx0 * cosA - dy0 * sinA) * remain;
                py = d.ty + (dx0 * sinA + dy0 * cosA) * remain;
              }

              const key = d.ty * FRAME_W + d.tx;
              let offPt = offsets.get(key);
              if (!offPt) {
                offPt = { ox: 0, oy: 0 };
                offsets.set(key, offPt);
              }

              let targetOx = 0;
              let targetOy = 0;
              if (mouseActive && assembleP > 0.6) {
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
              offPt.ox += (targetOx - offPt.ox) * 0.16;
              offPt.oy += (targetOy - offPt.oy) * 0.16;
              px += offPt.ox;
              py += offPt.oy;
            }

            const ix = Math.round(px);
            const iy = Math.round(py);
            if (ix + sqSize < 0 || ix >= FRAME_W || iy + sqSize < 0 || iy >= FRAME_H) {
              continue;
            }

            const alpha = Math.round((d.a / 255) * globalFade * 255);
            const packed = (alpha << 24) | (d.b << 16) | (d.g << 8) | d.r;

            const yStart = iy < 0 ? 0 : iy;
            const yEnd = iy + sqSize > FRAME_H ? FRAME_H : iy + sqSize;
            const xStart = ix < 0 ? 0 : ix;
            const xEnd = ix + sqSize > FRAME_W ? FRAME_W : ix + sqSize;

            for (let yy = yStart; yy < yEnd; yy++) {
              const row = yy * FRAME_W;
              for (let xx = xStart; xx < xEnd; xx++) {
                u32[row + xx] = packed;
              }
            }
          }

          off.getContext('2d').putImageData(imgData, 0, 0);
          if (isMobile) {
            const mobW = Math.min(viewport.w - 32, 380);
            const mobH = (FRAME_H / FRAME_W) * mobW;
            const mobX = (viewport.w - mobW) / 2;
            const mobY = 128;
            ctx.drawImage(off, mobX, mobY, mobW, mobH);
          } else {
            ctx.drawImage(
              off,
              stageX + devDesignX * scale,
              stageY + devDesignY * scale,
              FRAME_W * scale,
              FRAME_H * scale
            );
          }
        }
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
    framesRef,
    offscreenRef,
    imgDataRef,
    uint32Ref,
    mouseRef,
  ]);

  // Order categories around activeCatIdx for endless vertical loop (center slot = index 2)
  const orderedCategories = reducedMotion
    ? SKILL_CATEGORIES.map((cat, idx) => ({ cat, idx, slot: idx }))
    : [-2, -1, 0, 1, 2, 3].map((offset, slot) => {
        const idx = (activeCatIdx + offset + CAT_COUNT) % CAT_COUNT;
        return { cat: SKILL_CATEGORIES[idx], idx, slot, isCenter: offset === 0 };
      });

  return (
    <div className="skills-inner">
      <canvas ref={canvasRef} className="skills-canvas" aria-hidden="true" />

      <div className="skills-stage">
        {/* Top-left: Red line + "SKILLS" + "WHAT I DO" */}
        <div ref={headingRef} className="skills-header">
          <div className="skills-label-row">
            <span className="skills-label-line" aria-hidden="true" />
            <span className="skills-label-text">SKILLS</span>
          </div>
          <h2 className="skills-heading">
            <span className="skills-heading-what">WHAT I </span>
            <span className="skills-heading-do">DO</span>
          </h2>
          <SelectionOverlay state={overlayState?.heading} />
        </div>

        {/* Floating </>, { }, ( ) above the monitor (3s loop) */}
        {!reducedMotion && (
          <div className="skills-float-symbols" aria-hidden="true">
            {FLOAT_SYMBOLS.map((sym) => (
              <span
                key={sym.text}
                className="float-sym"
                style={{
                  '--delay': `${sym.delay}s`,
                  '--dx': `${sym.dx}`,
                }}
              >
                {sym.text}
              </span>
            ))}
          </div>
        )}

        {/* Right: Skills Panel (x=700, y=80, size 516x560, red corner brackets only) */}
        <div
          ref={panelRef}
          className={`skills-panel ${reducedMotion ? 'skills-panel--static' : ''}`}
          onMouseEnter={() => {
            isHoveringPanelRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveringPanelRef.current = false;
            panelMouseNormYRef.current = 0;
          }}
          onMouseMove={(e) => {
            if (!panelRef.current || reducedMotion) return;
            const rect = panelRef.current.getBoundingClientRect();
            const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
            panelMouseNormYRef.current = Math.max(-1, Math.min(1, (relY - 0.5) * 2));
          }}
        >
          <span className="bracket bracket-tl" aria-hidden="true" />
          <span className="bracket bracket-tr" aria-hidden="true" />
          <span className="bracket bracket-bl" aria-hidden="true" />
          <span className="bracket bracket-br" aria-hidden="true" />

          <div className="skills-list">
            <div ref={listTrackRef} className="skills-list-track">
              {orderedCategories.map(({ cat, idx, isCenter }) => {
                const isOpen = reducedMotion || isCenter;
                return (
                  <button
                    key={cat.num}
                    type="button"
                    className={`skill-cat ${isOpen ? 'skill-cat--open' : 'skill-cat--closed'}`}
                    onClick={() => {
                      scrollPosRef.current = idx;
                      setActiveCatIdx(idx);
                    }}
                  >
                    <div className="skill-cat-head">
                      <span className="skill-cat-title">{cat.title}</span>
                      <span className="skill-cat-num">{cat.num}</span>
                    </div>

                    {isOpen && (
                      <div className="skill-cat-body">
                        <div className="skill-cat-sub">{cat.subtitle}</div>
                        <div className="skill-chips">
                          {cat.chips.map((chip, cIdx) => (
                            <span
                              key={chip}
                              className="skill-chip"
                              style={{ '--chip-i': cIdx }}
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <SelectionOverlay state={overlayState?.panel} />
        </div>
      </div>
    </div>
  );
}

export default function Skills() {
  const sectionRef = useRef(null);
  const framesRef = useRef([]);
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

  // Load sprite sheet once & sample all 8 frames
  useEffect(() => {
    let cancelled = false;
    loadImage('/developer_sprite_v2.png')
      .then((img) => {
        if (cancelled) return;
        framesRef.current = buildDeveloperSpriteDots(img);

        const off = document.createElement('canvas');
        off.width = FRAME_W;
        off.height = FRAME_H;
        const offCtx = off.getContext('2d');
        const imgData = offCtx.createImageData(FRAME_W, FRAME_H);
        offscreenRef.current = off;
        imgDataRef.current = imgData;
        uint32Ref.current = new Uint32Array(imgData.data.buffer);
      })
      .catch((err) => {
        console.error('Failed to load /developer_sprite_v2.png:', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Track mouse for developer dot repulsion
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
      id="skills"
      className={`skills ${isMobile ? 'skills--mobile' : 'skills--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-y': `${stageY}px`,
        '--stage-w': `${stageW}px`,
        '--stage-h': `${stageH}px`,
      }}
    >
      <SkillsContent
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
        framesRef={framesRef}
        offscreenRef={offscreenRef}
        imgDataRef={imgDataRef}
        uint32Ref={uint32Ref}
        mouseRef={mouseRef}
      />
    </section>
  );
}
