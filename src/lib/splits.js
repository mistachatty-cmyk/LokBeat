/**
 * The split table — LokBeat's core domain object.
 *
 * A split is a list of holders with a share in basis points. Two rules make it
 * different from every "credits" list in this market:
 *
 *   1. It must sum to exactly 100% before the work it describes can be sold,
 *      distributed, or exported as cleared. Not a warning — a gate.
 *   2. Every holder must affirmatively accept their own share. An artist cannot
 *      accept on someone else's behalf, and changing a share after acceptance
 *      revokes it. That's what makes the acceptance worth anything.
 *
 * Shares are basis points (integers, 10000 = 100%) so a table can be compared,
 * summed, and hashed without float drift.
 */

import { SPLITS } from '../config/lokbeat.config.js';
import { allocate } from './money.js';

export const ACCEPTANCE = {
  pending: 'pending',
  accepted: 'accepted',
  declined: 'declined',
  stale: 'stale', // previously accepted, then their share changed
};

export const ROLES = [
  'Artist', 'Writer', 'Producer', 'Co-Producer', 'Engineer', 'Mix', 'Master',
  'Feature', 'Vocals', 'Instrumentalist', 'Sample Clear', 'Publisher', 'Manager',
];

/** Roles that show up on a live/event pot rather than a recording. */
export const EVENT_ROLES = [
  'Headliner', 'Support', 'DJ', 'Sound Engineer', 'Lighting', 'Promoter',
  'Venue', 'Door', 'Host', 'Runner', 'Photographer', 'Videographer',
];

let seq = 0;
const nextId = () => `h_${Date.now().toString(36)}_${(seq++).toString(36)}`;

export function makeHolder({ name = '', role = 'Artist', shareBp = 0, locked = false } = {}) {
  return {
    id: nextId(),
    name,
    role,
    shareBp,
    locked,
    acceptance: ACCEPTANCE.pending,
    acceptedAt: null,
    payoutHandle: null, // connected account id once Stripe Connect is wired
  };
}

export const totalBp = (holders) => holders.reduce((sum, h) => sum + h.shareBp, 0);

export const remainderBp = (holders) => SPLITS.totalBp - totalBp(holders);

export function isBalanced(holders) {
  return totalBp(holders) === SPLITS.totalBp;
}

/**
 * Everything wrong with a table right now, as human sentences.
 * The UI renders these verbatim — no error codes to translate.
 */
export function validate(holders) {
  const problems = [];
  const total = totalBp(holders);

  if (holders.length === 0) problems.push('No collaborators yet.');
  if (holders.length > SPLITS.maxCollaborators) {
    problems.push(`Too many collaborators (max ${SPLITS.maxCollaborators}).`);
  }
  if (total !== SPLITS.totalBp) {
    const diff = SPLITS.totalBp - total;
    problems.push(
      diff > 0
        ? `${(diff / 100).toFixed(2)}% is unassigned.`
        : `Over-assigned by ${(-diff / 100).toFixed(2)}%.`,
    );
  }
  for (const h of holders) {
    if (!h.name.trim()) problems.push('Every collaborator needs a name.');
    if (h.shareBp < SPLITS.minShareBp) problems.push(`${h.name || 'A collaborator'} has no share.`);
  }
  return [...new Set(problems)];
}

/** Clearance is validity AND unanimous acceptance. Both, or it isn't cleared. */
export function clearance(holders) {
  const problems = validate(holders);
  const accepted = holders.filter((h) => h.acceptance === ACCEPTANCE.accepted).length;
  const declined = holders.filter((h) => h.acceptance === ACCEPTANCE.declined);
  const stale = holders.filter((h) => h.acceptance === ACCEPTANCE.stale);

  return {
    valid: problems.length === 0,
    problems,
    accepted,
    total: holders.length,
    declined,
    stale,
    cleared: problems.length === 0 && holders.length > 0 && accepted === holders.length,
  };
}

/**
 * Set one holder's share and absorb the difference from the others.
 *
 * This is what a drag on the pie chart calls. The dragged slice gets what it
 * asked for; every unlocked, non-dragged slice gives up (or takes back) a
 * proportional piece so the table stays at exactly 100% at all times. Locked
 * rows never move — that's the whole point of locking one.
 *
 * If everyone else is locked, the drag is refused rather than silently
 * unbalancing the table.
 */
