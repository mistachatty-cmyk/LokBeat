import { ShieldCheck, ShieldAlert, Fingerprint } from 'lucide-react';
import { cn } from '@/lib/utils';
import { clearance, splitFingerprint } from '@/lib/splits';
import { Badge } from '@/components/ui';
import { motion, AnimatePresence, V, SPRING } from '@/motion/LokMotion';

/**
 * The gate, made visible.
 *
 * A split isn't "cleared" because it adds up — it's cleared because it adds up
 * AND every person on it said yes to their own number. This bar shows both
 * conditions at once, because the difference between them is the entire reason
 * the feature exists.
 */
export function ClearanceBar({ holders, className }) {
  const c = clearance(holders);
  const pct = c.total ? (c.accepted / c.total) * 100 : 0;
  const fingerprint = splitFingerprint(holders);

  return (
    <div className={cn('rounded-lb border-2 border-ink bg-raised p-3 shadow-hard-sm', className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <motion.span
            key={c.cleared ? 'ok' : 'no'}
            initial={{ scale: 0.6, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={SPRING.firm}
            className={c.cleared ? 'text-good' : 'text-warn'}
          >
            {c.cleared ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
          </motion.span>
          <div>
            <div className="text-xs font-black uppercase tracking-wide">
              {c.cleared ? 'Cleared' : 'Not cleared'}
            </div>
            <div className="tnum text-[11px] text-muted">
              {c.accepted} of {c.total} accepted
            </div>
          </div>
        </div>

        <Badge variant={c.valid ? 'good' : 'warn'}>
          {c.valid ? 'Adds up' : 'Doesn’t add up'}
        </Badge>
      </div>

      {/* Acceptance progress — the half of clearance people forget about. */}
      <div className="mt-3 h-2 overflow-hidden rounded-full border-2 border-ink bg-surface">
        <motion.div
          className={cn('h-full', c.cleared ? 'bg-good' : 'bg-accent')}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={SPRING.soft}
        />
      </div>

      <AnimatePresence mode="popLayout">
        {c.problems.length > 0 && (
          <motion.ul {...V.rise} className="mt-3 space-y-1">
            {c.problems.map((p) => (
              <li key={p} className="text-[11px] font-semibold text-warn">· {p}</li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {c.stale.length > 0 && (
        <p className="mt-2 text-[11px] font-semibold text-bad">
          {c.stale.map((h) => h.name).join(', ')} agreed to a different number than the one on the table now.
        </p>
      )}

      {/* The deal's fingerprint. Changes the instant the deal changes, which is
          what makes "you accepted THIS split" a checkable claim. */}
      <div className="mt-3 flex items-center gap-1.5 border-t-2 border-ink/20 pt-2 text-[10px] text-muted">
        <Fingerprint size={12} />
        <span className="font-mono uppercase tracking-wider">split {fingerprint}</span>
      </div>
    </div>
  );
}
