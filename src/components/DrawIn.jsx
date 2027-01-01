import { useEffect, useRef, useState } from 'react';
import { easeOutCubic, progressBetween } from '../utils/timeline.js';
import { ArrowCursorSvg } from './SelectionOverlay.jsx';
import './DrawIn.css';

/**
 * DrawIn: draws a red frame from top-left to bottom-right with 4 handles,
 * a W x H size pill, and faint guide lines, then fades the children in.
 * Text never flies or slides.
 */
export default function DrawIn({
  children,
  delay = 0,
  drawDuration = 0.45,
  active = false,
  runId = 0,
  reducedMotion = false,
  className = '',
  style,
}) {
  const rootRef = useRef(null);
  const contentRef = useRef(null);

  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [frameState, setFrameState] = useState(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setDims({
        w: Math.max(1, Math.round(rect.width)),
        h: Math.max(1, Math.round(rect.height)),
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      if (contentRef.current) contentRef.current.style.opacity = '1';
      setFrameState(null);
      return;
    }

    if (!active || runId === 0) {
      if (contentRef.current) contentRef.current.style.opacity = '0';
      setFrameState(null);
      return;
    }

    if (contentRef.current) contentRef.current.style.opacity = '0';

    let rafId = 0;
    let startTimestamp = null;
    let pausedAt = null;
    let accumulatedPause = 0;
    let isDocVisible = !document.hidden;

    const fadeStart = delay + drawDuration * 0.65;
    const fadeEnd = fadeStart + 0.25;
    const holdEnd = delay + drawDuration + 0.35;
    const outEnd = holdEnd + 0.3;

    const render = (now) => {
      if (!isDocVisible) {
        rafId = 0;
        return;
      }

      if (startTimestamp === null) startTimestamp = now;
      const t = (now - startTimestamp - accumulatedPause) / 1000;

      if (t < delay) {
        if (contentRef.current) contentRef.current.style.opacity = '0';
        setFrameState(null);
        rafId = requestAnimationFrame(render);
        return;
      }

      const drawP = easeOutCubic(progressBetween(t, delay, delay + drawDuration));
      const contentOpacity = easeOutCubic(progressBetween(t, fadeStart, fadeEnd));

      if (contentRef.current) {
        contentRef.current.style.opacity = String(contentOpacity);
      }

      if (t <= outEnd) {
        const outP =
          t <= holdEnd
            ? 1
            : 1 - easeOutCubic(progressBetween(t, holdEnd, outEnd));
        setFrameState({ drawP, opacity: outP });
        rafId = requestAnimationFrame(render);
      } else {
        setFrameState(null);
      }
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
  }, [active, runId, delay, drawDuration, reducedMotion]);

  const showOverlay = frameState !== null && frameState.opacity > 0.01;
  const drawW = showOverlay ? Math.max(0, Math.round(dims.w * frameState.drawP)) : 0;
  const drawH = showOverlay ? Math.max(0, Math.round(dims.h * frameState.drawP)) : 0;

  return (
    <div ref={rootRef} className={`drawin ${className}`} style={style}>
      <div
        ref={contentRef}
        className="drawin-content"
        style={{ opacity: reducedMotion ? 1 : 0 }}
      >
        {children}
      </div>

      {showOverlay && (
        <div
          className="drawin-overlay"
          style={{ opacity: frameState.opacity }}
          aria-hidden="true"
        >
          {/* Faint guide lines across the screen */}
          <div className="drawin-guide drawin-guide-v" />
          <div className="drawin-guide drawin-guide-h" />

          {/* Red frame drawn from top-left to bottom-right */}
          <div
            className="drawin-box"
            style={{
              width: `${frameState.drawP * 100}%`,
              height: `${frameState.drawP * 100}%`,
            }}
          >
            <span className="drawin-handle drawin-handle-tl" />
            <span className="drawin-handle drawin-handle-tr" />
            <span className="drawin-handle drawin-handle-bl" />
            <span className="drawin-handle drawin-handle-br" />

            <span className="drawin-size-pill">
              {drawW} × {drawH}
            </span>

            <span className="drawin-cursor">
              <ArrowCursorSvg size={16} />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