export function setShareBalanced(holders, id, nextShareBp) {
  const target = holders.find((h) => h.id === id);
  if (!target) return holders;

  const others = holders.filter((h) => h.id !== id && !h.locked);
  const lockedBp = holders
    .filter((h) => h.id !== id && h.locked)
    .reduce((s, h) => s + h.shareBp, 0);

  const maxForTarget = SPLITS.totalBp - lockedBp;
  const desired = clamp(Math.round(nextShareBp), 0, maxForTarget);

  if (others.length === 0) {
    // Nothing left to absorb the change — refuse rather than corrupt the total.
    return holders;
  }

  const poolBefore = others.reduce((s, h) => s + h.shareBp, 0);
  const poolAfter = SPLITS.totalBp - lockedBp - desired;

  // Redistribute the remaining pool across the others in their existing
  // proportions. allocate() guarantees the pieces sum to poolAfter exactly.
  const weights = poolBefore > 0 ? others.map((h) => h.shareBp) : others.map(() => 1);
  const pieces = allocate(poolAfter, weights);

  const byId = new Map(others.map((h, i) => [h.id, pieces[i]]));
  return holders.map((h) => {
    if (h.id === id) return touch(h, desired);
    if (byId.has(h.id)) return touch(h, byId.get(h.id));
    return h;
  });
}

/**
 * Apply a share change, and invalidate a prior acceptance if the number moved.
 * Someone who agreed to 20% has not agreed to 12%.
 */
function touch(holder, shareBp) {
  if (holder.shareBp === shareBp) return holder;
  const wasAccepted = holder.acceptance === ACCEPTANCE.accepted;
  return {
    ...holder,
    shareBp,
    acceptance: wasAccepted ? ACCEPTANCE.stale : holder.acceptance,
    acceptedAt: wasAccepted ? null : holder.acceptedAt,
  };
}

/**
 * Move `deltaBp` across the boundary between holder `index` and the one after
 * it. Positive delta grows `index` at the expense of its neighbor.
 *
 * This is what a pie-chart drag calls. Because it only ever moves value between
 * two adjacent rows, the total is conserved by construction — this function
 * cannot produce a table that doesn't sum to 100%.
 */
export function moveBoundary(holders, index, deltaBp) {
  const a = holders[index];
  const b = holders[index + 1];
  if (!a || !b || a.locked || b.locked) return holders;

  const move = Math.round(clamp(deltaBp, -a.shareBp, b.shareBp));
  if (move === 0) return holders;

  return holders.map((h, i) => {
    if (i === index) return touch(h, a.shareBp + move);
    if (i === index + 1) return touch(h, b.shareBp - move);
    return h;
  });
}

/** Split evenly, to the basis point, remainder distributed by allocate(). */
export function splitEvenly(holders) {
  if (holders.length === 0) return holders;
  const pieces = allocate(SPLITS.totalBp, holders.map(() => 1));
  return holders.map((h, i) => touch(h, pieces[i]));
}

/** Push the unassigned remainder onto one holder. The "just fix it" button. */
export function absorbRemainder(holders, id) {
  const diff = remainderBp(holders);
  if (diff === 0) return holders;
  const target = holders.find((h) => h.id === id);
  if (!target) return holders;
  return holders.map((h) => (h.id === id ? touch(h, Math.max(0, h.shareBp + diff)) : h));
}

export function normalize(holders) {
  if (holders.length === 0) return holders;
  const pieces = allocate(SPLITS.totalBp, holders.map((h) => h.shareBp));
  return holders.map((h, i) => touch(h, pieces[i]));
}

/**
 * Turn a pot of money into a payout row per holder.
 * Uses the same allocate() as everything else, so the rows always sum to net.
 */
export function distribute(holders, netCents) {
  const pieces = allocate(netCents, holders.map((h) => h.shareBp));
  return holders.map((h, i) => ({
    holderId: h.id,
    name: h.name,
    role: h.role,
    shareBp: h.shareBp,
    amountCents: pieces[i],
    payable: pieces[i] > 0 && h.acceptance === ACCEPTANCE.accepted,
  }));
}

/**
 * A stable, order-independent fingerprint of the table. Two tables with the
 * same people and shares hash the same regardless of row order, so a change to
 * the hash always means a real change to the deal.
 *
 * Note: not cryptographic. This is for change-detection and display. The
 * provenance ledger will re-hash server-side with SHA-256 when that lands.
 */
export function splitFingerprint(holders) {
  const canonical = holders
    .map((h) => `${h.name.trim().toLowerCase()}:${h.role}:${h.shareBp}`)
    .sort()
    .join('|');
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** Deterministic slice color: same person, same seat, same color every render. */
export function sliceColor(index, total) {
  const hue = Math.round((index * 360) / Math.max(total, 1) + 18) % 360;
  return `hsl(${hue} 78% 62%)`;
}
