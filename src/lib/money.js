/**
 * Money math. Integer cents only — no floats touch a payable amount, ever.
 *
 * The important function here is `allocate`. Splitting $100 three ways gives
 * 33.33/33.33/33.33 and loses a penny. A payout system that loses pennies loses
 * trust, so we use the largest-remainder method: every cent is assigned to
 * somebody, deterministically, and the sum always equals the input exactly.
 */

export const centsToUsd = (cents) => cents / 100;

export function formatMoney(cents, { currency = 'USD', showCents = true } = {}) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(cents / 100);
}

/** Basis points -> display percent. 1725 -> "17.25%" (trailing zeros trimmed). */
export function formatBp(bp, { decimals = 2 } = {}) {
  const pct = bp / 100;
  const s = pct.toFixed(decimals).replace(/\.?0+$/, '');
  return `${s}%`;
}

export const pctToBp = (pct) => Math.round(pct * 100);
export const bpToPct = (bp) => bp / 100;

/**
 * Distribute `totalCents` across `weightsBp` losing nothing.
 *
 * Each recipient gets floor(total * weight / totalWeight), then the leftover
 * cents are handed out one at a time to whoever was robbed hardest by that
 * floor — largest fractional remainder first. Ties break by index, so the same
 * inputs always produce the same output (important: this number goes in a
 * ledger and has to reproduce on audit).
 *
 * Guarantee: sum(result) === totalCents, for any inputs.
 */
export function allocate(totalCents, weightsBp) {
  const total = Math.round(totalCents);
  const weights = weightsBp.map((w) => Math.max(0, w));
  const weightSum = weights.reduce((a, b) => a + b, 0);

  if (weights.length === 0) return [];
  if (weightSum === 0) {
    // No weights at all: split as evenly as the cents allow rather than
    // silently returning zeros and stranding the money.
    return allocate(total, weights.map(() => 1));
  }

  const exact = weights.map((w) => (total * w) / weightSum);
  const floors = exact.map(Math.floor);
  let remainder = total - floors.reduce((a, b) => a + b, 0);

  const order = exact
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);

  const out = [...floors];
  for (let i = 0; remainder > 0; i = (i + 1) % order.length) {
    out[order[i].index] += 1;
    remainder -= 1;
  }
  return out;
}

/** What the processor takes off a single charge of this size. */
export function processorFee(cents, { pctBp, fixedCents }) {
  return Math.round((cents * pctBp) / 10000) + fixedCents;
}

/**
 * Full waterfall for one pot of money: gross -> processor -> platform -> net.
 * Returned as an object rather than a tuple because every field of this shows
 * up in the UI and unlabeled positions get misread.
 */
export function waterfall(grossCents, { platformFeeBp = 0, processor = null } = {}) {
  const processorCents = processor ? processorFee(grossCents, processor) : 0;
  const afterProcessor = grossCents - processorCents;
  const platformCents = Math.round((afterProcessor * platformFeeBp) / 10000);
  return {
    grossCents,
    processorCents,
    platformCents,
    netCents: afterProcessor - platformCents,
  };
}
