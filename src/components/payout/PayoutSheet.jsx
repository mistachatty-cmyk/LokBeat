import { useState } from 'react';
import { Zap, AlertTriangle, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMoney, formatBp } from '@/lib/money';
import { sliceColor } from '@/lib/splits';
import { previewPayout, compareFees } from '@/features/payouts/engine';
import { RATES, PAYOUT } from '@/config/lokbeat.config';
import { Avatar, Badge, Button, Sheet, Stat } from '@/components/ui';
import { motion, V, SPRING } from '@/motion/LokMotion';

/**
 * Everything that happens to the money, on one screen, before anyone commits.
 *
 * The deduction lines are itemized rather than netted because the competitive
 * claim we're making is about transparency — a summary figure would undercut
 * the whole argument.
 */
export function PayoutSheet({ open, onClose, pot, onConfirm }) {
  const [lapsed, setLapsed] = useState(false);
  const kind = pot?.kind === 'event' ? 'event' : 'sale';
  if (!pot) return null;

  const p = previewPayout(pot.potCents, pot.holders, { kind, lapsed });
  const comparison = compareFees(pot.potCents, { lapsed });

  const lines = [
    { label: 'Gross', value: p.grossCents, tone: 'paper' },
    { label: 'Card processing', value: -p.processorCents, tone: 'muted' },
    {
      label: kind === 'event' ? 'LokBeat fee (none on event pots)' : `LokBeat fee (${formatBp(p.platformFeeBp)})`,
      value: -p.platformCents,
      tone: 'muted',
    },
    ...(lapsed
      ? [{ label: `Lapsed-membership clause (${formatBp(p.lapsedBp)})`, value: -p.lapsedCents, tone: 'warn' }]
      : []),
  ];

  return (
    <Sheet open={open} onClose={onClose} title={kind === 'event' ? 'Pay the room' : 'Pay everyone'}>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Splitting" value={formatMoney(p.distributable)} hint={`from ${formatMoney(p.grossCents)} gross`} />
        <Stat
          label="Releases now"
          value={formatMoney(p.payableCents)}
          tone={p.heldCents > 0 ? 'warn' : 'good'}
          hint={p.heldCents > 0 ? `${formatMoney(p.heldCents)} held` : 'everyone is cleared'}
        />
      </div>

      {/* Waterfall */}
      <div className="mt-4 rounded-lb border-2 border-ink/40 bg-surface p-3">
        {lines.map((l) => (
          <div key={l.label} className="flex items-center justify-between py-1 text-xs">
            <span className={l.tone === 'warn' ? 'font-semibold text-warn' : 'text-muted'}>{l.label}</span>
            <span className={cn('tnum font-bold', l.tone === 'warn' ? 'text-warn' : 'text-paper')}>
              {l.value < 0 ? '−' : ''}{formatMoney(Math.abs(l.value))}
            </span>
          </div>
        ))}
        <div className="mt-1 flex items-center justify-between border-t-2 border-ink/30 pt-2 text-sm">
          <span className="font-black uppercase tracking-wide">To split</span>
          <span className="tnum font-black text-accent">{formatMoney(p.distributable)}</span>
        </div>
      </div>

      {/* Per-person rows */}
      <div className="mt-4 space-y-2">
        {p.rows.map((r, i) => (
          <motion.div
            key={r.holderId}
            variants={V.row}
            custom={i}
            initial="initial"
            animate="animate"
            className={cn(
              'flex items-center gap-3 rounded-lb border-2 p-2.5',
              r.payable ? 'border-ink/40 bg-surface' : 'border-warn/40 bg-warn/5',
            )}
          >
            <Avatar name={r.name} color={sliceColor(i, p.rows.length)} size={30} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold">{r.name}</div>
              <div className="text-[11px] text-muted">{r.role} · {formatBp(r.shareBp)}</div>
              {r.blockers.length > 0 && (
                <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-warn">
                  <AlertTriangle size={11} /> {r.blockers[0]}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="tnum text-sm font-black">{formatMoney(r.amountCents)}</div>
              <Badge variant={r.payable ? 'good' : 'warn'}>{r.payable ? 'Sending' : 'Held'}</Badge>
            </div>
          </motion.div>
        ))}
      </div>

      {/* The comparison. Toggling the clause is how the pricing argument gets
          made concrete instead of asserted. */}
      <div className="mt-5 rounded-lb border-2 border-ink/40 bg-surface p-3">
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Show what happens if a membership lapses
          </span>
          <input
            type="checkbox"
            checked={lapsed}
            onChange={(e) => setLapsed(e.target.checked)}
            className="h-4 w-4 accent-[rgb(var(--lb-accent))]"
          />
        </label>

        <div className="mt-3 space-y-1.5">
          {comparison.map((c) => (
            <div
              key={c.name}
              className={cn(
                'flex items-center justify-between rounded border-2 px-2 py-1.5',
                c.us ? 'border-accent bg-accent/10' : 'border-ink/30',
              )}
            >
              <div>
                <div className="text-xs font-bold">{c.name}</div>
                <div className="text-[10px] text-muted">{c.note}</div>
              </div>
              <motion.div
                key={`${c.name}-${c.netCents}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING.soft}
                className={cn('tnum text-sm font-black', c.us ? 'text-accent' : 'text-muted')}
              >
                {formatMoney(c.netCents)}
              </motion.div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-muted">
          Our lapsed-membership clause is {formatBp(RATES.lapsedRoyaltyBp)} — half of BandLab’s{' '}
          {formatBp(RATES.competitorLapsedRoyaltyBp)}. Bandcamp has no clause, but also no split
          table: they pay one person and the band settles up by hand.
        </p>
      </div>

      <Button
        variant="primary"
        size="lg"
        className="mt-5 w-full"
        disabled={p.payableCents === 0}
        onClick={() => onConfirm?.(p)}
      >
        <Zap size={16} />
        Send {formatMoney(p.payableCents)} to {p.rows.filter((r) => r.payable).length} people
        <ArrowRight size={16} />
      </Button>
      <p className="mt-2 text-center text-[10px] text-muted">
        Target settlement {PAYOUT.targetSettlementHours}h. Held amounts release automatically
        the moment that person accepts and connects an account.
      </p>
    </Sheet>
  );
}
