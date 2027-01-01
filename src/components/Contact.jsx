import { useEffect, useRef, useState } from 'react';
import { FaGithub, FaLinkedinIn } from 'react-icons/fa';
import {
  ChevronRight,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { useReplayOnView } from '../hooks/useReplayOnView.js';
import {
  DESIGN_H,
  DESIGN_W,
  easeOutCubic,
  progressBetween,
} from '../utils/timeline.js';
import DrawIn from './DrawIn.jsx';
import './Contact.css';

const CONTACT_EMAIL = 'sai0907karthik@gmail.com';
const CONTACT_PHONE_DISPLAY = '+91 85209 60804';
const CONTACT_PHONE_HREF = 'tel:+918520960804';
const CONTACT_LINKEDIN = 'https://www.linkedin.com/in/karthik6106';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PLANE_PALETTE = [
  { r: 255, g: 46, b: 62 },
  { r: 255, g: 46, b: 62 },
  { r: 196, g: 22, b: 42 },
  { r: 255, g: 170, b: 160 },
  { r: 250, g: 244, b: 238 },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates particle pairs morphing from the form box into a paper plane.
 */
function buildPlaneMorphDots(width, height) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d', { willReadFrequently: true });

  // Draw paper plane centered in the canvas
  const cx = width / 2;
  const cy = height / 2;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;

  // Classic paper plane pointing top-right
  ctx.beginPath();
  ctx.moveTo(cx + 130, cy - 95); // nose
  ctx.lineTo(cx - 135, cy - 10); // left wing tip
  ctx.lineTo(cx - 35, cy + 32);  // inner left fold
  ctx.lineTo(cx + 130, cy - 95);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 130, cy - 95);
  ctx.lineTo(cx - 15, cy + 44);  // inner right fold
  ctx.lineTo(cx + 48, cy + 115); // right wing tip
  ctx.lineTo(cx + 130, cy - 95);
  ctx.closePath();
  ctx.fill();

  // Tail keel
  ctx.beginPath();
  ctx.moveTo(cx - 35, cy + 32);
  ctx.lineTo(cx - 28, cy + 98);
  ctx.lineTo(cx + 8, cy + 56);
  ctx.closePath();
  ctx.fill();

  const data = ctx.getImageData(0, 0, width, height).data;
  const rand = mulberry32(2026);
  const dots = [];
  const step = 4;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const a = data[(y * width + x) * 4 + 3];
      if (a < 128) continue;

      const color = PLANE_PALETTE[Math.floor(rand() * PLANE_PALETTE.length)];
      // Start scattered across the form window rectangle
      const sx = 24 + rand() * (width - 48);
      const sy = 24 + rand() * (height - 48);
      const burstX = sx + (rand() - 0.5) * 140;
      const burstY = sy + (rand() - 0.5) * 140;

      dots.push({
        sx,
        sy,
        bx: burstX,
        by: burstY,
        tx: x,
        ty: y,
        r: color.r,
        g: color.g,
        b: color.b,
      });
    }
  }
  return dots;
}

