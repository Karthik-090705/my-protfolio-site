import { useCallback, useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { useReplayOnView } from '../hooks/useReplayOnView.js';
import {
  DESIGN_H,
  DESIGN_W,
  easeOutCubic,
  progressBetween,
} from '../utils/timeline.js';
import DrawIn from './DrawIn.jsx';
import './Achievements.css';

const JAR_W = 784;
const JAR_H = 540;

const ITEMS = [
  // 3 Achievement balls (solid red)
  {
    id: 'leetcode',
    kind: 'achievement',
    title: '150+',
    subtitle: 'LeetCode',
    fullTitle: '150+ LeetCode',
    detail: 'Solved 150+ DSA problems on LeetCode',
    image: '/certificates/leetcode.png',
    radius: 76,
    dropDelay: 0.9,
    startX: 165,
  },
  {
    id: 'sih',
    kind: 'achievement',
    title: 'SIH 2026',
    subtitle: 'Round 2',
    fullTitle: 'SIH 2026 Round 2',
    detail: 'Qualified for Round 2 of Smart India Hackathon 2026',
    radius: 66,
    dropDelay: 1.15,
    startX: 335,
  },
  {
    id: 'hackathons',
    kind: 'achievement',
    title: 'College',
    subtitle: 'Hackathons',
    fullTitle: 'College Hackathons',
    detail: 'Participated in multiple inter-college hackathons',
    radius: 62,
    dropDelay: 1.4,
    startX: 255,
  },
  // 6 Certificate balls with images
  {
    id: 'oracle',
    kind: 'cert',
    title: 'Oracle',
    subtitle: 'Gen AI',
    fullTitle: 'Oracle Gen AI',
    detail: 'Oct 22, 2025, valid to Oct 22, 2027',
    image: '/certificates/oracle-genai.jpg',
    radius: 74,
    dropDelay: 1.05,
    startX: 620,
  },
  {
    id: 'aws',
    kind: 'cert',
    title: 'AWS',
    subtitle: 'Cloud',
    fullTitle: 'AWS Cloud',
    detail: 'Course completion, Jun 29, 2026',
    image: '/certificates/aws-cloud.jpg',
    radius: 64,
    dropDelay: 1.3,
    startX: 485,
  },
  {
    id: 'google',
    kind: 'cert',
    title: 'Google',
    subtitle: 'Analytics',
    fullTitle: 'Google Analytics',
    detail: 'Apr 30, 2026 to Apr 30, 2027',
    image: '/certificates/google-analytics.jpg',
    radius: 60,
    dropDelay: 1.65,
    startX: 130,
  },
  {
    id: 'mern',
    kind: 'cert',
    title: 'MERN',
    subtitle: 'nasscom',
    fullTitle: 'MERN nasscom',
    detail: 'Course completion',
    image: '/certificates/mern-nasscom.jpg',
    radius: 62,
    dropDelay: 1.9,
    startX: 625,
  },
  {
    id: 'ibm',
    kind: 'cert',
    title: 'IBM',
    subtitle: 'Machine Learning',
    fullTitle: 'IBM Machine Learning',
    detail: 'Jun 30, 2026',
    image: '/certificates/ibm-ml.jpg',
    radius: 58,
    dropDelay: 2.15,
    startX: 460,
  },
  {
    id: 'purplelane',
    kind: 'cert',
    title: 'PurpleLane',
    subtitle: 'MERN',
    fullTitle: 'PurpleLane MERN',
    detail: '2-week workshop, 06-09-2025',
    image: '/certificates/purplelane-mern.jpg',
    radius: 60,
    dropDelay: 2.4,
    startX: 245,
  },
  // 3 Certificate balls without images (text cards)
  {
    id: 'flutter',
    kind: 'cert',
    title: 'Flutter',
    subtitle: 'DigitalX',
    fullTitle: 'Flutter DigitalX',
    detail: 'Certificate details to be added.',
    image: '',
    radius: 52,
    dropDelay: 2.65,
    startX: 410,
  },
  {
    id: 'java',
    kind: 'cert',
    title: 'Java',
    subtitle: 'Wipro',
    fullTitle: 'Java Wipro',
    detail: 'Certificate details to be added.',
    image: '/certificates/java-wipro.jpg',
    radius: 50,
    dropDelay: 2.9,
    startX: 145,
  },
  {
    id: 'cyber',
    kind: 'cert',
    title: 'Cyber',
    subtitle: 'Supraja',
    fullTitle: 'Cyber Supraja',
    detail: 'Certificate details to be added.',
    image: '',
    radius: 52,
    dropDelay: 3.15,
    startX: 545,
  },
];

function drawDottedJarOutline(ctx, alpha) {
  if (alpha <= 0.01) return;
  const pad = 10;
  const x0 = pad;
  const y0 = 12;
  const x1 = JAR_W - pad;
  const y1 = JAR_H - pad;
  const r = 34;

  const pts = [];
  const step = 11;
  // Left wall down
  for (let y = y0; y <= y1 - r; y += step) pts.push({ x: x0, y });
  // Bottom-left corner
  for (let a = Math.PI; a >= Math.PI / 2; a -= 0.22) {
    pts.push({ x: x0 + r + Math.cos(a) * r, y: y1 - r + Math.sin(a) * r });
  }
  // Bottom wall right
  for (let x = x0 + r; x <= x1 - r; x += step) pts.push({ x, y: y1 });
  // Bottom-right corner
  for (let a = Math.PI / 2; a >= 0; a -= 0.22) {
    pts.push({ x: x1 - r + Math.cos(a) * r, y: y1 - r + Math.sin(a) * r });
  }
  // Right wall up
  for (let y = y1 - r; y >= y0; y -= step) pts.push({ x: x1, y });

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#FF2E3E';
  for (let i = 0; i < pts.length; i++) {
    ctx.fillRect(Math.round(pts[i].x) - 2, Math.round(pts[i].y) - 2, 4, 4);
  }
  ctx.restore();
}

function drawDottedBall(ctx, x, y, radius, isAchievement) {
  // Subtle dark/red interior fill
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius - 2, 0, Math.PI * 2);
  ctx.fillStyle = isAchievement ? 'rgba(185, 22, 36, 0.88)' : 'rgba(14, 10, 11, 0.92)';
  ctx.fill();

  // Dotted interior grid inside circle
  ctx.fillStyle = isAchievement ? 'rgba(255, 110, 120, 0.35)' : 'rgba(255, 46, 62, 0.22)';
  const gStep = 8;
  const rInner = radius - 8;
  const rInnerSq = rInner * rInner;
  for (let dy = -rInner; dy <= rInner; dy += gStep) {
    for (let dx = -rInner; dx <= rInner; dx += gStep) {
      if (dx * dx + dy * dy <= rInnerSq) {
        ctx.fillRect(Math.round(x + dx) - 1, Math.round(y + dy) - 1, 2, 2);
      }
    }
  }

  // Dotted rim
  const rimCount = Math.max(24, Math.round((2 * Math.PI * radius) / 6.5));
  ctx.fillStyle = isAchievement ? '#FF6B76' : '#FF2E3E';
  for (let i = 0; i < rimCount; i++) {
    const a = (i / rimCount) * Math.PI * 2;
    const rx = x + Math.cos(a) * (radius - 2);
    const ry = y + Math.sin(a) * (radius - 2);
    ctx.fillRect(Math.round(rx) - 1.5, Math.round(ry) - 1.5, 3, 3);
  }
  ctx.restore();
}

