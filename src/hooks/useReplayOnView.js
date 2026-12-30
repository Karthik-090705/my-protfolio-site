import { useEffect, useRef, useState } from 'react';

/**
 * Observes a section continuously with thresholds [0, 0.4].
 * Increments runId and sets active=true when >= 40% visible;
 * sets active=false when completely off-screen.
 */
export function useReplayOnView(ref, { reducedMotion = false } = {}) {
  const activeRef = useRef(false);
  const [state, setState] = useState(() => ({
    active: reducedMotion,
    runId: reducedMotion ? 1 : 0,
  }));

  useEffect(() => {
    if (reducedMotion) {
      activeRef.current = true;
      setState({ active: true, runId: 1 });
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.4) {
          if (!activeRef.current) {
            activeRef.current = true;
            setState((prev) => ({
              active: true,
              runId: prev.runId + 1,
            }));
          }
        } else if (!entry.isIntersecting) {
          if (activeRef.current) {
            activeRef.current = false;
            setState((prev) => ({
              active: false,
              runId: prev.runId,
            }));
          }
        }
      },
      { threshold: [0, 0.4] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, reducedMotion]);

  return state;
}
