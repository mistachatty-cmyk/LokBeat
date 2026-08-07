/**
 * Payout engine.
 *
 * Turns a pot and a split table into the exact rows that would hit each
 * person's account, with every deduction named. The rule this file exists to
 * enforce: what the artist is shown before they press pay is what everybody
 * actually receives — no reconciliation surprise a month later.
 *
 * Pure functions, no I/O. The Stripe Connect call sits above this and consumes
 * the rows; that separation is what lets the whole waterfall be unit-tested
 * without a network.
 */

import { RATES, PAYOUT } from '../../config/lokbeat.config.js';
import { waterfall, allocate } from '../../lib/money.js';
import { ACCEPTANCE } from '../../lib/splits.js';

/**
 * @param potCents   gross amount collected
 * @param holders    the split table
 * @param opts.kind  'sale' | 'merch' | 'event' — picks the platform rate
 * @param opts.lapsed  membership lapsed: the royalty clause applies on top
 */
export function previewPayout(potCents, holders, { kind = 'sale', lapsed = false } = {}) {
  const platformFeeBp =
    kind === 'merch' ? RATES.merchFeeBp
    : kind === 'event' ? 0        // we don't take a cut of somebody's door money
    : RATES.saleFeeBp;

  const base = waterfall(potCents, {
    platformFeeBp,
    processor: { pctBp: RATES.processorPctBp, fixedCents: RATES.processorFixedCents },
  });

  // The lapsed-membership clause. Deliberately half of BandLab's 20%, and
  // shown as its own line rather than folded into the platform fee — a
  // deduction nobody can see is exactly the thing we're competing against.
  const lapsedCents = lapsed ? Math.round((base.netCents * RATES.lapsedRoyaltyBp) / 10000) : 0;
  const distributable = base.netCents - lapsedCents;

  const pieces = allocate(distributable, holders.map((h) => h.shareBp));

  const rows = holders.map((h, i) => {
    const amountCents = pieces[i];
    const blockers = [];
    if (h.acceptance !== ACCEPTANCE.accepted) blockers.push('has not accepted their share');
    if (!h.payoutHandle) blockers.push('no payout account connected');
    if (amountCents < PAYOUT.minTransferCents && amountCents > 0) blockers.push('below minimum transfer — held and batched');

    return {
      holderId: h.id,
      name: h.name,
      role: h.role,
      shareBp: h.shareBp,
      amountCents,
      blockers,
      payable: blockers.length === 0 && amountCents > 0,
    };
  });

  const payableCents = rows.filter((r) => r.payable).reduce((s, r) => s + r.amountCents, 0);

  return {
    ...base,
    platformFeeBp,
    lapsedCents,
    lapsedBp: lapsed ? RATES.lapsedRoyaltyBp : 0,
    distributable,
    rows,
    payableCents,
    heldCents: distributable - payableCents,
    settlementHours: PAYOUT.targetSettlementHours,
  };
}

/**
 * The same pot run through a competitor's fee schedule, for the comparison UI.
 * Kept honest: it models only the fees we can cite, and says so.
 */
export function compareFees(potCents, { lapsed = false } = {}) {
  const us = waterfall(potCents, {
    platformFeeBp: RATES.saleFeeBp,
    processor: { pctBp: RATES.processorPctBp, fixedCents: RATES.processorFixedCents },
  });
  const usLapsed = lapsed ? Math.round((us.netCents * RATES.lapsedRoyaltyBp) / 10000) : 0;

  const bandcamp = waterfall(potCents, {
    platformFeeBp: 1500,
    processor: { pctBp: RATES.processorPctBp, fixedCents: RATES.processorFixedCents },
  });

  return [
    {
      name: 'LokBeat',
      feeBp: RATES.saleFeeBp,
      lapsedBp: lapsed ? RATES.lapsedRoyaltyBp : 0,
      netCents: us.netCents - usLapsed,
      note: lapsed ? '10% clause applied' : 'same-day payout, split-native',
      us: true,
    },
    {
      name: 'Bandcamp',
      feeBp: 1500,
      lapsedBp: 0,
      netCents: bandcamp.netCents,
      note: 'no split table — one payee',
    },
    {
      name: 'BandLab',
      feeBp: 0,
      lapsedBp: lapsed ? RATES.competitorLapsedRoyaltyBp : 0,
      netCents: lapsed
        ? potCents - Math.round((potCents * RATES.competitorLapsedRoyaltyBp) / 10000)
        : potCents,
      note: lapsed ? '20% clause on lapsed membership' : 'membership required',
    },
  ];
}
