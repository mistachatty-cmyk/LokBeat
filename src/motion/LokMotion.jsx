/**
 * LokMotion — the one motion system for the whole app.
 *
 * Two engines, deliberately split by job:
 *   - Framer Motion for anything that mounts, unmounts, reorders, or drags.
 *     It owns React's lifecycle; fighting it with GSAP causes double-animation.
 *   - GSAP for continuous numeric tweens that must not re-render React 60x a
 *     second — SVG arc paths, counting money, waveform sweeps. These write
 *     straight to the DOM/attribute and never touch state.
 *
 * Everything here honors prefers-reduced-motion. A split negotiation is a
 * financial conversation; nobody should get motion sickness during one.
 */

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';

export { motion, AnimatePresence };

/* ── Timing scale ──────────────────────────────────────────────────────────
 * One vocabulary of durations and easings so a button, a slice, and a page
 * transition all feel like the same hand made them.
 */
export const DUR = { instant: 0.09, quick: 0.16, base: 0.26, slow: 0.42, tell: 0.7 };

export const EASE = {
  out: [0.22, 1, 0.36, 1],       // default — decisive arrival
  inOut: [0.65, 0, 0.35, 1],
  snap: [0.34, 1.56, 0.64, 1],   // slight overshoot, for confirmations
  gsapOut: 'power3.out',
  gsapSnap: 'back.out(1.6)',
};

export const SPRING = {
  soft: { type: 'spring', stiffness: 220, damping: 26, mass: 0.7 },
  firm: { type: 'spring', stiffness: 420, damping: 32, mass: 0.6 },
  slice: { type: 'spring', stiffness: 300, damping: 30, mass: 0.5 },
};

/* ── Reusable variants ─────────────────────────────────────────────────── */

export const V = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: DUR.base, ease: EASE.out },
  },
  rise: {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 },
    transition: { duration: DUR.base, ease: EASE.out },
  },
  pop: {
    initial: { opacity: 0, scale: 0.94 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.97 },
    transition: SPRING.firm,
  },
  /** Rows in a list: staggered by index via `custom`. */
  row: {
    initial: { opacity: 0, x: -12 },
    animate: (i = 0) => ({
      opacity: 1,
      x: 0,
      transition: { delay: Math.min(i, 8) * 0.035, ...SPRING.soft },
    }),
    exit: { opacity: 0, x: 12, transition: { duration: DUR.quick } },
  },
  /** Sheet / drawer, bottom-anchored for thumb reach. */
  sheet: {
    initial: { y: '100%' },
    animate: { y: 0, transition: SPRING.soft },
    exit: { y: '100%', transition: { duration: DUR.base, ease: EASE.inOut } },
  },
};

const MotionCtx = createContext({ reduced: false });
export const useLokMotion = () => useContext(MotionCtx);

/**
 * Wrap the app once. Gives every descendant the shared transition defaults and
 * the reduced-motion answer, so no component has to ask twice.
 */
export function LokMotionProvider({ children }) {
  const reduced = useReducedMotion();

  useEffect(() => {
    gsap.defaults({ ease: EASE.gsapOut, duration: reduced ? 0 : DUR.base });
    gsap.ticker.lagSmoothing(500, 33);
  }, [reduced]);

  const value = useMemo(() => ({ reduced }), [reduced]);

  return (
    <MotionCtx.Provider value={value}>
      <MotionConfig reducedMotion="user" transition={{ duration: DUR.base, ease: EASE.out }}>
        {children}
      </MotionConfig>
    </MotionCtx.Provider>
  );
}

/* ── GSAP hooks ────────────────────────────────────────────────────────── */

/**
 * Scoped GSAP context. Everything created inside is reverted on unmount, which
 * is the part people forget and then wonder why tweens leak between routes.
 */
export function useGsap(setup, deps = []) {
  const scope = useRef(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => setup(scope.current), scope);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return scope;
}

/**
 * Tween a number and hand back formatted text — without re-rendering React.
 *
 * Used for the money figures next to each slice. Dragging a pie slice changes
 * five dollar amounts at once; doing that through setState would re-render the
 * whole table on every pointermove.
 */
export function useCountUp(value, { format = (n) => String(Math.round(n)), duration } = {}) {
  const ref = useRef(null);
  const current = useRef(value);
  const { reduced } = useLokMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = { n: current.current };

    if (reduced) {
      current.current = value;
      node.textContent = format(value);
      return;
    }

    const tween = gsap.to(from, {
      n: value,
      duration: duration ?? DUR.slow,
      ease: EASE.gsapOut,
      onUpdate: () => {
        current.current = from.n;
        node.textContent = format(from.n);
      },
      onComplete: () => {
        current.current = value;
        node.textContent = format(value);
      },
    });
    return () => tween.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced]);

  return ref;
}

/** Fires a short attention pulse on a node. For "this row just changed". */
export function usePulse() {
  const ref = useRef(null);
  return [
    ref,
    (color = 'rgb(var(--lb-accent))') => {
      if (!ref.current) return;
      gsap.fromTo(
        ref.current,
        { boxShadow: `0 0 0 0 ${color}` },
        { boxShadow: `0 0 0 6px transparent`, duration: DUR.tell, ease: 'power2.out', clearProps: 'boxShadow' },
      );
    },
  ];
}

/**
 * Tiny haptic-ish tick. Used when a dragged slice crosses a whole percent, so
 * the drag has detents you can feel rather than a continuous smear.
 */
export function useTick() {
  const last = useRef(null);
  return (key) => {
    if (last.current === key) return false;
    last.current = key;
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(4);
    return true;
  };
}

/** Media-query-free mount flag, for entrance animations that shouldn't replay. */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
