/**
 * shadcn-shaped primitives, hand-written.
 *
 * Same API shape as shadcn/ui (variant + size props, cn() merge, forwardRef) so
 * the real generator can replace these file-for-file later. Written by hand
 * rather than pulled in so the dependency list stays at seven packages and the
 * riso styling (hard shadows, ink borders) isn't fighting a default theme.
 */

import { forwardRef, useEffect } from 'react';
import { cn, initials } from '@/lib/utils';
import { motion, V, SPRING } from '@/motion/LokMotion';

/* ── Button ────────────────────────────────────────────────────────────── */

const BUTTON_VARIANTS = {
  primary: 'bg-accent text-ink border-ink shadow-hard hover:shadow-hard-sm',
  secondary: 'bg-raised text-paper border-ink shadow-hard-sm hover:bg-raised/80',
  ghost: 'bg-transparent text-muted border-transparent hover:text-paper hover:bg-raised',
  danger: 'bg-bad text-ink border-ink shadow-hard-sm',
  good: 'bg-good text-ink border-ink shadow-hard-sm',
};

const BUTTON_SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-9 w-9 p-0',
};

export const Button = forwardRef(function Button(
  { className, variant = 'secondary', size = 'md', asChild, ...props },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      whileTap={{ scale: 0.97, x: 1, y: 1 }}
      whileHover={{ y: -1 }}
      transition={SPRING.firm}
      className={cn(
        'inline-flex items-center justify-center rounded-lb border-2 font-semibold',
        'transition-colors disabled:pointer-events-none disabled:opacity-40',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    />
  );
});

/* ── Card ──────────────────────────────────────────────────────────────── */

export const Card = forwardRef(function Card({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn('rounded-lb border-2 border-ink bg-raised shadow-hard', className)}
      {...props}
    />
  );
});

export const CardHeader = ({ className, ...p }) => (
  <div className={cn('flex items-start justify-between gap-3 p-4 pb-2', className)} {...p} />
);
export const CardTitle = ({ className, ...p }) => (
  <h3 className={cn('text-sm font-bold uppercase tracking-wide text-paper', className)} {...p} />
);
export const CardDescription = ({ className, ...p }) => (
  <p className={cn('text-xs text-muted', className)} {...p} />
);
export const CardContent = ({ className, ...p }) => (
  <div className={cn('p-4 pt-2', className)} {...p} />
);

/* ── Input / Select ────────────────────────────────────────────────────── */

export const Input = forwardRef(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-lb border-2 border-ink bg-surface px-3 text-sm text-paper',
        'placeholder:text-muted/60 focus:border-accent',
        className,
      )}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        'h-9 w-full appearance-none rounded-lb border-2 border-ink bg-surface px-2 text-xs',
        'font-semibold text-paper focus:border-accent',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});

/* ── Badge ─────────────────────────────────────────────────────────────── */

const BADGE_VARIANTS = {
  neutral: 'bg-raised text-muted border-muted/30',
  accent: 'bg-accent/15 text-accent border-accent/40',
  good: 'bg-good/15 text-good border-good/40',
  warn: 'bg-warn/15 text-warn border-warn/40',
  bad: 'bg-bad/15 text-bad border-bad/40',
};

export function Badge({ className, variant = 'neutral', ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5',
        'text-[10px] font-bold uppercase tracking-wider',
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

/* ── Avatar ────────────────────────────────────────────────────────────── */

export function Avatar({ name, color, size = 32, className }) {
  return (
    <span
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full border-2 border-ink font-bold text-ink',
        className,
      )}
      style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

/* ── Sheet (bottom drawer) ─────────────────────────────────────────────── */

export function Sheet({ open, onClose, title, children }) {
  // Escape closes, and the page behind stops scrolling while it's open. Both
  // are table stakes for a modal, and both are easy to forget when it's a
  // hand-rolled one rather than a library's.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <motion.div
        {...V.fade}
        className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        {...V.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'relative w-full max-w-lg rounded-t-lb border-2 border-ink bg-raised',
          'shadow-hard-lg sm:rounded-lb',
        )}
      >
        <div className="flex items-center justify-between border-b-2 border-ink/40 p-4">
          <h2 className="text-sm font-bold uppercase tracking-wide">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">✕</Button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-4">{children}</div>
      </motion.div>
    </div>
  );
}

/* ── Stat ──────────────────────────────────────────────────────────────── */

export function Stat({ label, value, hint, tone = 'paper', className }) {
  const toneClass = { paper: 'text-paper', good: 'text-good', warn: 'text-warn', bad: 'text-bad', accent: 'text-accent' }[tone];
  return (
    <div className={cn('rounded-lb border-2 border-ink/40 bg-surface p-3', className)}>
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</div>
      <div className={cn('tnum mt-1 text-lg font-black', toneClass)}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-muted">{hint}</div>}
    </div>
  );
}