function PaperPlaneCanvas({ width, height, onComplete }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = Math.max(280, Math.round(width));
    const h = Math.max(320, Math.round(height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const dots = buildPlaneMorphDots(w, h);
    let rafId = 0;
    let start = null;
    let doneCalled = false;

    // 0..0.45s break into scattered dots -> 0.45..1.35s form paper plane -> 1.35..2.15s fly top-right
    const render = (now) => {
      if (start === null) start = now;
      const t = (now - start) / 1000;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const breakP = easeOutCubic(progressBetween(t, 0, 0.45));
      const formP = easeOutCubic(progressBetween(t, 0.45, 1.35));
      const flyP = easeOutCubic(progressBetween(t, 1.35, 2.15));

      const flyDx = flyP * (w * 0.85);
      const flyDy = -flyP * (h * 0.85);
      const alpha = t < 1.35 ? 1 : Math.max(0, 1 - flyP * 1.15);

      ctx.globalAlpha = alpha;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let x, y;
        if (t < 0.45) {
          x = d.sx + (d.bx - d.sx) * breakP;
          y = d.sy + (d.by - d.sy) * breakP;
        } else {
          x = d.bx + (d.tx - d.bx) * formP + flyDx;
          y = d.by + (d.ty - d.by) * formP + flyDy;
        }
        ctx.fillStyle = `rgb(${d.r}, ${d.g}, ${d.b})`;
        ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
      }
      ctx.globalAlpha = 1;

      if (t >= 2.2) {
        if (!doneCalled) {
          doneCalled = true;
          onComplete();
        }
        return;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [width, height, onComplete]);

  return <canvas ref={canvasRef} className="contact-plane-canvas" aria-hidden="true" />;
}

function ContactContent({
  active,
  runId,
  reducedMotion,
  formState,
  setFormState,
  submitPhase,
  setSubmitPhase,
  errorMsg,
  setErrorMsg,
  fieldErrors,
  setFieldErrors,
  handleSubmit,
  handleResetSuccess,
  copied,
  handleCopyEmail,
}) {
  const windowRef = useRef(null);
  const winRect = windowRef.current?.getBoundingClientRect();

  return (
    <div className="contact-stage">
      {/* Left Column */}
      <div className="contact-left">
        <DrawIn
          className="contact-header"
          delay={0.3}
          active={active}
          runId={runId}
          reducedMotion={reducedMotion}
        >
          <div className="contact-label-row">
            <span className="contact-label-line" aria-hidden="true" />
            <span className="contact-label-text">CONTACT</span>
          </div>
          <h2 className="contact-heading">
            <span className="contact-heading-white">LET&rsquo;S BUILD</span>
            <br />
            <span className="contact-heading-red">SOMETHING.</span>
          </h2>
          <div className="contact-status">
            <span className="contact-green-dot" aria-hidden="true" />
            <span>Open to internships, freelance work and collaborations</span>
          </div>
        </DrawIn>

        {/* Three rows with thin dividers */}
        <div className="contact-rows">
          <DrawIn
            className="contact-row-wrap"
            delay={0.7}
            active={active}
            runId={runId}
            reducedMotion={reducedMotion}
          >
            <div className="contact-row">
              <div className="contact-row-info">
                <span className="contact-row-label">EMAIL</span>
                <span className="contact-row-val">{CONTACT_EMAIL}</span>
              </div>
              <button
                type="button"
                className="contact-row-btn"
                onClick={handleCopyEmail}
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </DrawIn>

          <DrawIn
            className="contact-row-wrap"
            delay={0.9}
            active={active}
            runId={runId}
            reducedMotion={reducedMotion}
          >
            <div className="contact-row">
              <div className="contact-row-info">
                <span className="contact-row-label">PHONE</span>
                <span className="contact-row-val">{CONTACT_PHONE_DISPLAY}</span>
              </div>
              <a href={CONTACT_PHONE_HREF} className="contact-row-btn">
                Call
              </a>
            </div>
          </DrawIn>

          <DrawIn
            className="contact-row-wrap"
            delay={1.1}
            active={active}
            runId={runId}
            reducedMotion={reducedMotion}
          >
            <div className="contact-row">
              <div className="contact-row-info">
                <span className="contact-row-label">LINKEDIN</span>
                <span className="contact-row-val">linkedin.com/in/karthik6106</span>
              </div>
              <a
                href={CONTACT_LINKEDIN}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-row-btn"
              >
                Open
              </a>
            </div>
          </DrawIn>
        </div>
      </div>

      {/* Right Column: new_message window */}
      <DrawIn
        className="contact-window-wrap"
        delay={1.3}
        active={active}
        runId={runId}
        reducedMotion={reducedMotion || submitPhase !== 'idle'}
      >
        <div ref={windowRef}>
        {submitPhase === 'flying' ? (
          <div className="contact-plane-wrap">
            <PaperPlaneCanvas
              width={winRect?.width || 560}
              height={winRect?.height || 520}
              onComplete={() => setSubmitPhase('sent')}
            />
          </div>
        ) : submitPhase === 'sent' ? (
          <div className="contact-window contact-window--sent" aria-live="polite">
            <div className="contact-titlebar">
              <div className="contact-dots" aria-hidden="true">
                <span className="contact-dot dot-1" />
                <span className="contact-dot dot-2" />
                <span className="contact-dot dot-3" />
              </div>
              <span className="contact-filename">new_message</span>
            </div>
            <div className="contact-divider" aria-hidden="true" />

            <div className="contact-sent-body">
              <span className="contact-sent-tick" aria-hidden="true">
                ✓
              </span>
              <h3 className="contact-sent-title">Message sent!</h3>
              <p className="contact-sent-sub">
                Thanks for reaching out. I&rsquo;ll get back to you soon.
              </p>
              <button
                type="button"
                className="contact-send-btn"
                onClick={handleResetSuccess}
              >
                Send another
              </button>
            </div>
          </div>
        ) : (
          <div className="contact-window">
            <div className="contact-titlebar">
              <div className="contact-dots" aria-hidden="true">
                <span className="contact-dot dot-1" />
                <span className="contact-dot dot-2" />
                <span className="contact-dot dot-3" />
              </div>
              <span className="contact-filename">new_message</span>
            </div>
            <div className="contact-divider" aria-hidden="true" />

            <form
              className="contact-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="contact-to">To: Sai Karthik</div>

              {/* Honeypot field for Web3Forms */}
              <input
                type="checkbox"
                name="botcheck"
                checked={formState.botcheck}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, botcheck: e.target.checked }))
                }
                tabIndex={-1}
                autoComplete="off"
                className="contact-botcheck"
                aria-hidden="true"
              />

              <div className="contact-field">
                <label htmlFor="contact-name" className="contact-field-label">
                  Your name <span className="req">*</span>
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => {
                    setFormState((s) => ({ ...s, name: e.target.value }));
                    setFieldErrors((f) => ({ ...f, name: '' }));
                    setErrorMsg('');
                  }}
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={`contact-input ${fieldErrors.name ? 'contact-input--err' : ''}`}
                  placeholder="Chloe frey"
                />
                {fieldErrors.name && (
                  <span className="contact-field-err" role="alert">
                    {fieldErrors.name}
                  </span>
                )}
              </div>

              <div className="contact-field">
                <label htmlFor="contact-email" className="contact-field-label">
                  Email address <span className="req">*</span>
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  value={formState.email}
                  onChange={(e) => {
                    setFormState((s) => ({ ...s, email: e.target.value }));
                    setFieldErrors((f) => ({ ...f, email: '' }));
                    setErrorMsg('');
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={`contact-input ${fieldErrors.email ? 'contact-input--err' : ''}`}
                  placeholder="ex: youremail@example.com"
                />
                {fieldErrors.email && (
                  <span className="contact-field-err" role="alert">
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <div className="contact-field">
                <label htmlFor="contact-phone" className="contact-field-label">
                  Mobile number (optional)
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  value={formState.phone}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, phone: e.target.value }))
                  }
                  className="contact-input"
                  placeholder="+91 XXXXX XXXXX"
                />
              </div>

              <div className="contact-field">
                <label htmlFor="contact-message" className="contact-field-label">
                  Message <span className="req">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={4}
                  value={formState.message}
                  onChange={(e) => {
                    setFormState((s) => ({ ...s, message: e.target.value }));
                    setFieldErrors((f) => ({ ...f, message: '' }));
                    setErrorMsg('');
                  }}
                  aria-invalid={Boolean(fieldErrors.message)}
                  className={`contact-input contact-textarea ${fieldErrors.message ? 'contact-input--err' : ''
                    }`}
                  placeholder="Tell me about your project or opportunity..."
                />
                {fieldErrors.message && (
                  <span className="contact-field-err" role="alert">
                    {fieldErrors.message}
                  </span>
                )}
              </div>

              {errorMsg && (
                <div className="contact-error-banner" role="alert">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className="contact-send-btn"
                disabled={submitPhase === 'sending'}
              >
                {submitPhase === 'sending' ? 'Sending...' : 'Send message'}
              </button>
            </form>
          </div>
        )}
        </div>
      </DrawIn>
    </div>
  );
}

