import { useEffect, useMemo, useRef, useState } from 'react';
import { useReplayOnView } from '../hooks/useReplayOnView.js';
import { ICON_SIZE, buildServiceIconDots } from '../utils/serviceIcons.js';
import {
  DESIGN_H,
  DESIGN_W,
  easeOutCubic,
  getBuildInState,
  progressBetween,
} from '../utils/timeline.js';
import SelectionOverlay from './SelectionOverlay.jsx';
import './Services.css';

const HEADING_BUILD_IN = { start: 0.3, offsetX: -40, offsetY: 20 };

const SERVICES = [
  {
    num: '01',
    icon: 'globe',
    shortLabel: 'Web',
    title: 'Web Development',
    description:
      'Responsive full stack websites with React and Node.js, built with clean code and a modern interface.',
    points: [
      'Responsive design',
      'React and Node.js',
      'Clean code',
      'Modern UI/UX',
    ],
    buildStart: 0.9,
  },
  {
    num: '02',
    icon: 'sparkle',
    shortLabel: 'AI apps',
    title: 'AI-Powered Apps',
    description:
      'AI features for your product, like document chat, quiz generation and summaries.',
    points: [
      'Document chat',
      'Quiz generation',
      'Summaries',
      'REST APIs',
    ],
    buildStart: 1.25,
  },
  {
    num: '03',
    icon: 'bug',
    shortLabel: 'Debugging',
    title: 'Code Debugging',
    description:
      'Help finding and fixing logic errors and bugs in your C or Python code.',
    points: [
      'Logic debugging',
      'Code review',
      'Performance optimization',
    ],
    buildStart: 1.6,
  },
  {
    num: '04',
    icon: 'people',
    shortLabel: 'Collaborate',
    title: 'Collaborations',
    description:
      'Open-source and academic projects. Let\u2019s learn and build things together.',
    points: [
      'Open source',
      'Academic projects',
      'Hackathons',
      'Knowledge sharing',
    ],
    buildStart: 1.95,
  },
  {
    num: '05',
    icon: 'briefcase',
    shortLabel: 'Hire me',
    title: 'Internships and Freelance',
    description:
      'Open to internships and freelance work where I can solve real problems and grow.',
    points: [
      'Real experience',
      'Flexible timing',
      'Dedicated work',
    ],
    buildStart: 2.3,
  },
];

function ServiceDotIcon({ dots, assembleStart, elapsed, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const target = Math.round(ICON_SIZE * dpr);
    if (canvas.width !== target || canvas.height !== target) {
      canvas.width = target;
      canvas.height = target;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ICON_SIZE, ICON_SIZE);
    ctx.fillStyle = '#FF2E3E';

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      let px = d.tx;
      let py = d.ty;
      let alpha = 1;

      if (!reducedMotion) {
        const p = easeOutCubic(
          progressBetween(
            elapsed,
            assembleStart + d.wait,
            assembleStart + d.wait + 0.85
          )
        );
        if (p <= 0.01) continue;
        px = d.sx + (d.tx - d.sx) * p;
        py = d.sy + (d.ty - d.sy) * p;
        alpha = p;
      }

      ctx.globalAlpha = alpha;
      ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }, [dots, assembleStart, elapsed, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="svc-icon-canvas"
      aria-hidden="true"
    />
  );
}

