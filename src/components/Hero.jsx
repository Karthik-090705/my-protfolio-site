import { useEffect, useRef, useState } from 'react';
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn } from 'react-icons/fa';
import { useSectionReplay } from '../hooks/useSectionReplay.js';
import { buildPortraitParticles, loadImage } from '../utils/portrait.js';
import {
  BUILD_INS,
  DESIGN_H,
  DESIGN_W,
  TRACING_LINES,
  easeOutCubic,
  getBuildInState,
  progressBetween,
} from '../utils/timeline.js';
import SelectionOverlay from './SelectionOverlay.jsx';
import './Hero.css';

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contacts', href: '#contacts' },
];

const SOCIAL_LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com', Icon: FaLinkedinIn },
  { label: 'GitHub', href: 'https://github.com', Icon: FaGithub },
  { label: 'Instagram', href: 'https://www.instagram.com', Icon: FaInstagram },
  { label: 'Facebook', href: 'https://www.facebook.com', Icon: FaFacebookF },
];

export default function Hero({ activeNav = '#home' }) {
  const heroRef = useRef(null);
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const offscreenRef = useRef(null);
  const imgDataRef = useRef(null);
  const uint32Ref = useRef(null);

  const mouseRef = useRef({ x: -9999, y: -9999, active: false });

  // DOM refs for direct 60fps transform/opacity updates
  const introSkRef = useRef(null);
  const navSkRef = useRef(null);
  const navPillRef = useRef(null);
  const greetingRef = useRef(null);
  const headline1Ref = useRef(null);
  const headline2Ref = useRef(null);
  const headline3Ref = useRef(null);
  const rolesRef = useRef(null);
  const descriptionRef = useRef(null);
  const buttonRef = useRef(null);
  const socialColRef = useRef(null);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : DESIGN_W,
    h: typeof window !== 'undefined' ? window.innerHeight : DESIGN_H,
  }));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  // Build-in overlays: removed from DOM after 5.4s
  const [overlayState, setOverlayState] = useState(null);
  const { isActive: heroActive, visitCount: heroVisitCount } = useSectionReplay(
    heroRef,
    { reducedMotion }
  );

  const isMobile = viewport.w < 768;
  const showPersistentExtraCursors = !isMobile && !isTouch && !reducedMotion;

  // Proportional scale and stage offsets on 1280x720 design canvas
  const scale = isMobile
    ? 1
    : Math.min(viewport.w / DESIGN_W, viewport.h / DESIGN_H);
  const stageW = isMobile ? viewport.w : DESIGN_W * scale;
  const stageH = isMobile ? viewport.h : DESIGN_H * scale;
  const stageX = isMobile ? 0 : (viewport.w - stageW) / 2;
  const stageY = isMobile ? 0 : (viewport.h - stageH) / 2;

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqCoarse = window.matchMedia('(pointer: coarse)');
    const onMotionChange = (e) => setReducedMotion(e.matches);
    const onCoarseChange = (e) => setIsTouch(e.matches);

    window.addEventListener('resize', onResize);
    mqMotion.addEventListener('change', onMotionChange);
    mqCoarse.addEventListener('change', onCoarseChange);
    return () => {
      window.removeEventListener('resize', onResize);
      mqMotion.removeEventListener('change', onMotionChange);
      mqCoarse.removeEventListener('change', onCoarseChange);
    };
  }, []);

  // Load portrait & build particles (head centered at x=945 on desktop, centered top on mobile)
  useEffect(() => {
    let cancelled = false;
    loadImage('/me.png')
      .then((img) => {
        if (cancelled) return;
        const canvasW = isMobile ? Math.max(320, Math.round(viewport.w)) : DESIGN_W;
        const canvasH = isMobile ? Math.max(560, Math.round(viewport.h)) : DESIGN_H;
        const step = isMobile ? 6 : 4;
        const headCenterX = isMobile ? Math.round(canvasW / 2) : 945;
        const topY = isMobile ? 68 : 90;
        const bottomY = isMobile ? Math.round(canvasH * 0.45) : 690;

        particlesRef.current = buildPortraitParticles(img, {
          canvasW,
          canvasH,
          headCenterX,
          topY,
          bottomY,
          step,
        });

        const off = document.createElement('canvas');
        off.width = canvasW;
        off.height = canvasH;
        const offCtx = off.getContext('2d');
        const imgData = offCtx.createImageData(canvasW, canvasH);
        offscreenRef.current = off;
        imgDataRef.current = imgData;
        uint32Ref.current = new Uint32Array(imgData.data.buffer);
      })
      .catch((err) => {
        console.error('Failed to load /me.png:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [isMobile, isMobile ? viewport.w : 0, isMobile ? viewport.h : 0]);

  // Track real mouse position for particle repulsion only (real cursor stays normal)
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const onPointerMove = (e) => {
      const rect = heroEl.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const onPointerLeave = () => {
      mouseRef.current.active = false;
    };

    heroEl.addEventListener('pointermove', onPointerMove);
    heroEl.addEventListener('pointerleave', onPointerLeave);
    return () => {
      heroEl.removeEventListener('pointermove', onPointerMove);
      heroEl.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  // Single requestAnimationFrame loop with useSectionReplay + visibility pause
  useEffect(() => {
    const canvas = canvasRef.current;
    const heroEl = heroRef.current;
    if (!canvas || !heroEl) return;

    const ctx = canvas.getContext('2d');

    if (!reducedMotion && (!heroActive || heroVisitCount === 0)) {
      if (introSkRef.current) {
        introSkRef.current.style.opacity = '0';
        introSkRef.current.style.visibility = 'hidden';
      }
      setOverlayState(null);
      for (let i = 0; i < particlesRef.current.length; i++) {
        particlesRef.current[i].ox = 0;
        particlesRef.current[i].oy = 0;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    let isDocVisible = !document.hidden;
    let startTimestamp = null;
    let pausedAt = null;
    let accumulatedPause = 0;
    let buildInsCleared = reducedMotion;
    const showSkIntro = heroVisitCount === 1 && !reducedMotion;
    const timeOffset = showSkIntro ? 0 : 1.25;

    const lineMeta = TRACING_LINES.map((pts) => {
      let total = 0;
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const dx = pts[i + 1].x - pts[i].x;
        const dy = pts[i + 1].y - pts[i].y;
        const len = Math.hypot(dx, dy);
        segs.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y, len });
        total += len;
      }
      return { segs, total };
    });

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
      const t = reducedMotion
        ? 10
        : (now - startTimestamp - accumulatedPause) / 1000 + timeOffset;

      const dpr = syncCanvasSize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewport.w, viewport.h);

      // 1. Intro large "SK" (0.15 to 1.0 wipe in, 1.2 to 1.6 fade out) — first page load only
      if (introSkRef.current) {
        if (!showSkIntro || t >= 2) {
          introSkRef.current.style.opacity = '0';
          introSkRef.current.style.visibility = 'hidden';
        } else {
          const wipeP = easeOutCubic(progressBetween(t, 0.15, 1.5));
          const fadeOutP = easeOutCubic(progressBetween(t, 1.2, 1.6));
          introSkRef.current.style.visibility = 'visible';
          introSkRef.current.style.opacity = String(t < 0.15 ? 0 : 1 - fadeOutP);
          introSkRef.current.style.clipPath = `inset(0 ${(1 - wipeP) * 100}% 0 0)`;
        }
      }

      // 2. "SK" and pill nav fade in (1.3 to 2.0)
      const navOpacity = reducedMotion ? 1 : easeOutCubic(progressBetween(t, 1.3, 2.0));
      if (navSkRef.current) navSkRef.current.style.opacity = String(navOpacity);
      if (navPillRef.current) navPillRef.current.style.opacity = String(navOpacity);

      // 3. Social icons fade in at 4.2s
      if (socialColRef.current) {
        const socialOpacity = reducedMotion ? 1 : easeOutCubic(progressBetween(t, 4.2, 4.8));
        socialColRef.current.style.opacity = String(socialOpacity);
      }

      // 4. Tracing lines (2.2 to 4.8) — behind everything, 1px white at 22% opacity
      const lineP = reducedMotion ? 1 : easeOutCubic(progressBetween(t, 2.2, 4.8));
      if (lineP > 0 && !isMobile) {
        ctx.save();
        ctx.translate(stageX, stageY);
        ctx.scale(scale, scale);
        ctx.strokeStyle = 'rgba(242, 240, 235, 0.22)';
        ctx.lineWidth = 1 / scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 0; i < lineMeta.length; i++) {
          const { segs, total } = lineMeta[i];
          let remaining = total * lineP;
          if (remaining <= 0) continue;

          ctx.beginPath();
          ctx.moveTo(segs[0].x1, segs[0].y1);
          for (let s = 0; s < segs.length; s++) {
            const seg = segs[s];
            if (remaining >= seg.len) {
              ctx.lineTo(seg.x2, seg.y2);
              remaining -= seg.len;
            } else if (remaining > 0) {
              const frac = remaining / seg.len;
              ctx.lineTo(
                seg.x1 + (seg.x2 - seg.x1) * frac,
                seg.y1 + (seg.y2 - seg.y1) * frac
              );
              remaining = 0;
              break;
            }
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Particles via ImageData
      const particles = particlesRef.current;
      const off = offscreenRef.current;
      const imgData = imgDataRef.current;
      const u32 = uint32Ref.current;

      if (particles.length > 0 && off && imgData && u32) {
        const pW = off.width;
        const pH = off.height;
        u32.fill(0);

        const globalFade = reducedMotion ? 1 : easeOutCubic(progressBetween(t, 1.7, 2.3));

        if (globalFade > 0.005) {
          const mx = isMobile
            ? mouseRef.current.x
            : (mouseRef.current.x - stageX) / scale;
          const my = isMobile
            ? mouseRef.current.y
            : (mouseRef.current.y - stageY) / scale;
          const mouseActive = mouseRef.current.active && !reducedMotion;

          const repulseRadius = 110;
          const repulseRadiusSq = repulseRadius * repulseRadius;
          const repulseStrength = 60;
          const sqSize = 3;

          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];

            let px, py;
            if (reducedMotion) {
              px = p.tx;
              py = p.ty;
            } else {
              const moveStart = 1.7 + p.wait;
              const moveP = easeOutCubic(progressBetween(t, moveStart, moveStart + 1.7));
              px = p.sx + (p.tx - p.sx) * moveP;
              py = p.sy + (p.ty - p.sy) * moveP;

              // Idle drift <= 0.3px
              if (moveP > 0.95) {
                px += Math.sin(t * p.freqX + p.phaseX) * 0.28;
                py += Math.cos(t * p.freqY + p.phaseY) * 0.28;
              }

              // Mouse repulsion (radius 110px, strength 60px)
              let targetOx = 0;
              let targetOy = 0;
              if (mouseActive && moveP > 0.6) {
                const dx = px - mx;
                const dy = py - my;
                const distSq = dx * dx + dy * dy;
                if (distSq < repulseRadiusSq && distSq > 0.01) {
                  const dist = Math.sqrt(distSq);
                  const force = Math.pow(1 - dist / repulseRadius, 1.6) * repulseStrength;
                  targetOx = (dx / dist) * force;
                  targetOy = (dy / dist) * force;
                }
              }
              p.ox += (targetOx - p.ox) * 0.14;
              p.oy += (targetOy - p.oy) * 0.14;
              px += p.ox;
              py += p.oy;
            }

            const ix = Math.round(px) - 1;
            const iy = Math.round(py) - 1;
            if (ix + sqSize < 0 || ix >= pW || iy + sqSize < 0 || iy >= pH) continue;

            const a = Math.round(globalFade * 255);
            const packed = (a << 24) | (p.b << 16) | (p.g << 8) | p.r;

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
          }

          off.getContext('2d').putImageData(imgData, 0, 0);
          if (isMobile) {
            ctx.drawImage(off, 0, 0, viewport.w, viewport.h);
          } else {
            ctx.drawImage(off, stageX, stageY, stageW, stageH);
          }
        }
      }

      // 6. DOM Build-in elements
      const gState = getBuildInState(t, BUILD_INS.greeting, reducedMotion);
      const h1State = getBuildInState(t, BUILD_INS.headline1, reducedMotion);
      const h2State = getBuildInState(t, BUILD_INS.headline2, reducedMotion);
      const h3State = getBuildInState(t, BUILD_INS.headline3, reducedMotion);
      const rState = getBuildInState(t, BUILD_INS.roles, reducedMotion);
      const dState = getBuildInState(t, BUILD_INS.description, reducedMotion);
      const bState = getBuildInState(t, BUILD_INS.button, reducedMotion);

      const applyTransform = (ref, s) => {
        if (!ref.current) return;
        ref.current.style.opacity = String(s.opacity);
        ref.current.style.transform = `translate3d(${s.dx * scale}px, ${s.dy * scale}px, 0)`;
      };

      applyTransform(greetingRef, gState);
      applyTransform(headline1Ref, h1State);
      applyTransform(headline2Ref, h2State);
      applyTransform(headline3Ref, h3State);
      applyTransform(rolesRef, rState);
      applyTransform(descriptionRef, dState);
      applyTransform(buttonRef, bState);

      // Build-in overlays active only during 2.0s..5.4s, then removed from DOM
      if (!reducedMotion && t >= 1.95 && t <= 5.4) {
        setOverlayState({
          greeting: gState,
          headline1: h1State,
          headline2: h2State,
          headline3: h3State,
          roles: rState,
          description: dState,
          button: bState,
        });
      } else if (!buildInsCleared && (t > 5.4 || reducedMotion)) {
        buildInsCleared = true;
        setOverlayState(null);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      if (!rafId && isDocVisible) {
        if (pausedAt !== null && startTimestamp !== null) {
          accumulatedPause += performance.now() - pausedAt;
          pausedAt = null;
        }
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const pauseLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        pausedAt = performance.now();
      }
    };

    const onVisibilityChange = () => {
      isDocVisible = !document.hidden;
      if (isDocVisible) startLoop();
      else pauseLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    heroActive,
    heroVisitCount,
    viewport.w,
    viewport.h,
    isMobile,
    scale,
    stageX,
    stageY,
    stageW,
    stageH,
    reducedMotion,
  ]);

  return (
    <section
      ref={heroRef}
      id="home"
      className={`hero ${isMobile ? 'hero--mobile' : 'hero--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-y': `${stageY}px`,
        '--stage-w': `${stageW}px`,
        '--stage-h': `${stageH}px`,
      }}
    >
      {/* Background canvas for tracing lines & particle portrait */}
      <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />

      {/* Portrait fade to black from y=620 to the bottom */}
      <div className="portrait-fade" aria-hidden="true" />

      {/* Intro center "SK" monogram */}
      <div ref={introSkRef} className="intro-sk" aria-hidden="true">
        ARE YOU READY?
      </div>

      {/* Design-space stage */}
      <div className="hero-stage">
        {/* Top Navigation */}
        <header className="hero-nav">
          <a ref={navSkRef} href="#home" className="nav-monogram">
            SK
          </a>

          {isMobile ? (
            <>
              <button
                type="button"
                className="mobile-menu-btn"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? 'Close' : 'Menu'}
              </button>
              {mobileMenuOpen && (
                <div className="mobile-menu-panel">
                  <nav className="mobile-nav-pill" aria-label="Primary">
                    {NAV_ITEMS.map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        className={`nav-pill-item ${activeNav === item.href ? 'nav-pill-item--active' : ''}`}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.label}
                      </a>
                    ))}
                  </nav>
                </div>
              )}
            </>
          ) : (
            <nav ref={navPillRef} className="nav-pill" aria-label="Primary">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={`nav-pill-item ${activeNav === item.href ? 'nav-pill-item--active' : ''}`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}
        </header>

        {/* Red line (64..108, y=139) + Greeting (128, 132) */}
        <div ref={greetingRef} className="hero-greeting-row">
          <span className="greeting-line" aria-hidden="true" />
          <span className="greeting-hello">HELLO, I&apos;M</span>
          <span className="greeting-name">SAI KARTHIK</span>
          <SelectionOverlay state={overlayState?.greeting} />
        </div>

        {/* Stacked 92px Headline */}
        <div ref={headline1Ref} className="hero-headline hero-headline-1">
          <span>I TURN REAL</span>
          <SelectionOverlay state={overlayState?.headline1} />
        </div>
        <div ref={headline2Ref} className="hero-headline hero-headline-2">
          <span>PROBLEMS</span>
          <SelectionOverlay state={overlayState?.headline2} />
        </div>
        <div ref={headline3Ref} className="hero-headline hero-headline-3">
          <span>INTO SOFTWARE</span>
          <SelectionOverlay state={overlayState?.headline3} />
        </div>

        {/* Roles line (64, 479) */}
        <div ref={rolesRef} className="hero-roles">
          <span>FULL STACK DEVELOPER</span>
          <span className="role-slash">/</span>
          <span>AI ENTHUSIAST</span>
          <span className="role-slash">/</span>
          <span>PROBLEM SOLVER</span>
          <SelectionOverlay state={overlayState?.roles} />
        </div>

        {/* Description (64, 522) */}
        <div ref={descriptionRef} className="hero-description">
          <p>
            From a customer app for my family&apos;s tailoring shop to AI for
            plankton detection and water quality monitoring.
          </p>
          <SelectionOverlay state={overlayState?.description} />
        </div>

        {/* Button "Explore my work" (64, 596, 204x48) */}
        <div ref={buttonRef} className="hero-cta-wrap">
          <a href="#projects" className="hero-cta">
            Explore my work
          </a>
          <SelectionOverlay state={overlayState?.button} />
        </div>

        {/* Social Icons: vertical scrolling column on desktop (x=1220, y=180..540), static row on mobile */}
        <aside
          ref={socialColRef}
          className="hero-socials"
          aria-label="Social links"
        >
          {isMobile ? (
            <div className="social-row">
              {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="social-circle"
                >
                  <Icon />
                </a>
              ))}
            </div>
          ) : (
            <div className="social-track">
              {[0, 1].map((dup) => (
                <div key={dup} className="social-set" aria-hidden={dup === 1}>
                  {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                    <a
                      key={`${dup}-${label}`}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      tabIndex={dup === 1 ? -1 : 0}
                      className="social-circle"
                    >
                      <Icon />
                    </a>
                  ))}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
