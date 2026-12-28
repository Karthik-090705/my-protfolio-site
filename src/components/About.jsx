import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Code, Layers } from 'lucide-react';
import { useSectionReplay } from '../hooks/useSectionReplay.js';
import { DESIGN_H, DESIGN_W, getBuildInState } from '../utils/timeline.js';
import SelectionOverlay from './SelectionOverlay.jsx';
import './About.css';

const ABOUT_BUILD_INS = {
  label: { start: 0.3, offsetX: -40, offsetY: 20 },
  heading: { start: 0.6, offsetX: 0, offsetY: 50 },
  intro: { start: 1.0, offsetX: -34, offsetY: -20 },
  editor: { start: 1.4, offsetX: 60, offsetY: 40 },
};

const PILLARS = [
  { Icon: Code, title: 'Build', subtitle: 'Real-world apps' },
  { Icon: Layers, title: 'Solve', subtitle: 'Practical problems' },
  { Icon: BookOpen, title: 'Learn', subtitle: 'New technologies' },
];

const CODE_LINES = [
  { text: 'class SaiKarthik:', tone: 'red' },
  { text: '    role = "Student and developer"', tone: 'white' },
  { text: '', tone: 'white' },
  { text: '    stack = ["FastAPI", "React",', tone: 'white' },
  { text: '             "PostgreSQL", "Twilio"]', tone: 'white' },
  { text: '', tone: 'white' },
  { text: '    def building(self):', tone: 'red' },
  { text: '        return [', tone: 'white' },
  { text: '            "Plankton detection",', tone: 'white' },
  { text: '            "Course Whiz",', tone: 'white' },
  { text: '            "VoltShare app",', tone: 'white' },
  { text: '            "Tailoring shop app",', tone: 'white' },
  { text: '        ]', tone: 'white' },
  { text: '', tone: 'white' },
  { text: '>>> SaiKarthik().building()', tone: 'grey' },
];

const FULL_CODE_TEXT = CODE_LINES.map((l) => l.text).join('\n');

const TYPING_START = 2.9;
const CHARS_PER_SEC = 42;
const LINE_PAUSE = 0.14;

function buildTypingSchedule() {
  let cursorTime = TYPING_START;
  return CODE_LINES.map((line) => {
    const leadingSpaces = line.text.match(/^ */)[0].length;
    const contentLen = line.text.length - leadingSpaces;
    const start = cursorTime;
    const duration = contentLen / CHARS_PER_SEC;
    const end = start + duration;
    cursorTime = end + LINE_PAUSE;
    return {
      ...line,
      leadingSpaces,
      start,
      end,
    };
  });
}

const EMPTY_TYPING = {
  visibleLines: [],
  activeLine: -1,
  caretBlinkOn: false,
  showCaret: false,
};

