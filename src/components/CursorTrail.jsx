import { useEffect, useRef, useState } from 'react';
import {
  DESIGN_H,
  DESIGN_W,
  EXTRA_CURSORS,
  clamp01,
  easeOutCubic,
  progressBetween,
  samplePathAtDistance,
} from '../utils/timeline.js';
import { ArrowCursorSvg } from './SelectionOverlay.jsx';

// Safe resting zones (1280x720 design coords) away from face, headline, code box, and buttons
const HERO_SAFE_SPOTS = [
  { x: 220, y: 95 },
  { x: 520, y: 105 },
  { x: 695, y: 145 },
  { x: 735, y: 295 },
  { x: 685, y: 445 },
  { x: 665, y: 600 },
  { x: 350, y: 645 },
  { x: 1165, y: 120 },
  { x: 1155, y: 590 },
  { x: 575, y: 210 },
];

const ABOUT_SAFE_SPOTS = [
  { x: 310, y: 92 },
  { x: 492, y: 120 },
  { x: 492, y: 295 },
  { x: 492, y: 475 },
  { x: 492, y: 635 },
  { x: 1246, y: 175 },
  { x: 1246, y: 375 },
  { x: 1246, y: 575 },
  { x: 175, y: 668 },
  { x: 860, y: 678 },
];

const EDUCATION_SAFE_SPOTS = [
  { x: 640, y: 110 },
  { x: 445, y: 210 },
  { x: 840, y: 110 },
  { x: 110, y: 280 },
  { x: 435, y: 455 },
  { x: 835, y: 350 },
  { x: 1160, y: 520 },
  { x: 860, y: 590 },
  { x: 465, y: 660 },
  { x: 110, y: 685 },
];

const SKILLS_SAFE_SPOTS = [
  { x: 470, y: 95 },
  { x: 650, y: 95 },
  { x: 675, y: 260 },
  { x: 675, y: 450 },
  { x: 675, y: 640 },
  { x: 1245, y: 150 },
  { x: 1245, y: 360 },
  { x: 1245, y: 570 },
  { x: 960, y: 675 },
  { x: 60, y: 675 },
];

const SERVICES_SAFE_SPOTS = [
  { x: 460, y: 92 },
  { x: 640, y: 92 },
  { x: 820, y: 92 },
  { x: 240, y: 682 },
  { x: 480, y: 682 },
  { x: 720, y: 682 },
  { x: 980, y: 682 },
  { x: 30, y: 280 },
  { x: 30, y: 480 },
  { x: 1250, y: 380 },
];

const PROJECTS_SAFE_SPOTS = [
  { x: 480, y: 95 },
  { x: 640, y: 95 },
  { x: 820, y: 95 },
  { x: 332, y: 320 },
  { x: 640, y: 320 },
  { x: 948, y: 320 },
  { x: 332, y: 520 },
  { x: 948, y: 520 },
  { x: 185, y: 680 },
  { x: 1095, y: 680 },
];

const CONTACT_SAFE_SPOTS = [
  { x: 460, y: 105 },
  { x: 615, y: 180 },
  { x: 615, y: 360 },
  { x: 615, y: 540 },
  { x: 1245, y: 140 },
  { x: 1245, y: 360 },
  { x: 1245, y: 580 },
  { x: 240, y: 675 },
  { x: 760, y: 675 },
  { x: 1020, y: 675 },
];

const ACHIEVEMENTS_SAFE_SPOTS = [
  { x: 365, y: 105 },
  { x: 365, y: 240 },
  { x: 365, y: 400 },
  { x: 220, y: 560 },
  { x: 365, y: 620 },
  { x: 620, y: 95 },
  { x: 860, y: 95 },
  { x: 1120, y: 95 },
  { x: 1248, y: 360 },
  { x: 860, y: 682 },
];

function generateSectionSpots(section) {
  const base =
    section === '#about'
      ? ABOUT_SAFE_SPOTS
      : section === '#education'
      ? EDUCATION_SAFE_SPOTS
      : section === '#skills'
      ? SKILLS_SAFE_SPOTS
      : section === '#projects'
      ? PROJECTS_SAFE_SPOTS
      : section === '#services'
      ? SERVICES_SAFE_SPOTS
      : section === '#achievements'
      ? ACHIEVEMENTS_SAFE_SPOTS
      : section === '#contact'
      ? CONTACT_SAFE_SPOTS
      : HERO_SAFE_SPOTS;
  return base.map((pt, i) => ({
    x: pt.x + (Math.random() - 0.5) * 26,
    y: pt.y + (Math.random() - 0.5) * 22,
    speed: 0.042 + (i % 5) * 0.006 + Math.random() * 0.005, // slightly different ~1s glide speeds
  }));
}