function AchievementsContent({ active, runId, reducedMotion, isMobile, scale }) {
  const canvasRef = useRef(null);
  const ballBtnRefs = useRef([]);
  const closeBtnRef = useRef(null);
  const lastClickedIdxRef = useRef(-1);

  const [selectedItem, setSelectedItem] = useState(null);

  const closeModal = useCallback(() => {
    setSelectedItem(null);
    const prevIdx = lastClickedIdxRef.current;
    if (prevIdx >= 0) {
      setTimeout(() => ballBtnRefs.current[prevIdx]?.focus({ preventScroll: true }), 20);
    }
  }, []);

  useEffect(() => {
    if (!selectedItem) return;
    const id = setTimeout(() => closeBtnRef.current?.focus({ preventScroll: true }), 30);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedItem, closeModal]);

  // Matter.js physics + dotted jar/balls canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(JAR_W * dpr);
    canvas.height = Math.round(JAR_H * dpr);

    if (!reducedMotion && (!active || runId === 0)) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ballBtnRefs.current.forEach((btn) => {
        if (btn) btn.style.opacity = '0';
      });
      return;
    }

    const { Engine, World, Bodies, Body } = Matter;
    const engine = Engine.create({
      gravity: { x: 0, y: 1.15 },
    });

    const wallThick = 40;
    const walls = [
      // Bottom
      Bodies.rectangle(JAR_W / 2, JAR_H - 10 + wallThick / 2, JAR_W, wallThick, {
        isStatic: true,
        restitution: 0.4,
        friction: 0.15,
      }),
      // Left
      Bodies.rectangle(10 - wallThick / 2, JAR_H / 2, wallThick, JAR_H * 2, {
        isStatic: true,
        restitution: 0.4,
        friction: 0.08,
      }),
      // Right
      Bodies.rectangle(JAR_W - 10 + wallThick / 2, JAR_H / 2, wallThick, JAR_H * 2, {
        isStatic: true,
        restitution: 0.4,
        friction: 0.08,
      }),
    ];
    World.add(engine.world, walls);

    const bodies = ITEMS.map((item, idx) => {
      const b = Bodies.circle(
        item.startX,
        reducedMotion ? 80 + (idx % 4) * 90 : -item.radius - 20 - idx * 14,
        item.radius,
        {
          restitution: 0.42,
          friction: 0.08,
          frictionAir: 0.015,
          density: 0.002,
        }
      );
      return b;
    });

    if (reducedMotion) {
      World.add(engine.world, bodies);
      for (let step = 0; step < 220; step++) {
        Engine.update(engine, 1000 / 60);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, JAR_W, JAR_H);
      drawDottedJarOutline(ctx, 1);

      bodies.forEach((b, idx) => {
        const item = ITEMS[idx];
        drawDottedBall(
          ctx,
          b.position.x,
          b.position.y,
          item.radius,
          item.kind === 'achievement'
        );
        const btn = ballBtnRefs.current[idx];
        if (btn) {
          btn.style.opacity = '1';
          btn.style.transform = `translate3d(${((b.position.x - item.radius) / JAR_W) * 100}%, 0, 0)`;
          btn.style.left = `${(b.position.x - item.radius) * (isMobile ? 1 : scale)}px`;
          btn.style.top = `${(b.position.y - item.radius) * (isMobile ? 1 : scale)}px`;
          btn.style.transform = 'none';
        }
      });

      return () => {
        World.clear(engine.world, false);
        Engine.clear(engine);
      };
    }

    const added = new Array(ITEMS.length).fill(false);
    let rafId = 0;
    let startTimestamp = null;
    let lastNow = null;
    let pausedAt = null;
    let accumulatedPause = 0;
    let isDocVisible = !document.hidden;

    const renderFrame = (now) => {
      if (!isDocVisible) {
        rafId = 0;
        return;
      }

      if (startTimestamp === null) startTimestamp = now;
      if (lastNow === null) lastNow = now;
      const dt = Math.min(32, now - lastNow);
      lastNow = now;

      const t = (now - startTimestamp - accumulatedPause) / 1000;

      // Drop balls after jar appears (0.4s)
      for (let i = 0; i < ITEMS.length; i++) {
        if (!added[i] && t >= ITEMS[i].dropDelay) {
          added[i] = true;
          Body.setVelocity(bodies[i], {
            x: (i % 2 === 0 ? 1 : -1) * 0.6,
            y: 1.5,
          });
          World.add(engine.world, bodies[i]);
        }
      }

      Engine.update(engine, dt);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, JAR_W, JAR_H);

      const jarAlpha = easeOutCubic(progressBetween(t, 0.35, 0.9));
      drawDottedJarOutline(ctx, jarAlpha);

      const rect = canvas.getBoundingClientRect();
      const dispScaleX = rect.width / JAR_W;
      const dispScaleY = rect.height / JAR_H;

      for (let i = 0; i < bodies.length; i++) {
        const btn = ballBtnRefs.current[i];
        if (!added[i]) {
          if (btn) btn.style.opacity = '0';
          continue;
        }

        const b = bodies[i];
        const item = ITEMS[i];
        drawDottedBall(
          ctx,
          b.position.x,
          b.position.y,
          item.radius,
          item.kind === 'achievement'
        );

        if (btn) {
          const diamX = item.radius * 2 * dispScaleX;
          const diamY = item.radius * 2 * dispScaleY;
          const bx = (b.position.x - item.radius) * dispScaleX;
          const by = (b.position.y - item.radius) * dispScaleY;
          btn.style.opacity = '1';
          btn.style.width = `${diamX}px`;
          btn.style.height = `${diamY}px`;
          btn.style.transform = `translate3d(${bx}px, ${by}px, 0)`;
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    const onVisibilityChange = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible && !rafId) {
        if (pausedAt !== null && startTimestamp !== null) {
          accumulatedPause += performance.now() - pausedAt;
          pausedAt = null;
        }
        lastNow = performance.now();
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
      World.clear(engine.world, false);
      Engine.clear(engine);
    };
  }, [active, runId, reducedMotion, isMobile, scale]);

  return (
    <div className="ac-stage">
      {/* Left column: DrawIn text (never wrapping jar/balls) */}
      <div className="ac-left">
        <DrawIn
          className="ac-header"
          delay={0.3}
          active={active}
          runId={runId}
          reducedMotion={reducedMotion}
        >
          <div className="ac-label-row">
            <span className="ac-label-line" aria-hidden="true" />
            <span className="ac-label-text">A&amp;C</span>
          </div>
          <h2 className="ac-heading">
            <span className="ac-heading-white">WHAT</span>
            <br />
            <span className="ac-heading-white">I&rsquo;VE</span>
            <br />
            <span className="ac-heading-red">EARNED.</span>
          </h2>
        </DrawIn>

        <DrawIn
          className="ac-desc-wrap"
          delay={0.65}
          active={active}
          runId={runId}
          reducedMotion={reducedMotion}
        >
          <p className="ac-desc">
            Achievements and certifications. Click a ball to see more.
          </p>
        </DrawIn>

        <DrawIn
          className="ac-legend"
          delay={0.95}
          active={active}
          runId={runId}
          reducedMotion={reducedMotion}
        >
          <div className="ac-legend-row">
            <span className="ac-legend-dot ac-legend-dot--solid" aria-hidden="true" />
            <span>Achievements</span>
          </div>
          <div className="ac-legend-row">
            <span className="ac-legend-dot ac-legend-dot--dark" aria-hidden="true" />
            <span>Certifications</span>
          </div>
        </DrawIn>
      </div>

      {/* Right column: Dotted jar & physics balls (NOT wrapped in DrawIn) */}
      <div className="ac-jar-wrap">
        <div className="ac-jar-inner">
          <canvas ref={canvasRef} className="ac-jar-canvas" aria-hidden="true" />

          <div className="ac-balls-overlay">
            {ITEMS.map((item, idx) => (
              <button
                key={item.id}
                ref={(el) => {
                  ballBtnRefs.current[idx] = el;
                }}
                type="button"
                className={`ac-ball-btn ac-ball-btn--${item.kind}`}
                onClick={() => {
                  lastClickedIdxRef.current = idx;
                  setSelectedItem(item);
                }}
                aria-label={`${item.fullTitle} — ${item.detail}`}
              >
                <span className="ac-ball-title">{item.title}</span>
                <span className="ac-ball-sub">{item.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Certificate / Achievement Popup Modal */}
      {selectedItem && (
        <div
          className="ac-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ac-modal-title"
        >
          <div className="ac-modal-card">
            <button
              ref={closeBtnRef}
              type="button"
              className="ac-modal-close"
              onClick={closeModal}
              aria-label="Close certificate popup"
            >
              ×
            </button>

            {selectedItem.image ? (
              <div className="ac-modal-img-wrap">
                <img
                  src={selectedItem.image}
                  alt={selectedItem.fullTitle}
                  className="ac-modal-img"
                />
              </div>
            ) : (
              <div className="ac-modal-text-card">
                <span className="ac-modal-badge">
                  {selectedItem.kind === 'achievement'
                    ? 'ACHIEVEMENT'
                    : 'CERTIFICATION'}
                </span>
                <p className="ac-modal-detail">{selectedItem.detail}</p>
              </div>
            )}

            <div className="ac-modal-caption">
              <h3 id="ac-modal-title" className="ac-modal-title">
                {selectedItem.fullTitle}
              </h3>
              {selectedItem.image && (
                <p className="ac-modal-sub">{selectedItem.detail}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Achievements() {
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
  const stageX = isMobile ? 0 : (viewport.w - stageW) / 2;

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
      id="achievements"
      className={`achievements ${isMobile ? 'achievements--mobile' : 'achievements--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-w': `${stageW}px`,
      }}
    >
      <AchievementsContent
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
