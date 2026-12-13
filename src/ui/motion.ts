import { useEffect, useRef, useState } from 'react';

export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Counts a number up (or down) to its target, after an optional delay. */
export function useCountUp(target: number, delay = 0, duration = 380): number {
  const [v, setV] = useState(reducedMotion() ? target : 0);
  const from = useRef(reducedMotion() ? target : 0);
  const first = useRef(true);
  useEffect(() => {
    if (reducedMotion()) {
      setV(target);
      return;
    }
    let raf = 0;
    const start0 = from.current;
    const wait = first.current ? delay : 0;
    const t0 = performance.now() + wait;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / duration));
      const e = 1 - Math.pow(1 - p, 3);
      const val = Math.round(start0 + (target - start0) * e);
      setV(val);
      from.current = val;
      if (p > 0) first.current = false;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, delay, duration]);
  return v;
}
