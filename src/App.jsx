import { useEffect, useState } from 'react';
import About from './components/About.jsx';
import CursorTrail from './components/CursorTrail.jsx';
import Hero from './components/Hero.jsx';
import Navbar from './components/Navbar.jsx';

export default function App() {
  const [activeNav, setActiveNav] = useState('#home');

  useEffect(() => {
    const homeEl = document.getElementById('home');
    const aboutEl = document.getElementById('about');
    if (!homeEl || !aboutEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.4) {
            setActiveNav(`#${entry.target.id}`);
          }
        }
      },
      { threshold: [0.4] }
    );

    observer.observe(homeEl);
    observer.observe(aboutEl);
    return () => observer.disconnect();
  }, []);

  return (
    <main>
      <CursorTrail />
      <Navbar activeNav={activeNav} />
      <Hero />
      <About />
    </main>
  );
}
