import { forwardRef } from 'react';
import { Lock, Unlock, Trash2, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMoney, formatBp } from '@/lib/money';
import { sliceColor, ACCEPTANCE } from '@/lib/splits';
import { Avatar, Badge, Button, Input, Select } from '@/components/ui';
import { motion, V } from '@/motion/LokMotion';

const ACCEPTANCE_BADGE = {
  [ACCEPTANCE.accepted]: { variant: 'good', label: 'Accepted' },
  [ACCEPTANCE.pending]: { variant: 'warn', label: 'Pending' },
  [ACCEPTANCE.declined]: { variant: 'bad', label: 'Declined' },
  [ACCEPTANCE.stale]: { variant: 'bad', label: 'Re-accept' },
};

/**
 * forwardRef is required, not stylistic: AnimatePresence hands a ref to each of
 * its direct children so it can measure them during exit. A plain function
 * component silently drops that ref and React warns in dev.
 */
export const CollaboratorRow = forwardRef(function CollaboratorRow({
  holder, index, total, amountCents, roles, selected,
  onSelect, onChange, onRemove, onShare, onAccept, onDecline,
}, ref) {
  const color = sliceColor(index, total);
  const badge = ACCEPTANCE_BADGE[holder.acceptance];

  return (
    <motion.div
      ref={ref}
      layout
      variants={V.row}
      custom={index}
      initial="initial"
      animate="animate"
      exit="exit"
      onClick={() => onSelect?.(holder.id)}
      className={cn(
        'group rounded-lb border-2 bg-surface p-3 transition-colors',
        selected ? 'border-accent' : 'border-ink/40 hover:border-ink',
      )}
    >
      <div className="flex items-center gap-3">
        <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
        <Avatar name={holder.name} color={color} />

        <div className="min-w-0 flex-1">
          <Input
            value={holder.name}
            placeholder="Name"
            aria-label="Collaborator name"
            onChange={(e) => onChange({ name: e.target.value })}
            className="h-8 border-transparent bg-transparent px-1 font-semibold"
          />
          <Select
            value={holder.role}
            aria-label="Role"
            onChange={(e) => onChange({ role: e.target.value })}
            className="mt-1 h-7 w-auto border-transparent bg-transparent px-1 text-muted"
          >
            {roles.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </div>

        <div className="text-right">
          {/* Typed percentage entry. Everyone else on the table absorbs the
              difference proportionally, so this can't unbalance the split. */}
          <div className="flex items-center gap-1">
            <Input
              type="number"
              min="0"
              max="100"
              step="0.01"
              inputMode="decimal"
              aria-label={`${holder.name || 'Collaborator'} percentage`}
              value={(holder.shareBp / 100).toFixed(2).replace(/\.00$/, '')}
              onChange={(e) => onShare(Math.round(Number(e.target.value || 0) * 100))}
              disabled={holder.locked}
              className="tnum h-8 w-20 text-right font-black"
            />
            <span className="text-xs font-bold text-muted">%</span>
          </div>
          <div className="tnum mt-1 text-sm font-black" style={{ color }}>
            {formatMoney(amountCents)}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <Button
            variant="ghost" size="icon"
            aria-label={holder.locked ? 'Unlock share' : 'Lock share'}
            title={holder.locked ? 'Unlock — this share can move again' : 'Lock — this share stops moving'}
            onClick={(e) => { e.stopPropagation(); onChange({ locked: !holder.locked }); }}
            className={holder.locked ? 'text-accent' : ''}
          >
            {holder.locked ? <Lock size={15} /> : <Unlock size={15} />}
          </Button>
          <Button
            variant="ghost" size="icon"
            aria-label="Remove collaborator"
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:text-bad"
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t-2 border-ink/20 pt-2">
        <Badge variant={badge.variant}>{badge.label}</Badge>
        <div className="flex items-center gap-1.5">
          <span className="tnum text-[10px] text-muted">{formatBp(holder.shareBp)} of the pot</span>
          {holder.acceptance !== ACCEPTANCE.accepted && (
            <>
              <Button
                size="sm" variant="good"
                onClick={(e) => { e.stopPropagation(); onAccept(); }}
              >
                <Check size={12} /> Accept
              </Button>
              <Button
                size="sm" variant="ghost"
                onClick={(e) => { e.stopPropagation(); onDecline(); }}
              >
                <X size={12} />
              </Button>
            </>
          )}
        </div>
      </div>

      {holder.acceptance === ACCEPTANCE.stale && (
        <p className="mt-2 text-[11px] font-semibold text-bad">
          Their share changed after they agreed. They have to accept the new number.
        </p>
      )}
    </motion.div>
  );
});
