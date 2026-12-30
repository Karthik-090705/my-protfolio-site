import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DOORS,
  getDoorCount,
  getOtherDoorLabels,
  getProjectsForDoor,
} from '../data/projects.js';
import { useReplayOnView } from '../hooks/useReplayOnView.js';
import { DOOR_ICON_SIZE, buildDoorIconDots } from '../utils/doorIcons.js';
import {
  DESIGN_H,
  DESIGN_W,
  getBuildInState,
} from '../utils/timeline.js';
import SelectionOverlay from './SelectionOverlay.jsx';
import './Projects.css';

const HEADING_BUILD_IN = { start: 0.3, offsetX: -40, offsetY: 20 };
const DOOR_BUILD_STARTS = [0.7, 1.0, 1.3, 1.6];

function parseDoorFromHash() {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(/^#projects\/([a-z0-9-]+)$/i);
  if (!match) return null;
  const id = match[1].toLowerCase();
  return DOORS.some((d) => d.id === id) ? id : null;
}

function DoorDottedIcon({ kind }) {
  const canvasRef = useRef(null);
  const dots = useMemo(() => buildDoorIconDots(kind), [kind]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const target = Math.round(DOOR_ICON_SIZE * dpr);
    if (canvas.width !== target || canvas.height !== target) {
      canvas.width = target;
      canvas.height = target;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, DOOR_ICON_SIZE, DOOR_ICON_SIZE);
    ctx.fillStyle = '#FF5C68';
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      ctx.fillRect(d.x - 1, d.y - 1, 2.4, 2.4);
    }
  }, [dots]);

  return (
    <canvas
      ref={canvasRef}
      className="door-icon-canvas"
      aria-hidden="true"
    />
  );
}