export default function Contact() {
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

  // Form state lifted above key={runId} so replaying entrance never clears typed text
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
    botcheck: false,
  });
  const [submitPhase, setSubmitPhase] = useState('idle'); // 'idle' | 'sending' | 'flying' | 'sent'
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [copied, setCopied] = useState(false);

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

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const errs = {};
    const nameTrim = formState.name.trim();
    const emailTrim = formState.email.trim();
    const msgTrim = formState.message.trim();

    if (!nameTrim) errs.name = 'Please enter your name.';
    if (!emailTrim) errs.email = 'Please enter your email address.';
    else if (!EMAIL_RE.test(emailTrim)) errs.email = 'Please enter a valid email address.';

    if (!msgTrim) errs.message = 'Please enter a message.';
    else if (msgTrim.length < 10) errs.message = 'Message must be at least 10 characters.';
    else if (msgTrim.length > 2000) errs.message = 'Message must be under 2000 characters.';

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const accessKey = import.meta.env.VITE_WEB3FORMS_KEY;
    if (!accessKey) {
      console.error('Missing VITE_WEB3FORMS_KEY in environment.');
      setErrorMsg(
        `Message service is not configured. Please email me directly at ${CONTACT_EMAIL}.`
      );
      return;
    }

    setSubmitPhase('sending');

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: accessKey,
          name: nameTrim,
          email: emailTrim,
          phone: formState.phone.trim(),
          message: msgTrim,
          subject: `Portfolio message from ${nameTrim}`,
          replyto: emailTrim,
          botcheck: formState.botcheck ? 'true' : '',
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        setSubmitPhase(reducedMotion ? 'sent' : 'flying');
      } else {
        setSubmitPhase('idle');
        setErrorMsg(
          `${data?.message || 'Could not send message.'} You can also email me directly at ${CONTACT_EMAIL}.`
        );
      }
    } catch {
      setSubmitPhase('idle');
      setErrorMsg(
        `Network error — check your connection or email me directly at ${CONTACT_EMAIL}.`
      );
    }
  };

  const handleResetSuccess = () => {
    setFormState({
      name: '',
      email: '',
      phone: '',
      message: '',
      botcheck: false,
    });
    setFieldErrors({});
    setErrorMsg('');
    setSubmitPhase('idle');
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      className={`contact ${isMobile ? 'contact--mobile' : 'contact--desktop'}`}
      style={{
        '--scale': scale,
        '--stage-x': `${stageX}px`,
        '--stage-w': `${stageW}px`,
      }}
    >
      <ContactContent
        key={runId}
        active={active}
        runId={runId}
        reducedMotion={reducedMotion}
        formState={formState}
        setFormState={setFormState}
        submitPhase={submitPhase}
        setSubmitPhase={setSubmitPhase}
        errorMsg={errorMsg}
        setErrorMsg={setErrorMsg}
        fieldErrors={fieldErrors}
        setFieldErrors={setFieldErrors}
        handleSubmit={handleSubmit}
        handleResetSuccess={handleResetSuccess}
        copied={copied}
        handleCopyEmail={handleCopyEmail}
      />

      {/* Footer Bar */}
      <footer className="contact-footer">
        <div className="footer-top-notch" aria-hidden="true">
          <svg
            viewBox="0 0 1200 18"
            preserveAspectRatio="none"
            className="footer-notch-svg"
          >
            <defs>
              <linearGradient id="footerRedLine" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(255,46,62,0)" />
                <stop offset="25%" stopColor="rgba(255,46,62,0.75)" />
                <stop offset="50%" stopColor="#FF2E3E" />
                <stop offset="75%" stopColor="rgba(255,46,62,0.75)" />
                <stop offset="100%" stopColor="rgba(255,46,62,0)" />
              </linearGradient>
            </defs>
            <path
              d="M0 3 L576 3 C586 3 592 15 600 15 C608 15 614 3 624 3 L1200 3"
              fill="none"
              stroke="url(#footerRedLine)"
              strokeWidth="2"
            />
          </svg>
        </div>

        <div className="footer-inner">
          <div className="footer-grid">
            {/* Column 1: Brand */}
            <div className="footer-brand">
              <div className="footer-brand-head">
                <span className="footer-sk-badge">SK</span>
                <div>
                  <div className="footer-brand-name">Sai Karthik</div>
                  <div className="footer-brand-role">
                    Student Developer &bull; AI/ML &bull; Full-Stack
                  </div>
                </div>
              </div>
              <p className="footer-brand-desc">
                Building practical, impactful solutions with technology.
              </p>
              <div className="footer-socials">
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="footer-social-btn"
                >
                  <FaGithub />
                </a>
                <a
                  href={CONTACT_LINKEDIN}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="footer-social-btn"
                >
                  <FaLinkedinIn />
                </a>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  aria-label="Email"
                  className="footer-social-btn"
                >
                  <Mail size={15} />
                </a>
                <a
                  href={CONTACT_PHONE_HREF}
                  aria-label="Phone"
                  className="footer-social-btn"
                >
                  <Phone size={15} />
                </a>
              </div>
            </div>

            {/* Column 2: Quick Links */}
            <div className="footer-col">
              <h3 className="footer-col-title">Quick Links</h3>
              <span className="footer-col-bar" aria-hidden="true" />
              <ul className="footer-link-list">
                {[
                  { label: 'Home', href: '#home' },
                  { label: 'About', href: '#about' },
                  { label: 'Education', href: '#education' },
                  { label: 'Skills', href: '#skills' },
                  { label: 'Projects', href: '#projects' },
                  { label: 'Services', href: '#services' },
                  { label: 'A&C', href: '#achievements' },
                  { label: 'Contact', href: '#contact' },
                ].map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="footer-link">
                      <ChevronRight size={13} className="footer-chevron" aria-hidden="true" />
                      <span>{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Projects */}
            <div className="footer-col">
              <h3 className="footer-col-title">Projects</h3>
              <span className="footer-col-bar" aria-hidden="true" />
              <ul className="footer-link-list">
                {[
                  { label: 'CourseWhiz', href: '#projects/web' },
                  { label: 'FinTech', href: '#projects/ai' },
                  { label: 'Plankton Detection', href: '#projects/python' },
                  { label: 'Tailoring Shop App', href: '#projects/apps' },
                ].map((proj) => (
                  <li key={proj.label}>
                    <a href={proj.href} className="footer-link footer-link--between">
                      <span className="footer-link-left">
                        <ChevronRight size={13} className="footer-chevron" aria-hidden="true" />
                        <span>{proj.label}</span>
                      </span>
                      <ExternalLink size={12} className="footer-ext" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Get in Touch */}
            <div className="footer-col">
              <h3 className="footer-col-title">Get in Touch</h3>
              <span className="footer-col-bar" aria-hidden="true" />
              <ul className="footer-touch-list">
                <li>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="footer-touch-item">
                    <Mail size={15} className="footer-touch-icon" aria-hidden="true" />
                    <span>{CONTACT_EMAIL}</span>
                  </a>
                </li>
                <li>
                  <a href={CONTACT_PHONE_HREF} className="footer-touch-item">
                    <Phone size={15} className="footer-touch-icon" aria-hidden="true" />
                    <span>{CONTACT_PHONE_DISPLAY}</span>
                  </a>
                </li>
                <li className="footer-touch-item">
                  <MapPin size={15} className="footer-touch-icon" aria-hidden="true" />
                  <span>India</span>
                </li>
              </ul>

              <button
                type="button"
                className="footer-connect-btn"
                onClick={() => {
                  const input = document.getElementById('contact-name');
                  if (input) {
                    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setTimeout(() => input.focus({ preventScroll: true }), 350);
                  }
                }}
              >
                <Send size={14} className="footer-send-icon" aria-hidden="true" />
                <span>Let&rsquo;s Connect &rarr;</span>
              </button>
            </div>
          </div>

          <div className="footer-bottom">
            <span>&copy; 2025 Sai Karthik. All rights reserved.</span>
            <span>
              Built with <span className="footer-heart" aria-label="love">&hearts;</span> using React.
            </span>
          </div>
        </div>
      </footer>
    </section>
  );
}
