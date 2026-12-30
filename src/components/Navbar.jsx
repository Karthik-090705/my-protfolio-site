import { useEffect, useRef, useState } from 'react';
import { easeOutCubic, progressBetween } from '../utils/timeline.js';
import './Navbar.css';

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#projects' },
  { label: 'Services', href: '#services' },
  { label: 'Achievements', href: '#achievements' },
  { label: 'Contact', href: '#contact', isContact: true },
];

export default function Navbar({ activeNav = '#home' }) {
  const skRef = useRef(null);
  const pillRef = useRef(null);
  const compactBarRef = useRef(null);

  const [winWidth, setWinWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const isCompact = winWidth < 1100;

  useEffect(() => {
    const onResize = () => setWinWidth(window.innerWidth);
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
      if (compactBarRef.current) compactBarRef.current.style.opacity = val;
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
  }, [reducedMotion, isCompact]);

  return (
    <header className={`site-nav ${isCompact ? 'site-nav--compact' : 'site-nav--desktop'}`}>
      {isCompact ? (
        <div ref={compactBarRef} className="compact-nav-bar">
          <a href="#home" className="nav-monogram">
            SK
          </a>
          <div className="compact-nav-actions">
            <a
              href="#contact"
              className={`nav-contact-btn ${
                activeNav === '#contact' ? 'nav-contact-btn--active' : ''
              }`}
              onClick={() => setMenuOpen(false)}
            >
              <span className="nav-contact-inner">Contact</span>
            </a>
            <button
              type="button"
              className="compact-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
          {menuOpen && (
            <div className="compact-menu-panel">
              <nav className="compact-menu-list" aria-label="Primary">
                {NAV_ITEMS.filter((i) => !i.isContact).map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className={`nav-pill-item ${
                      activeNav === item.href ? 'nav-pill-item--active' : ''
                    }`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
          )}
        </div>
      ) : (
        <div className="desktop-nav-bar">
          <a ref={skRef} href="#home" className="nav-monogram">
            SK
          </a>
          <nav ref={pillRef} className="nav-pill" aria-label="Primary">
            {NAV_ITEMS.map((item) =>
              item.isContact ? (
                <a
                  key={item.href}
                  href={item.href}
                  className={`nav-contact-btn ${
                    activeNav === item.href ? 'nav-contact-btn--active' : ''
                  }`}
                >
                  <span className="nav-contact-inner">{item.label}</span>
                </a>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className={`nav-pill-item ${
                    activeNav === item.href ? 'nav-pill-item--active' : ''
                  }`}
                >
                  {item.label}
                </a>
              )
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
