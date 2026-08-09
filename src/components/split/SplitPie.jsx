/**
 * SplitPie — the split, as a graph, in front of everybody.
 *
 * This is the feature. You put the pot on the table ("there's $100"), every
 * collaborator's name is attached to a wedge, and you drag the boundaries until
 * the deal looks right — with the dollar figure under each name updating live
 * as you drag. Nobody has to trust a spreadsheet somebody else is holding.
 *
 * Interaction model: you drag the *boundary between two neighbors*, not a slice
 * itself. Dragging a boundary moves value from one person to the person next to
 * them, which means the table is mathematically incapable of leaving 100% —
 * there is no invalid state to recover from, so there's no error to show. A
 * locked holder's boundaries are inert.
 *
 * Rendering: React owns structure, GSAP owns the arcs. Arc `d` strings are
 * written straight to the DOM on each frame; re-rendering React 60x per drag
 * for eight <path> elements would be wasteful and would fight the tween.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';

import { cn } from '@/lib/utils';
import { formatMoney, formatBp, allocate } from '@/lib/money';
import { sliceColor, clamp } from '@/lib/splits';
import { DUR, EASE, useLokMotion, useTick, motion, AnimatePresence } from '@/motion/LokMotion';

const TAU = Math.PI * 2;

/* ── Geometry ──────────────────────────────────────────────────────────── */

/** Basis points -> radians, starting at 12 o'clock and running clockwise. */
const bpToRad = (bp) => (bp / 10000) * TAU - Math.PI / 2;

const polar = (cx, cy, r, rad) => [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];

/** A donut segment. Handles the full-circle case, which arcs alone can't draw. */
function arcPath(cx, cy, rOuter, rInner, startBp, endBp) {
  const spanBp = endBp - startBp;
  if (spanBp <= 0) return '';

  if (spanBp >= 9999.5) {
    // A single holder at 100%: two half-arcs, because an SVG arc whose start
    // and end points coincide renders as nothing at all.
    return [
      `M ${cx} ${cy - rOuter}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${cx} ${cy + rOuter}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${cx} ${cy - rOuter}`,
      `M ${cx} ${cy - rInner}`,
      `A ${rInner} ${rInner} 0 1 0 ${cx} ${cy + rInner}`,
      `A ${rInner} ${rInner} 0 1 0 ${cx} ${cy - rInner}`,
      'Z',
    ].join(' ');
  }

  const a0 = bpToRad(startBp);
  const a1 = bpToRad(endBp);
  const large = spanBp > 5000 ? 1 : 0;
  const [ox0, oy0] = polar(cx, cy, rOuter, a0);
  const [ox1, oy1] = polar(cx, cy, rOuter, a1);
  const [ix1, iy1] = polar(cx, cy, rInner, a1);
  const [ix0, iy0] = polar(cx, cy, rInner, a0);

  return [
    `M ${ox0} ${oy0}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${ox1} ${oy1}`,
    `L ${ix1} ${iy1}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${ix0} ${iy0}`,
    'Z',
  ].join(' ');
}

/** Pointer position -> basis points around the ring. */
function pointToBp(clientX, clientY, rect) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let rad = Math.atan2(clientY - cy, clientX - cx) + Math.PI / 2;
  if (rad < 0) rad += TAU;
  return (rad / TAU) * 10000;
}

/* ── Component ─────────────────────────────────────────────────────────── */