export default function CursorTrail({ activeNav = '#home' }) {
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });
  const mousePathRef = useRef([]);
  const lastMouseMoveRef = useRef(0);
  const posRef = useRef(EXTRA_CURSORS.map(() => ({ x: null, y: null })));
  const cursorRefs = useRef([]);
  const activeNavRef = useRef(activeNav);
  const restSpotsRef = useRef(generateSectionSpots(activeNav));

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : DESIGN_W,
    h: typeof window !== 'undefined' ? window.innerHeight : DESIGN_H,
  }));
  const [isTouch, setIsTouch] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window
      : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const isMobile = viewport.w < 768;
  const enabled = !isMobile && !isTouch && !reducedMotion;

  // Update target safe spots whenever the active section changes
  useEffect(() => {
    activeNavRef.current = activeNav;
    restSpotsRef.current = generateSectionSpots(activeNav);
  }, [activeNav]);

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqCoarse = window.matchMedia('(pointer: coarse)');
    const onMotion = (e) => setReducedMotion(e.matches);
    const onCoarse = (e) => setIsTouch(e.matches);

    window.addEventListener('resize', onResize);
    mqMotion.addEventListener('change', onMotion);
    mqCoarse.addEventListener('change', onCoarse);
    return () => {
      window.removeEventListener('resize', onResize);
      mqMotion.removeEventListener('change', onMotion);
      mqCoarse.removeEventListener('change', onCoarse);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onPointerMove = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      mouseRef.current = { x, y, active: true };
      lastMouseMoveRef.current = performance.now();

      const path = mousePathRef.current;
      if (path.length === 0 || Math.hypot(x - path[0].x, y - path[0].y) >= 3) {
        path.unshift({ x, y });
        if (path.length > 140) path.length = 140;
      }
    };

    const onPointerLeave = () => {
      mouseRef.current.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const scale = Math.min(viewport.w / DESIGN_W, viewport.h / DESIGN_H);
    const stageX = (viewport.w - DESIGN_W * scale) / 2;
    const stageY = (viewport.h - DESIGN_H * scale) / 2;

    let rafId = 0;
    let startTimestamp = null;
    let pausedAt = null;
    let accumulatedPause = 0;
    let trailBlend = 0; // 0 = spread/resting spots, 1 = moving line trail
    let wasResting = true;
    let isDocVisible = !document.hidden;

    const render = (now) => {
      if (!isDocVisible) {
        rafId = 0;
        return;
      }

      if (startTimestamp === null) startTimestamp = now;
      const t = (now - startTimestamp - accumulatedPause) / 1000;

      const appear = easeOutCubic(progressBetween(t, 2.0, 3.0));
      const followReady = easeOutCubic(progressBetween(t, 4.9, 6.0));

      const hasMoved = lastMouseMoveRef.current > 0;
      const isResting = !hasMoved || now - lastMouseMoveRef.current >= 250;

      // Pick fresh randomized safe spots when transitioning from moving -> stopped
      if (isResting && !wasResting) {
        restSpotsRef.current = generateSectionSpots(activeNavRef.current);
      }
      wasResting = isResting;

      const targetTrail = !isResting && followReady > 0.05 ? 1 : 0;
      const blendRate = targetTrail === 1 ? 0.14 : 0.055;
      trailBlend += (targetTrail - trailBlend) * blendRate;

      const ptr =
        hasMoved && mouseRef.current.active
          ? { x: mouseRef.current.x, y: mouseRef.current.y }
          : mousePathRef.current[0] || {
              x: stageX + 640 * scale,
              y: stageY + 320 * scale,
            };

      const spots = restSpotsRef.current;

      for (let i = 0; i < EXTRA_CURSORS.length; i++) {
        const el = cursorRefs.current[i];
        if (!el) continue;
        const cfg = EXTRA_CURSORS[i];
        const spot = spots[i];

        // Gentle drift of a few pixels (~4px) with occasional smooth pauses
        const pauseEnvelope = clamp01(Math.sin(t * 0.42 + cfg.phase) * 1.35 + 0.35);
        const driftX = Math.sin(t * cfg.freqX + cfg.phase) * 4.5 * scale * pauseEnvelope;
        const driftY = Math.cos(t * cfg.freqY + cfg.phase * 1.3) * 4.0 * scale * pauseEnvelope;

        const restX = stageX + spot.x * scale + driftX;
        const restY = stageY + spot.y * scale + driftY;

        // Moving line-trail position (26px spacing per cursor along recorded mouse path)
        const linePt = samplePathAtDistance(
          mousePathRef.current,
          (i + 1) * 26 * scale,
          ptr
        );

        const activeTrail = trailBlend * followReady;
        const targetX = restX + (linePt.x - restX) * activeTrail;
        const targetY = restY + (linePt.y - restY) * activeTrail;

        const cur = posRef.current[i];
        if (cur.x === null) {
          cur.x = targetX;
          cur.y = targetY;
        } else {
          // Smooth glide: faster when forming the line, ~1s staggered glide when settling
          const glideRate = isResting ? spot.speed : 0.22;
          cur.x += (targetX - cur.x) * glideRate;
          cur.y += (targetY - cur.y) * glideRate;
        }

        el.style.opacity = String(appear * 0.85);
        el.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
      }

      rafId = requestAnimationFrame(render);
    };

    const onVisibilityChange = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible && !rafId) {
        if (pausedAt !== null && startTimestamp !== null) {
          accumulatedPause += performance.now() - pausedAt;
          pausedAt = null;
        }
        rafId = requestAnimationFrame(render);
      } else if (!isDocVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        pausedAt = performance.now();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = requestAnimationFrame(render);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled, viewport.w, viewport.h]);

  if (!enabled) return null;

  return (
    <div className="site-cursor-trail" aria-hidden="true">
      {EXTRA_CURSORS.map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            cursorRefs.current[i] = el;
          }}
          className="site-cursor-item"
        >
          <ArrowCursorSvg size={15} />
        </div>
      ))}
    </div>
  );
}
