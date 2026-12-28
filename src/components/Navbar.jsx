import { useEffect, useRef, useState } from 'react';
import { DESIGN_H, DESIGN_W, easeOutCubic, progressBetween } from '../utils/timeline.js';
import './Navbar.css';

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contacts', href: '#contacts' },
];

export default function Navbar({ activeNav = '#home' }) {
  const skRef = useRef(null);
  const pillRef = useRef(null);
  const mobileBarRef = useRef(null);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : DESIGN_W,
    h: typeof window !== 'undefined' ? window.innerHeight : DESIGN_H,
  }));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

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

  // Fade in once at 1.3s..2.0s on initial page load, then stay constant
  useEffect(() => {
    const setOpacity = (val) => {
      if (skRef.current) skRef.current.style.opacity = val;
      if (pillRef.current) pillRef.current.style.opacity = val;
      if (mobileBarRef.current) mobileBarRef.current.style.opacity = val;
    };

    if (reducedMotion) {
      setOpacity('1');
      return;
    }

    let rafId = 0;
    let start = null;

    const tick = (now) => {
      if (start === null) start = now;
      const t = (now - start) / 1000;
      const p = easeOutCubic(progressBetween(t, 1.3, 2.0));
      setOpacity(String(p));
      if (t < 2.05) {
        rafId = requestAnimationFrame(tick);
      } else {
        setOpacity('1');
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, isMobile]);

  return (
    <header
      className={`site-nav ${isMobile ? 'site-nav--mobile' : 'site-nav--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-w': `${stageW}px`,
      }}
    >
      <div className="site-nav-stage">
        {isMobile ? (
          <div ref={mobileBarRef} className="mobile-nav-bar">
            <a href="#home" className="nav-monogram">
              SK
            </a>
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
                      className={`nav-pill-item ${
                        activeNav === item.href ? 'nav-pill-item--active' : ''
                      }`}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              </div>
            )}
          </div>
        ) : (
          <>
            <a ref={skRef} href="#home" className="nav-monogram">
              SK
            </a>
            <nav ref={pillRef} className="nav-pill" aria-label="Primary">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={`nav-pill-item ${
                    activeNav === item.href ? 'nav-pill-item--active' : ''
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