export default function About() {
  const sectionRef = useRef(null);
  const labelRef = useRef(null);
  const headingRef = useRef(null);
  const introRef = useRef(null);
  const editorRef = useRef(null);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : DESIGN_W,
    h: typeof window !== 'undefined' ? window.innerHeight : DESIGN_H,
  }));
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const { isActive, visitCount } = useSectionReplay(sectionRef, { reducedMotion });

  const [overlayState, setOverlayState] = useState(null);
  const [typingState, setTypingState] = useState(() =>
    reducedMotion
      ? {
          visibleLines: CODE_LINES.map((l) => l.text),
          activeLine: CODE_LINES.length - 1,
          caretBlinkOn: true,
          showCaret: true,
        }
      : EMPTY_TYPING
  );

  const schedule = useMemo(() => buildTypingSchedule(), []);
  const typingFinishTime = schedule[schedule.length - 1].end;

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

  // Single requestAnimationFrame loop per visit; resets when section completely leaves
  useEffect(() => {
    const resetDom = () => {
      [labelRef, headingRef, introRef, editorRef].forEach((ref) => {
        if (!ref.current) return;
        ref.current.style.opacity = '0';
        ref.current.style.transform = 'translate3d(0, 0, 0)';
      });
      setOverlayState(null);
      setTypingState(EMPTY_TYPING);
    };

    if (reducedMotion) {
      [labelRef, headingRef, introRef, editorRef].forEach((ref) => {
        if (!ref.current) return;
        ref.current.style.opacity = '1';
        ref.current.style.transform = 'translate3d(0, 0, 0)';
      });
      setOverlayState(null);
      setTypingState({
        visibleLines: CODE_LINES.map((l) => l.text),
        activeLine: CODE_LINES.length - 1,
        caretBlinkOn: true,
        showCaret: true,
      });
      return;
    }

    if (!isActive || visitCount === 0) {
      resetDom();
      return;
    }

    // Start fresh for this visit
    resetDom();

    let rafId = 0;
    let startTimestamp = null;
    let isDocVisible = !document.hidden;
    let pausedAt = null;
    let accumulatedPause = 0;
    let buildInsCleared = false;

    const applyTransform = (ref, s) => {
      if (!ref.current) return;
      ref.current.style.opacity = String(s.opacity);
      ref.current.style.transform = `translate3d(${s.dx * scale}px, ${s.dy * scale}px, 0)`;
    };

    const renderFrame = (now) => {
      if (!isDocVisible) {
        rafId = 0;
        return;
      }

      if (startTimestamp === null) startTimestamp = now;
      const t = (now - startTimestamp - accumulatedPause) / 1000;

      // Build-ins (0.3s to 2.8s)
      const lState = getBuildInState(t, ABOUT_BUILD_INS.label, false);
      const hState = getBuildInState(t, ABOUT_BUILD_INS.heading, false);
      const iState = getBuildInState(t, ABOUT_BUILD_INS.intro, false);
      const eState = getBuildInState(t, ABOUT_BUILD_INS.editor, false);

      applyTransform(labelRef, lState);
      applyTransform(headingRef, hState);
      applyTransform(introRef, iState);
      applyTransform(editorRef, eState);

      if (t <= 2.95) {
        setOverlayState({
          label: lState,
          heading: hState,
          intro: iState,
          editor: eState,
        });
      } else if (!buildInsCleared) {
        buildInsCleared = true;
        setOverlayState(null);
      }

      // Typing (starts at 2.9s)
      if (t >= TYPING_START) {
        const visibleLines = [];
        let activeLine = -1;

        for (let i = 0; i < schedule.length; i++) {
          const item = schedule[i];
          if (t < item.start) break;

          activeLine = i;
          if (t >= item.end) {
            visibleLines.push(item.text);
          } else {
            const elapsed = t - item.start;
            const chars = Math.floor(elapsed * CHARS_PER_SEC);
            const count = Math.min(
              item.text.length,
              item.leadingSpaces + chars
            );
            visibleLines.push(item.text.slice(0, count));
            break;
          }
        }

        const isDone = t >= typingFinishTime;
        const caretBlinkOn = isDone
          ? Math.floor((t - typingFinishTime) * 2) % 2 === 0
          : true;

        setTypingState({
          visibleLines,
          activeLine,
          caretBlinkOn,
          showCaret: true,
        });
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
  }, [isActive, visitCount, reducedMotion, scale, schedule, typingFinishTime]);

  return (
    <section
      ref={sectionRef}
      id="about"
      className={`about ${isMobile ? 'about--mobile' : 'about--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-y': `${stageY}px`,
        '--stage-w': `${stageW}px`,
        '--stage-h': `${stageH}px`,
      }}
    >
      <div className="about-stage">
        {/* Red line (64..108, y=59) + ABOUT ME (128, 50) */}
        <div ref={labelRef} className="about-label-row">
          <span className="about-label-line" aria-hidden="true" />
          <span className="about-label-text">ABOUT ME</span>
          <SelectionOverlay state={overlayState?.label} />
        </div>

        {/* WHO AM I? (64, 120) */}
        <div ref={headingRef} className="about-heading-wrap">
          <h2 className="about-heading">WHO AM I?</h2>
          <SelectionOverlay state={overlayState?.heading} />
        </div>

        {/* Intro block (x 64..480, y 232..622, one build-in element) */}
        <div ref={introRef} className="about-intro-block">
          {/* 1. Bold paragraph at 86, 234 with 4px red bar at x=64 */}
          <div className="about-lead-wrap">
            <span className="about-lead-bar" aria-hidden="true" />
            <p className="about-lead">
              I&rsquo;m Sai Karthik &mdash; a student, developer, and problem
              solver who loves building real-world technology solutions.
            </p>
          </div>

          {/* 2. Normal paragraph at 64, 356 */}
          <p className="about-body">
            I enjoy turning ideas into practical applications, from IoT and AI
            models to full-stack web and mobile apps. I&rsquo;m constantly
            learning, exploring new technologies, and working on projects that
            solve meaningful problems.
          </p>

          {/* 3. Three columns from y=512, centred at x=130, 278, 426, with thin dividers */}
          <div className="about-pillars">
            {PILLARS.map(({ Icon, title, subtitle }, idx) => (
              <div key={title} className="about-pillar-item">
                {idx > 0 && <span className="pillar-divider" aria-hidden="true" />}
                <div className="pillar-col">
                  <div className="pillar-icon-box" aria-hidden="true">
                    <Icon className="pillar-icon" />
                  </div>
                  <div className="pillar-title">{title}</div>
                  <div className="pillar-subtitle">{subtitle}</div>
                </div>
              </div>
            ))}
          </div>

          <SelectionOverlay state={overlayState?.intro} />
        </div>

        {/* Code editor (x 510..1216, y 90..650) */}
        <div ref={editorRef} className="about-editor-wrap">
          <div className="about-editor">
            <div className="editor-titlebar">
              <div className="editor-dots" aria-hidden="true">
                <span className="editor-dot dot-1" />
                <span className="editor-dot dot-2" />
                <span className="editor-dot dot-3" />
              </div>
              <span className="editor-filename">about_me.py</span>
            </div>

            <div className="editor-divider" aria-hidden="true" />

            {/* Full code for screen readers */}
            <pre className="sr-only">{FULL_CODE_TEXT}</pre>

            {/* Animated typing layer */}
            <div className="editor-code" aria-hidden="true">
              {CODE_LINES.map((line, i) => {
                const typed = typingState.visibleLines[i];
                const isActiveLine = i === typingState.activeLine;
                const showBlockCaret =
                  typingState.showCaret &&
                  isActiveLine &&
                  typingState.caretBlinkOn;

                return (
                  <div
                    key={i}
                    className={`code-line code-line--${line.tone}`}
                  >
                    <span>{typed ?? ''}</span>
                    {showBlockCaret && <span className="code-caret" />}
                  </div>
                );
              })}
            </div>
          </div>
          <SelectionOverlay state={overlayState?.editor} />
        </div>
      </div>
    </section>
  );
}