export function SplitPie({
  holders,
  potCents = 0,
  onBoundaryMove,        // (index, deltaBp) — deltaBp > 0 grows slice `index`
  onSelect,
  selectedId = null,
  size = 320,
  readOnly = false,
  className,
}) {
  const { reduced } = useLokMotion();
  const svgRef = useRef(null);
  const pathRefs = useRef([]);
  const labelRefs = useRef([]);
  const shownRef = useRef(holders.map((h) => h.shareBp));
  const [drag, setDrag] = useState(null); // { index, startBp, fromStart }
  const [hoverId, setHoverId] = useState(null);
  const tick = useTick();

  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.44;
  const rInner = size * 0.27;
  const rLabel = size * 0.545;
  const PAD = size * 0.3;

  /** Repaint arcs and label positions from `shownRef` — no React involved. */
  const paint = useCallback(() => {
    const shown = shownRef.current;
    let cursor = 0;
    for (let i = 0; i < shown.length; i++) {
      const start = cursor;
      const end = cursor + shown[i];
      cursor = end;

      const path = pathRefs.current[i];
      if (path) {
        // A 24bp gap between wedges reads as a drawn ink gutter rather than a
        // rendering seam. Skipped when a slice is too thin to survive it.
        const gap = shown[i] > 60 ? 12 : 0;
        path.setAttribute('d', arcPath(cx, cy, rOuter, rInner, start + gap, end - gap));
      }

      const label = labelRefs.current[i];
      if (label) {
        const mid = bpToRad((start + end) / 2);
        const [lx, ly] = polar(cx, cy, rLabel, mid);
        label.setAttribute('transform', `translate(${lx} ${ly})`);
        label.setAttribute('text-anchor', Math.cos(mid) < -0.15 ? 'end' : Math.cos(mid) > 0.15 ? 'start' : 'middle');
      }
    }
  }, [cx, cy, rOuter, rInner, rLabel]);

  /* Tween the displayed shares toward the real ones. While dragging we snap —
   * a tween chasing the pointer feels like lag, not polish. */
  useLayoutEffect(() => {
    const target = holders.map((h) => h.shareBp);

    if (shownRef.current.length !== target.length || drag || reduced) {
      shownRef.current = target;
      paint();
      return;
    }

    const from = shownRef.current.slice();
    const proxy = { t: 0 };
    const tween = gsap.to(proxy, {
      t: 1,
      duration: DUR.slow,
      ease: EASE.gsapOut,
      onUpdate: () => {
        shownRef.current = from.map((v, i) => v + (target[i] - v) * proxy.t);
        paint();
      },
      onComplete: () => {
        shownRef.current = target;
        paint();
      },
    });
    return () => tween.kill();
  }, [holders, drag, reduced, paint]);

  /* ── Boundary dragging ──────────────────────────────────────────────── */

  /* The drag reads live holder state through a ref rather than through the
   * effect's closure. Without this, every pointermove after the first would
   * compute its clamp against the shares as they were when the drag started. */
  const holdersRef = useRef(holders);
  holdersRef.current = holders;

  useEffect(() => {
    if (!drag) return;
    const dragRef = { boundaryBp: drag.boundaryBp };

    const onMove = (e) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const bp = pointToBp(e.clientX, e.clientY, rect);

      let delta = bp - dragRef.boundaryBp;
      // Crossing 12 o'clock flips the angle by a full turn; fold it back.
      if (delta > 5000) delta -= 10000;
      if (delta < -5000) delta += 10000;

      const list = holdersRef.current;
      const a = list[drag.index];
      const b = list[drag.index + 1];
      if (!a || !b) return;

      // Growing slice `a` costs slice `b`, and vice versa.
      const bounded = Math.round(clamp(delta, -a.shareBp, b.shareBp));
      if (Math.abs(bounded) < 1) return;

      tick(Math.round((a.shareBp + bounded) / 100)); // detent per whole percent
      onBoundaryMove?.(drag.index, bounded);
      dragRef.boundaryBp = bp;
    };

    const onUp = () => setDrag(null);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag, onBoundaryMove, tick]);

  const startDrag = (index, e) => {
    if (readOnly) return;
    const a = holders[index];
    const b = holders[index + 1];
    if (!a || !b || a.locked || b.locked) return;

    e.preventDefault();
    e.currentTarget.focus?.();
    const rect = svgRef.current.getBoundingClientRect();
    setDrag({ index, boundaryBp: pointToBp(e.clientX, e.clientY, rect) });
  };

  /** Keyboard equivalent of a drag — 1% per arrow press, 5% with shift. */
  const onBoundaryKey = (index, e) => {
    const step = e.shiftKey ? 500 : 100;
    const a = holders[index];
    const b = holders[index + 1];
    if (!a || !b || a.locked || b.locked) return;

    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onBoundaryMove?.(index, Math.min(step, b.shareBp));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onBoundaryMove?.(index, -Math.min(step, a.shareBp));
    }
  };

  // Boundary handle positions, from the real (not tweened) shares.
  const boundaries = [];
  let acc = 0;
  holders.forEach((h, i) => {
    acc += h.shareBp;
    if (i < holders.length - 1) boundaries.push({ index: i, bp: acc, next: holders[i + 1] });
  });

  const amounts = allocate(potCents, holders.map((h) => h.shareBp));

  /* The wrapper is fluid with a ceiling, not a fixed width capped by max-width:
   * the SVG scales through its viewBox, so on a phone the whole graph shrinks
   * to fit instead of pushing the page sideways. */
  return (
    <div className={cn('relative w-full select-none', className)} style={{ maxWidth: size * 1.9 }}>
      <svg
        ref={svgRef}
        /* The viewBox is padded well beyond the ring so name/percentage/dollar
           labels sit inside the drawing area. Relying on overflow:visible
           instead gets them clipped by the first ancestor with a background. */
        viewBox={`${-PAD} ${-PAD * 0.55} ${size + PAD * 2} ${size + PAD * 1.1}`}
        width="100%"
        className={cn('overflow-visible', drag && 'cursor-grabbing')}
        style={{ touchAction: 'none' }}
        role="img"
        aria-label={`Split between ${holders.length} collaborators`}
      >
        {/* Wedges */}
        <g>
          {holders.map((h, i) => {
            const color = sliceColor(i, holders.length);
            const active = selectedId === h.id || hoverId === h.id;
            return (
              <path
                key={h.id}
                ref={(el) => (pathRefs.current[i] = el)}
                fill={color}
                stroke="rgb(var(--lb-ink))"
                strokeWidth="2"
                className="cursor-pointer transition-[filter,opacity] duration-150"
                style={{
                  filter: active ? 'brightness(1.15)' : undefined,
                  opacity: selectedId && selectedId !== h.id ? 0.55 : 1,
                }}
                onPointerEnter={() => setHoverId(h.id)}
                onPointerLeave={() => setHoverId(null)}
                onClick={() => onSelect?.(h.id === selectedId ? null : h.id)}
              />
            );
          })}
        </g>

        {/* Draggable boundary handles */}
        {!readOnly && holders.length > 1 && boundaries.map(({ index, bp, next }) => {
          const rad = bpToRad(bp);
          const [hx, hy] = polar(cx, cy, (rOuter + rInner) / 2, rad);
          const inert = holders[index].locked || next.locked;
          return (
            <g
              key={`b${index}`}
              transform={`translate(${hx} ${hy})`}
              tabIndex={inert ? -1 : 0}
              role="slider"
              aria-label={`Boundary between ${holders[index].name || 'unnamed'} and ${next.name || 'unnamed'}`}
              aria-valuenow={Math.round(holders[index].shareBp / 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              onPointerDown={(e) => startDrag(index, e)}
              onKeyDown={(e) => onBoundaryKey(index, e)}
              className={cn(inert ? 'cursor-not-allowed opacity-40' : 'cursor-grab')}
            >
              <circle r="11" fill="transparent" />
              {inert ? (
                /* A padlock drawn in SVG units directly. A lucide icon nested
                   here inherits its own 24px viewBox and lands the wrong size. */
                <g>
                  <circle r="7" fill="rgb(var(--lb-raised))" stroke="rgb(var(--lb-ink))" strokeWidth="2" />
                  <path
                    d="M-2.2 -0.6 v-1.4 a2.2 2.2 0 0 1 4.4 0 v1.4"
                    fill="none" stroke="rgb(var(--lb-muted))" strokeWidth="1.3"
                  />
                  <rect x="-3" y="-0.6" width="6" height="4.4" rx="1" fill="rgb(var(--lb-muted))" />
                </g>
              ) : (
                <>
                  <circle r="7" fill="rgb(var(--lb-paper))" stroke="rgb(var(--lb-ink))" strokeWidth="2" />
                  <circle r="2" fill="rgb(var(--lb-ink))" />
                </>
              )}
            </g>
          );
        })}

        {/* Hub — the pot itself */}
        <g>
          <circle cx={cx} cy={cy} r={rInner - 6} fill="rgb(var(--lb-raised))" stroke="rgb(var(--lb-ink))" strokeWidth="2" />
          <text
            x={cx} y={cy - 8}
            textAnchor="middle"
            className="fill-[rgb(var(--lb-muted))] text-[9px] font-bold uppercase tracking-widest"
          >
            To split
          </text>
          <text
            x={cx} y={cy + 12}
            textAnchor="middle"
            className="tnum fill-[rgb(var(--lb-paper))] text-[19px] font-black"
          >
            {formatMoney(potCents, { showCents: potCents % 100 !== 0 })}
          </text>
        </g>

        {/* Names, percentages, and dollars, pinned to each wedge */}
        <g>
          {holders.map((h, i) => (
            <g
              key={h.id}
              ref={(el) => (labelRefs.current[i] = el)}
              className="pointer-events-none"
              style={{ opacity: selectedId && selectedId !== h.id ? 0.45 : 1 }}
            >
              <text y="-4" className="fill-[rgb(var(--lb-paper))] text-[11px] font-bold">
                {h.name || 'Unnamed'}
              </text>
              <text y="9" className="tnum fill-[rgb(var(--lb-muted))] text-[10px] font-semibold">
                {formatBp(h.shareBp, { decimals: 2 })}
              </text>
              {potCents > 0 && (
                <text y="22" className="tnum text-[11px] font-black" fill={sliceColor(i, holders.length)}>
                  {formatMoney(amounts[i])}
                </text>
              )}
            </g>
          ))}
        </g>
      </svg>

      {/* Live region: the drag has to be legible to a screen reader too, since
          the whole point is that everyone in the room can follow the deal. */}
      <div className="sr-only" aria-live="polite">
        {holders.map((h, i) => `${h.name}: ${formatBp(h.shareBp)}, ${formatMoney(amounts[i])}`).join('. ')}
      </div>

      <AnimatePresence>
        {drag && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 -bottom-1 text-center text-[11px] font-semibold text-muted"
          >
            Drag to move value between neighbors · arrows for 1% · shift for 5%
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
