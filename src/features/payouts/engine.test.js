import test from 'node:test';
import assert from 'node:assert/strict';
import { previewPayout, compareFees } from './engine.js';
import { makeHolder, ACCEPTANCE } from '../../lib/splits.js';
import { RATES } from '../../config/lokbeat.config.js';

const table = (...shares) =>
  shares.map((shareBp, i) =>
    ({ ...makeHolder({ name: `P${i}`, shareBp }), acceptance: ACCEPTANCE.accepted, payoutHandle: `acct_${i}` }));

test('every cent is accounted for in the waterfall', () => {
  const p = previewPayout(10000, table(6000, 1700, 1000, 1000, 300));
  const rowSum = p.rows.reduce((s, r) => s + r.amountCents, 0);
  assert.equal(rowSum, p.distributable);
  assert.equal(p.grossCents, p.processorCents + p.platformCents + p.lapsedCents + p.distributable);
});

test('rows still sum exactly on awkward amounts', () => {
  for (const pot of [1, 7, 99, 100, 3333, 987654]) {
    const p = previewPayout(pot, table(3333, 3333, 3334));
    assert.equal(p.rows.reduce((s, r) => s + r.amountCents, 0), p.distributable, `pot=${pot}`);
  }
});

test('event pots take no platform cut', () => {
  const p = previewPayout(250000, table(5000, 5000), { kind: 'event' });
  assert.equal(p.platformCents, 0);
  assert.equal(p.platformFeeBp, 0);
});

test('the lapsed clause is half of BandLab’s, and shown as its own line', () => {
  assert.equal(RATES.lapsedRoyaltyBp * 2, RATES.competitorLapsedRoyaltyBp);

  const clean = previewPayout(10000, table(10000));
  const lapsed = previewPayout(10000, table(10000), { lapsed: true });
  assert.equal(clean.lapsedCents, 0);
  assert.ok(lapsed.lapsedCents > 0);
  assert.equal(lapsed.lapsedCents, Math.round((lapsed.netCents * RATES.lapsedRoyaltyBp) / 10000));
});

test('unaccepted holders are owed but not payable', () => {
  const holders = table(5000, 5000);
  holders[1] = { ...holders[1], acceptance: ACCEPTANCE.pending };
  const p = previewPayout(10000, holders);

  assert.equal(p.rows[1].payable, false);
  assert.match(p.rows[1].blockers[0], /has not accepted/);
  assert.ok(p.rows[1].amountCents > 0, 'the money is still theirs, just held');
  assert.equal(p.payableCents + p.heldCents, p.distributable);
});

test('a missing payout account blocks the transfer', () => {
  const holders = table(10000);
  holders[0] = { ...holders[0], payoutHandle: null };
  const p = previewPayout(10000, holders);
  assert.equal(p.rows[0].payable, false);
  assert.match(p.rows[0].blockers.join(), /payout account/);
});

test('fee comparison puts us ahead of Bandcamp on the same sale', () => {
  const [us, bandcamp] = compareFees(10000);
  assert.ok(us.netCents > bandcamp.netCents);
});

test('on a lapsed membership we take half what BandLab takes', () => {
  const rows = compareFees(10000, { lapsed: true });
  const us = rows.find((r) => r.us);
  const bandlab = rows.find((r) => r.name === 'BandLab');
  assert.equal(us.lapsedBp * 2, bandlab.lapsedBp);
});