function CardSwirlDots({ initials, hovered, reducedMotion }) {
  const canvasRef = useRef(null);
  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;

  const particles = useMemo(() => {
    const list = [];
    for (let i = 0; i < 64; i++) {
      const angle = (i / 64) * Math.PI * 2 + (i % 5) * 0.3;
      const radius = 16 + (i % 7) * 6.5;
      const speed = (0.35 + (i % 4) * 0.16) * (i % 2 === 0 ? 1 : -1);
      list.push({
        angle,
        radius,
        speed,
        size: i % 3 === 0 ? 2.8 : 2,
        bright: i % 4 === 0,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 140;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    let lastNow = null;
    let phase = 0;

    const draw = (now) => {
      if (lastNow === null) lastNow = now;
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const mult = hoveredRef.current ? 2.8 : 1;
      phase += dt * mult;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const a = p.angle + phase * p.speed;
        const x = cx + Math.cos(a) * p.radius;
        const y = cy + Math.sin(a) * p.radius;
        ctx.fillStyle = p.bright ? '#FFAAA0' : '#FF2E3E';
        ctx.globalAlpha = p.bright ? 0.85 : 0.65;
        ctx.fillRect(Math.round(x), Math.round(y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [particles, reducedMotion]);

  return (
    <div className="proj-card-visual">
      <canvas ref={canvasRef} className="proj-swirl-canvas" aria-hidden="true" />
      <span className="proj-initials">{initials}</span>
    </div>
  );
}

function ProjectCard({ project, currentDoorId, index, reducedMotion }) {
  const [hovered, setHovered] = useState(false);
  const otherDoors = getOtherDoorLabels(project, currentDoorId);
  const hasLinks = Boolean(project.github || project.demo);

  return (
    <article
      className={`proj-card ${hovered ? 'proj-card--hovered' : ''}`}
      style={{ '--card-i': index }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {project.image ? (
        <div className="proj-card-visual">
          <img
            src={project.image}
            alt={`${project.name} preview`}
            className="proj-card-img"
          />
        </div>
      ) : (
        <CardSwirlDots
          initials={project.initials}
          hovered={hovered}
          reducedMotion={reducedMotion}
        />
      )}

      <div className="proj-card-info">
        <h4 className="proj-card-name">{project.name}</h4>
        <p className="proj-card-desc">{project.description}</p>

        <div className="proj-card-tags">
          {project.tags.map((tag) => (
            <span key={tag} className="proj-tag">
              {tag}
            </span>
          ))}
        </div>

        {otherDoors.length > 0 && (
          <div className="proj-also-behind">
            Also behind: {otherDoors.join(', ')}
          </div>
        )}

        {hasLinks && (
          <div className="proj-card-links">
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="proj-link-btn"
              >
                GitHub
              </a>
            )}
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="proj-link-btn"
              >
                Live Demo
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function ProjectsContent({
  active,
  runId,
  reducedMotion,
  isMobile,
  scale,
  stageW,
  stageX,
  initialDoorId,
}) {
  const headingRef = useRef(null);
  const doorWrapRefs = useRef([]);
  const doorBtnRefs = useRef([]);
  const closeBtnRef = useRef(null);
  const timersRef = useRef([]);

  const [overlayState, setOverlayState] = useState(null);
  const [phase, setPhase] = useState(() =>
    initialDoorId ? 'room' : 'hall'
  ); // 'hall' | 'swinging' | 'zooming' | 'room' | 'closing-cards' | 'closing-zoom' | 'closing-door'
  const [selectedDoorId, setSelectedDoorId] = useState(initialDoorId);
  const [ripple, setRipple] = useState(null);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const clearPhaseTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearPhaseTimers();
  }, [clearPhaseTimers]);

  // Entrance build-in animation (heading + 4 doors 0.3s apart)
  useEffect(() => {
    if (reducedMotion || initialDoorId) {
      if (headingRef.current) {
        headingRef.current.style.opacity = '1';
        headingRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      doorWrapRefs.current.forEach((el) => {
        if (!el) return;
        el.style.opacity = '1';
        el.style.transform = 'translate3d(0, 0, 0)';
      });
      setOverlayState(null);
      return;
    }

    if (!active || runId === 0) {
      if (headingRef.current) headingRef.current.style.opacity = '0';
      doorWrapRefs.current.forEach((el) => {
        if (el) el.style.opacity = '0';
      });
      setOverlayState(null);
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

      const dStates = DOOR_BUILD_STARTS.map((start) =>
        getBuildInState(t, { start, offsetX: 0, offsetY: 56 }, false)
      );
      dStates.forEach((st, idx) => {
        const el = doorWrapRefs.current[idx];
        if (!el) return;
        el.style.opacity = String(st.opacity);
        el.style.transform = `translate3d(${st.dx * scale}px, ${st.dy * scale}px, 0)`;
      });

      if (t <= 3.1) {
        setOverlayState({ heading: hState, doors: dStates });
      } else if (!overlaysCleared) {
        overlaysCleared = true;
        setOverlayState(null);
      }

      if (t <= 3.3) {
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
  }, [active, runId, reducedMotion, scale, initialDoorId]);

  const openDoor = useCallback(
    (doorId, idx, event, pushHistory = true) => {
      // Ignore extra clicks while a door is animating
      if (phase !== 'hall') return;

      const btn = doorBtnRefs.current[idx];
      if (btn && event) {
        const rect = btn.getBoundingClientRect();
        const rx = event.clientX ? event.clientX - rect.left : rect.width / 2;
        const ry = event.clientY ? event.clientY - rect.top : rect.height / 2;
        setRipple({ doorId, x: rx, y: ry });
      }

      // Compute zoom origin around the clicked door center
      const originX = isMobile ? 50 : 18 + idx * 21.5;
      const originY = isMobile ? (idx < 2 ? 36 : 74) : 56;
      setZoomOrigin({ x: originX, y: originY });

      setSelectedDoorId(doorId);

      if (pushHistory && typeof window !== 'undefined') {
        const targetHash = `#projects/${doorId}`;
        if (window.location.hash !== targetHash) {
          window.history.pushState({ doorId }, '', targetHash);
        }
      }

      if (reducedMotion) {
        setPhase('room');
        setRipple(null);
        return;
      }

      clearPhaseTimers();
      setPhase('swinging');

      // 0.9s swing -> 0.8s zoom -> room
      const t1 = setTimeout(() => {
        setPhase('zooming');
        setRipple(null);
      }, 900);

      const t2 = setTimeout(() => {
        setPhase('room');
      }, 1700);

      timersRef.current.push(t1, t2);
    },
    [phase, isMobile, reducedMotion, clearPhaseTimers]
  );

  const closeRoom = useCallback(
    (updateHash = true) => {
      if (phase !== 'room') return;

      const prevDoorIdx = DOORS.findIndex((d) => d.id === selectedDoorId);

      if (updateHash && typeof window !== 'undefined') {
        if (window.location.hash.startsWith('#projects/')) {
          window.history.replaceState(null, '', '#projects');
        }
      }

      if (reducedMotion) {
        setPhase('hall');
        setSelectedDoorId(null);
        if (prevDoorIdx >= 0) {
          setTimeout(() => doorBtnRefs.current[prevDoorIdx]?.focus(), 20);
        }
        return;
      }

      clearPhaseTimers();
      setPhase('closing-cards');

      const t1 = setTimeout(() => {
        setPhase('closing-zoom');
      }, 220);

      const t2 = setTimeout(() => {
        setPhase('closing-door');
      }, 920);

      const t3 = setTimeout(() => {
        setPhase('hall');
        setSelectedDoorId(null);
        if (prevDoorIdx >= 0) {
          doorBtnRefs.current[prevDoorIdx]?.focus({ preventScroll: true });
        }
      }, 1720);

      timersRef.current.push(t1, t2, t3);
    },
    [phase, selectedDoorId, reducedMotion, clearPhaseTimers]
  );

  // Move focus into the room on open
  useEffect(() => {
    if (phase === 'room') {
      const id = setTimeout(() => closeBtnRef.current?.focus({ preventScroll: true }), 40);
      return () => clearTimeout(id);
    }
  }, [phase]);

  // Escape key closes the room
  useEffect(() => {
    if (phase !== 'room') return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRoom(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, closeRoom]);

  // Browser Back / hashchange support (#projects/web)
  useEffect(() => {
    const onHashOrPop = () => {
      const hashDoor = parseDoorFromHash();
      if (!hashDoor && phase === 'room') {
        closeRoom(false);
      } else if (hashDoor && phase === 'hall') {
        const idx = DOORS.findIndex((d) => d.id === hashDoor);
        if (idx >= 0) openDoor(hashDoor, idx, null, false);
      }
    };
    window.addEventListener('popstate', onHashOrPop);
    window.addEventListener('hashchange', onHashOrPop);
    return () => {
      window.removeEventListener('popstate', onHashOrPop);
      window.removeEventListener('hashchange', onHashOrPop);
    };
  }, [phase, closeRoom, openDoor]);

  // Close room when leaving the section
  useEffect(() => {
    if (!active && phase === 'room') {
      closeRoom(true);
    }
  }, [active, phase, closeRoom]);

  const activeDoor = DOORS.find((d) => d.id === selectedDoorId) || null;
  const activeProjects = selectedDoorId ? getProjectsForDoor(selectedDoorId) : [];

  const isHallZoomed =
    phase === 'zooming' || phase === 'room' || phase === 'closing-cards';
  const showRoom =
    phase === 'room' || phase === 'closing-cards' || phase === 'closing-zoom';

  return (
    <div className="proj-inner">
      {/* DOOR HALL (stays mounted so inline opacities are never lost on close) */}
      <div
        className={`proj-hall ${
          isHallZoomed ? 'proj-hall--zoomed' : ''
        } ${phase === 'room' ? 'proj-hall--behind' : ''} ${
          phase === 'closing-zoom' ? 'proj-hall--unzooming' : ''
        }`}
        style={{
          transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
        }}
        aria-hidden={phase === 'room'}
      >
          <div
            className="proj-stage"
            style={
              isMobile
                ? undefined
                : { width: `${stageW}px`, marginLeft: `${stageX}px` }
            }
          >
            {/* Header */}
            <div ref={headingRef} className="proj-header">
              <div className="proj-header-left">
                <div className="proj-label-row">
                  <span className="proj-label-line" aria-hidden="true" />
                  <span className="proj-label-text">PROJECTS</span>
                </div>
                <h2 className="proj-heading">
                  <span className="proj-heading-pick">PICK A </span>
                  <span className="proj-heading-door">DOOR</span>
                </h2>
              </div>

              <p className="proj-subtitle">Open one to see what I built</p>
              <SelectionOverlay state={overlayState?.heading} />
            </div>

            {/* Four Doors */}
            <div className="proj-doors-grid">
              {DOORS.map((door, idx) => {
                const count = getDoorCount(door.id);
                const isSelected = selectedDoorId === door.id;
                const isSwungOpen =
                  isSelected &&
                  (phase === 'swinging' ||
                    phase === 'zooming' ||
                    phase === 'closing-cards' ||
                    phase === 'closing-zoom');

                return (
                  <div
                    key={door.id}
                    ref={(el) => {
                      doorWrapRefs.current[idx] = el;
                    }}
                    className="door-slot"
                  >
                    <div className="door-frame">
                      {/* Lit red corridor behind the door */}
                      <div
                        className={`door-corridor ${
                          isSwungOpen ? 'door-corridor--lit' : ''
                        }`}
                        aria-hidden="true"
                      />

                      {/* 3D swinging door leaf */}
                      <button
                        ref={(el) => {
                          doorBtnRefs.current[idx] = el;
                        }}
                        type="button"
                        className={`door-leaf ${
                          isSwungOpen ? 'door-leaf--open' : ''
                        }`}
                        onClick={(e) => openDoor(door.id, idx, e, true)}
                        aria-label={`Open ${door.name} door (${count} ${
                          count === 1 ? 'project' : 'projects'
                        })`}
                      >
                        <div className="door-panel-top">
                          <span className="door-num">{door.num}</span>
                          <DoorDottedIcon kind={door.icon} />
                        </div>

                        <span className="door-handle" aria-hidden="true" />

                        <div className="door-panel-bottom">
                          <span className="door-short">{door.short}</span>
                          <span className="door-count">
                            {count} {count === 1 ? 'project' : 'projects'}
                          </span>
                        </div>

                        {ripple && ripple.doorId === door.id && (
                          <span
                            className="door-ripple"
                            style={{ left: ripple.x, top: ripple.y }}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>

                    <SelectionOverlay state={overlayState?.doors?.[idx]} />
                  </div>
                );
              })}

              {!isMobile && <div className="proj-floor-line" aria-hidden="true" />}
            </div>
          </div>
        </div>

      {/* INSIDE ROOM */}
      {showRoom && activeDoor && (
        <div
          className={`proj-room ${
            phase === 'closing-cards' || phase === 'closing-zoom'
              ? 'proj-room--closing'
              : 'proj-room--open'
          }`}
          role="region"
          aria-label={`${activeDoor.name} projects`}
        >
          <div
            className="proj-room-stage"
            style={
              isMobile
                ? undefined
                : { width: `${stageW}px`, marginLeft: `${stageX}px` }
            }
          >
            <div className="proj-room-header">
              <div>
                <div className="proj-room-kicker">
                  {activeDoor.num} / PROJECTS
                </div>
                <h3 className="proj-room-title">{activeDoor.name}</h3>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                className="proj-close-btn"
                onClick={() => closeRoom(true)}
              >
                Close door
              </button>
            </div>

            <div className="proj-cards-grid">
              {activeProjects.map((project, pIdx) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  currentDoorId={activeDoor.id}
                  index={pIdx}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Projects() {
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
  const [initialDoorId] = useState(() => parseDoorFromHash());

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

  // Scroll into view if loaded with #projects/web
  useEffect(() => {
    if (initialDoorId && sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'auto' });
    }
  }, [initialDoorId]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      className={`projects ${isMobile ? 'projects--mobile' : 'projects--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-w': `${stageW}px`,
      }}
    >
      <ProjectsContent
        key={runId}
        active={active}
        runId={runId}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
        scale={scale}
        stageW={stageW}
        stageX={stageX}
        initialDoorId={runId <= 1 ? initialDoorId : null}
      />
    </section>
  );
}
