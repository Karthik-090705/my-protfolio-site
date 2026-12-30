import { useEffect, useState } from 'react';
import About from './components/About.jsx';
import CursorTrail from './components/CursorTrail.jsx';
import Education from './components/Education.jsx';
import Hero from './components/Hero.jsx';
import Navbar from './components/Navbar.jsx';
import Projects from './components/Projects.jsx';
import Services from './components/Services.jsx';
import Skills from './components/Skills.jsx';

export default function App() {
  const [activeNav, setActiveNav] = useState('#home');

  useEffect(() => {
    const sections = [
      'home',
      'about',
      'education',
      'skills',
      'projects',
      'services',
      'achievements',
      'contact',
    ]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (sections.length === 0) return;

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

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <main>
      <CursorTrail activeNav={activeNav} />
      <Navbar activeNav={activeNav} />
      <Hero />
      <About />
      <Education />
      <Skills />
      <Projects />
      <Services />
      <section id="achievements" style={{ minHeight: '100svh', background: '#000000' }} />
      <section id="contact" style={{ minHeight: '100svh', background: '#000000' }} />
    </main>
  );
}
