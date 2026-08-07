import { useState } from 'react';
import { UserPlus, Scale, Wand2, Zap } from 'lucide-react';
import { allocate, formatMoney } from '@/lib/money';
import { ROLES, EVENT_ROLES, remainderBp, clearance, ACCEPTANCE } from '@/lib/splits';
import { useSplits } from '@/features/splits/store';
import { SplitPie } from './SplitPie';
import { CollaboratorRow } from './CollaboratorRow';
import { ClearanceBar } from './ClearanceBar';
import { PayoutSheet } from '@/components/payout/PayoutSheet';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/ui';
import { AnimatePresence, motion, V } from '@/motion/LokMotion';

/**
 * The room view: the pie everyone is looking at, the rows the artist is
 * editing, and the gate that decides whether money can move.
 */
export function SplitBoard({ pot }) {
  const { dispatch, selectedHolderId } = useSplits();
  const [payoutOpen, setPayoutOpen] = useState(false);
  const roles = pot.kind === 'event' ? EVENT_ROLES : ROLES;
  const amounts = allocate(pot.potCents, pot.holders.map((h) => h.shareBp));
  const gap = remainderBp(pot.holders);
  const c = clearance(pot.holders);

  const act = (type, extra = {}) => dispatch({ type, id: pot.id, ...extra });

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Left: the graph */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-base normal-case tracking-normal">{pot.title}</CardTitle>
              <p className="mt-0.5 text-xs text-muted">{pot.subtitle}</p>
            </div>
            <div className="text-right">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                {pot.potLabel}
              </label>
              <div className="mt-1 flex items-center gap-1">
                <span className="text-sm font-black text-muted">$</span>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="decimal"
                  aria-label="Amount to split"
                  value={(pot.potCents / 100).toString()}
                  onChange={(e) =>
                    act('setPot', { patch: { potCents: Math.max(0, Math.round(Number(e.target.value || 0) * 100)) } })
                  }
                  className="tnum h-9 w-28 text-right text-base font-black"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex justify-center pb-8 pt-4">
            <SplitPie
              holders={pot.holders}
              potCents={pot.potCents}
              selectedId={selectedHolderId}
              onSelect={(holderId) => dispatch({ type: 'selectHolder', holderId })}
              onBoundaryMove={(index, deltaBp) => act('moveBoundary', { index, deltaBp })}
            />
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => act('addHolder', { holder: { role: roles[0] } })}
          >
            <UserPlus size={15} /> Add someone
          </Button>
          <Button variant="secondary" onClick={() => act('splitEvenly')}>
            <Scale size={15} /> Even split
          </Button>
          {gap !== 0 && (
            <Button
              variant="secondary"
              onClick={() => act('absorbRemainder', { holderId: selectedHolderId ?? pot.holders[0]?.id })}
            >
              <Wand2 size={15} />
              {gap > 0 ? `Assign the last ${(gap / 100).toFixed(2)}%` : `Trim ${(-gap / 100).toFixed(2)}%`}
            </Button>
          )}
          <Button
            variant="primary"
            className="ml-auto"
            disabled={pot.potCents === 0}
            onClick={() => setPayoutOpen(true)}
          >
            <Zap size={15} /> Pay out {formatMoney(pot.potCents)}
          </Button>
        </div>

        {!c.cleared && c.valid && (
          <motion.p {...V.rise} className="text-xs font-semibold text-warn">
            The numbers add up, but {c.total - c.accepted} {c.total - c.accepted === 1 ? 'person hasn’t' : 'people haven’t'} accepted
            yet. Their money is calculated and held — it just won’t send until they do.
          </motion.p>
        )}
      </div>

      {/* Right: the table and the gate */}
      <div className="space-y-3">
        <ClearanceBar holders={pot.holders} />

        <AnimatePresence mode="popLayout">
          {pot.holders.map((holder, i) => (
            <CollaboratorRow
              key={holder.id}
              holder={holder}
              index={i}
              total={pot.holders.length}
              amountCents={amounts[i]}
              roles={roles}
              selected={selectedHolderId === holder.id}
              onSelect={(holderId) =>
                dispatch({ type: 'selectHolder', holderId: holderId === selectedHolderId ? null : holderId })
              }
              onChange={(patch) => act('updateHolder', { holderId: holder.id, patch })}
              onRemove={() => act('removeHolder', { holderId: holder.id })}
              onShare={(shareBp) => act('setShare', { holderId: holder.id, shareBp })}
              onAccept={() => act('setAcceptance', { holderId: holder.id, acceptance: ACCEPTANCE.accepted })}
              onDecline={() => act('setAcceptance', { holderId: holder.id, acceptance: ACCEPTANCE.declined })}
            />
          ))}
        </AnimatePresence>
      </div>

      <PayoutSheet
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        pot={pot}
        onConfirm={(preview) => {
          dispatch({
            type: 'recordPayout',
            payout: {
              id: `po_${Date.now().toString(36)}`,
              potId: pot.id,
              potTitle: pot.title,
              at: Date.now(),
              grossCents: preview.grossCents,
              sentCents: preview.payableCents,
              heldCents: preview.heldCents,
              rows: preview.rows,
            },
          });
          setPayoutOpen(false);
        }}
      />
    </div>
  );
}
