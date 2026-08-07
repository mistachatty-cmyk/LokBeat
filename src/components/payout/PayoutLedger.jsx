import { Receipt, Clock } from 'lucide-react';
import { formatMoney, formatBp } from '@/lib/money';
import { sliceColor } from '@/lib/splits';
import { Avatar, Badge, Card, CardContent, CardHeader, CardTitle, Stat } from '@/components/ui';
import { motion, V } from '@/motion/LokMotion';

/**
 * The record. Every payout keeps the exact rows it was sent with, so a split
 * that changes next month never rewrites what happened last month.
 */
export function PayoutLedger({ payouts }) {
  if (payouts.length === 0) {
    return (
      <div className="grid place-items-center rounded-lb border-2 border-dashed border-ink/40 py-16 text-center">
        <Receipt size={28} className="text-muted" />
        <p className="mt-2 text-sm font-bold">No payouts yet</p>
        <p className="mt-1 max-w-xs text-xs text-muted">
          Set the pot, get everyone to accept their slice, then pay the whole table at once.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {payouts.map((p, i) => (
        <motion.div key={p.id} variants={V.row} custom={i} initial="initial" animate="animate">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="normal-case tracking-normal">{p.potTitle}</CardTitle>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                  <Clock size={11} /> {new Date(p.at).toLocaleString()}
                </p>
              </div>
              <Badge variant={p.heldCents > 0 ? 'warn' : 'good'}>
                {p.heldCents > 0 ? 'Partly held' : 'Fully paid'}
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                <Stat label="Gross" value={formatMoney(p.grossCents)} />
                <Stat label="Sent" value={formatMoney(p.sentCents)} tone="good" />
                <Stat label="Held" value={formatMoney(p.heldCents)} tone={p.heldCents > 0 ? 'warn' : 'paper'} />
              </div>

              <div className="mt-3 space-y-1">
                {p.rows.map((r, idx) => (
                  <div key={r.holderId} className="flex items-center gap-2 text-xs">
                    <Avatar name={r.name} color={sliceColor(idx, p.rows.length)} size={22} />
                    <span className="flex-1 truncate font-semibold">{r.name}</span>
                    <span className="tnum text-muted">{formatBp(r.shareBp)}</span>
                    <span className="tnum w-20 text-right font-black">{formatMoney(r.amountCents)}</span>
                    <Badge variant={r.payable ? 'good' : 'warn'}>{r.payable ? 'Sent' : 'Held'}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
