import { useEffect, useRef, useState } from 'react';

/**
 * Reusable hook that triggers section animations at 40% visibility
 * and resets only after the section has completely left the viewport.
 */
export function useSectionReplay(sectionRef, { reducedMotion = false } = {}) {
  const activeRef = useRef(false);
  const [state, setState] = useState(() => ({
    isActive: reducedMotion,
    visitCount: reducedMotion ? 1 : 0,
  }));

  useEffect(() => {
    if (reducedMotion) {
      activeRef.current = true;
      setState({ isActive: true, visitCount: 1 });
      return;
    }

    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.4) {
          if (!activeRef.current) {
            activeRef.current = true;
            setState((prev) => ({
              isActive: true,
              visitCount: prev.visitCount + 1,
            }));
          }
        } else if (!entry.isIntersecting) {
          if (activeRef.current) {
            activeRef.current = false;
            setState((prev) => ({
              isActive: false,
              visitCount: prev.visitCount,
            }));
          }
        }
      },
      { threshold: [0, 0.4] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionRef, reducedMotion]);

  return state;
}