function ServicesContent({ active, runId, reducedMotion, isMobile, scale }) {
  const headingRef = useRef(null);
  const panelRefs = useRef([]);
  const isPausedRef = useRef(false);

  const [overlayState, setOverlayState] = useState(null);
  const [elapsed, setElapsed] = useState(reducedMotion ? 10 : 0);
  const [openIdx, setOpenIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  const iconDotSets = useMemo(
    () =>
      SERVICES.map((s, idx) =>
        buildServiceIconDots(s.icon, 400 + idx * 91)
      ),
    []
  );

  // Build-in animation loop (heading + 5 panels + icon dot assembly)
  useEffect(() => {
    if (reducedMotion) {
      if (headingRef.current) {
        headingRef.current.style.opacity = '1';
        headingRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      panelRefs.current.forEach((el) => {
        if (!el) return;
        el.style.opacity = '1';
        el.style.transform = 'translate3d(0, 0, 0)';
      });
      setOverlayState(null);
      setElapsed(10);
      return;
    }

    if (!active || runId === 0) {
      if (headingRef.current) headingRef.current.style.opacity = '0';
      panelRefs.current.forEach((el) => {
        if (el) el.style.opacity = '0';
      });
      setOverlayState(null);
      setElapsed(0);
      return;
    }

    let rafId = 0;
    let startTimestamp = null;
    let isDocVisible = !document.hidden;
    let pausedAt = null;
    let accumulatedPause = 0;
    let overlaysCleared = false;

    const renderFrame = (now) => {
      if (!isDocVisible) {
        rafId = 0;
        return;
      }

      if (startTimestamp === null) startTimestamp = now;
      const t = (now - startTimestamp - accumulatedPause) / 1000;

      const hState = getBuildInState(t, HEADING_BUILD_IN, false);
      if (headingRef.current) {
        headingRef.current.style.opacity = String(hState.opacity);
        headingRef.current.style.transform = `translate3d(${hState.dx * scale}px, ${hState.dy * scale}px, 0)`;
      }

      const pStates = SERVICES.map((s) =>
        getBuildInState(
          t,
          { start: s.buildStart, offsetX: 0, offsetY: 42 },
          false
        )
      );
      pStates.forEach((st, idx) => {
        const el = panelRefs.current[idx];
        if (!el) return;
        el.style.opacity = String(st.opacity);
        el.style.transform = `translate3d(${st.dx * scale}px, ${st.dy * scale}px, 0)`;
      });

      if (t <= 3.9) {
        setOverlayState({ heading: hState, panels: pStates });
        setElapsed(t);
      } else if (!overlaysCleared) {
        overlaysCleared = true;
        setOverlayState(null);
        setElapsed(t);
      }

      if (t <= 4.1) {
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
  }, [active, runId, reducedMotion, scale]);

  // Cycle open panel every 1.9s after build-in settles; pause on hover/tap
  useEffect(() => {
    if (reducedMotion || !active || runId === 0) return;

    let rafId = 0;
    let lastNow = null;
    let accum = 0;
    const duration = 1.9;
    const startDelayMs = 3100;

    const startTimer = setTimeout(() => {
      const tick = (now) => {
        if (lastNow === null) lastNow = now;
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;

        if (!isPausedRef.current) {
          accum += dt;
          if (accum >= duration) {
            accum = 0;
            setOpenIdx((prev) => (prev + 1) % SERVICES.length);
          }
          setProgressPct(Math.min(100, (accum / duration) * 100));
        }

        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }, startDelayMs);

    return () => {
      clearTimeout(startTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, runId, reducedMotion]);

  const handleSelectPanel = (idx) => {
    setOpenIdx(idx);
    setProgressPct(0);
  };

  return (
    <div className="svc-stage">
      {/* Header row */}
      <div ref={headingRef} className="svc-header">
        <div className="svc-header-left">
          <div className="svc-label-row">
            <span className="svc-label-line" aria-hidden="true" />
            <span className="svc-label-text">SERVICES</span>
          </div>
          <h2 className="svc-heading">
            <span className="svc-heading-what">WHAT I </span>
            <span className="svc-heading-offer">OFFER</span>
          </h2>
        </div>

        <p className="svc-subtitle">
          Ideas and collaborations I can help bring to life
        </p>

        <SelectionOverlay state={overlayState?.heading} />
      </div>

      {/* Five vertical panels (accordion on mobile) */}
      <div
        className={`svc-panels ${reducedMotion ? 'svc-panels--static' : ''}`}
        onMouseEnter={() => {
          isPausedRef.current = true;
        }}
        onMouseLeave={() => {
          isPausedRef.current = false;
        }}
      >
        {SERVICES.map((svc, idx) => {
          const isOpen = reducedMotion || openIdx === idx;
          return (
            <button
              key={svc.num}
              ref={(el) => {
                panelRefs.current[idx] = el;
              }}
              type="button"
              className={`svc-panel ${isOpen ? 'svc-panel--open' : 'svc-panel--closed'}`}
              onMouseEnter={() => {
                if (!isMobile && !reducedMotion) handleSelectPanel(idx);
              }}
              onClick={() => handleSelectPanel(idx)}
              aria-expanded={isOpen}
            >
              <span className="svc-num">{svc.num}</span>

              <div className="svc-icon-wrap">
                <ServiceDotIcon
                  dots={iconDotSets[idx]}
                  assembleStart={svc.buildStart + 0.15}
                  elapsed={elapsed}
                  reducedMotion={reducedMotion}
                />
              </div>

              {isOpen ? (
                <div className="svc-open-body">
                  <h3 className="svc-title">{svc.title}</h3>
                  <p className="svc-desc">{svc.description}</p>

                  <ul className="svc-points">
                    {svc.points.map((pt) => (
                      <li key={pt} className="svc-point">
                        <span className="svc-green-dot" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  {!reducedMotion && (
                    <div className="svc-progress-track" aria-hidden="true">
                      <div
                        className="svc-progress-fill"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <span className="svc-short-label">{svc.shortLabel}</span>
              )}

              <SelectionOverlay state={overlayState?.panels?.[idx]} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Services() {
  const sectionRef = useRef(null);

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

  return (
    <section
      ref={sectionRef}
      id="services"
      className={`services ${isMobile ? 'services--mobile' : 'services--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-y': `${stageY}px`,
        '--stage-w': `${stageW}px`,
        '--stage-h': `${stageH}px`,
      }}
    >
      <ServicesContent
        key={runId}
        active={active}
        runId={runId}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
        scale={scale}
      />
    </section>
  );
}
