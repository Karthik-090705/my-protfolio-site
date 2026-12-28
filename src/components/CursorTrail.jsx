import { useEffect, useRef, useState } from 'react';
import {
  DESIGN_H,
  DESIGN_W,
  EXTRA_CURSORS,
  easeOutCubic,
  progressBetween,
  samplePathAtDistance,
} from '../utils/timeline.js';
import { ArrowCursorSvg } from './SelectionOverlay.jsx';

export default function CursorTrail() {
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });
  const mousePathRef = useRef([]);
  const lastMouseMoveRef = useRef(0);
  const posRef = useRef(EXTRA_CURSORS.map(() => ({ x: null, y: null })));
  const cursorRefs = useRef([]);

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
    let circleWeight = 1;
    let isDocVisible = !document.hidden;

    const render = (now) => {
      if (!isDocVisible) {
        rafId = 0;
        return;
      }

      if (startTimestamp === null) startTimestamp = now;
      const t = (now - startTimestamp - accumulatedPause) / 1000;

      const appear = easeOutCubic(progressBetween(t, 2.0, 3.0));
      const followBlend = easeOutCubic(progressBetween(t, 4.9, 6.0));

      const hasMoved = lastMouseMoveRef.current > 0;
      const isResting = !hasMoved || now - lastMouseMoveRef.current >= 250;
      circleWeight += ((isResting ? 1 : 0) - circleWeight) * 0.08;

      const ptr =
        hasMoved && mouseRef.current.active
          ? { x: mouseRef.current.x, y: mouseRef.current.y }
          : mousePathRef.current[0] || {
              x: stageX + 640 * scale,
              y: stageY + 320 * scale,
            };

      const circleRadius = 48 * scale;
      const rotAngle = t * ((Math.PI * 2) / 4); // 1 turn every 4s

      for (let i = 0; i < EXTRA_CURSORS.length; i++) {
        const el = cursorRefs.current[i];
        if (!el) continue;
        const cfg = EXTRA_CURSORS[i];

        const ambX =
          stageX +
          cfg.baseX * scale +
          Math.sin(t * cfg.freqX + cfg.phase) * cfg.ampX * scale;
        const ambY =
          stageY +
          cfg.baseY * scale +
          Math.cos(t * cfg.freqY + cfg.phase * 1.3) * cfg.ampY * scale;

        const linePt = samplePathAtDistance(
          mousePathRef.current,
          (i + 1) * 26 * scale,
          ptr
        );

        const angle = (i / EXTRA_CURSORS.length) * Math.PI * 2 + rotAngle;
        const circX = ptr.x + Math.cos(angle) * circleRadius;
        const circY = ptr.y + Math.sin(angle) * circleRadius;

        const followX = linePt.x + (circX - linePt.x) * circleWeight;
        const followY = linePt.y + (circY - linePt.y) * circleWeight;

        const targetX = ambX + (followX - ambX) * followBlend;
        const targetY = ambY + (followY - ambY) * followBlend;

        const cur = posRef.current[i];
        if (cur.x === null) {
          cur.x = targetX;
          cur.y = targetY;
        } else {
          cur.x += (targetX - cur.x) * 0.24;
          cur.y += (targetY - cur.y) * 0.24;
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
