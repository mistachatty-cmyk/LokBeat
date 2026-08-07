import test from 'node:test';
import assert from 'node:assert/strict';
import { allocate, waterfall, processorFee, formatBp } from './money.js';

test('allocate never loses a cent', () => {
  const cases = [
    [10000, [3333, 3333, 3334]],
    [10000, [1, 1, 1]],
    [1, [5000, 5000]],
    [99, [1000, 1700, 300, 6000, 1000]],
    [123457, [2500, 2500, 2500, 2500]],
    [0, [5000, 5000]],
  ];
  for (const [total, weights] of cases) {
    const out = allocate(total, weights);
    assert.equal(out.reduce((a, b) => a + b, 0), total, `${total} / ${weights}`);
    assert.equal(out.length, weights.length);
    assert.ok(out.every((n) => n >= 0));
  }
});

test('allocate is deterministic', () => {
  const a = allocate(100, [3333, 3333, 3334]);
  const b = allocate(100, [3333, 3333, 3334]);
  assert.deepEqual(a, b);
});

test('allocate gives leftover cents to the largest remainders', () => {
  // $1.00 three ways: 33/33/34, and the extra cent goes to the biggest share.
  assert.deepEqual(allocate(100, [3333, 3333, 3334]), [33, 33, 34]);
});

test('allocate with all-zero weights still spends the money', () => {
  const out = allocate(100, [0, 0, 0]);
  assert.equal(out.reduce((a, b) => a + b, 0), 100);
});

test('processor fee is stripe-shaped', () => {
  assert.equal(processorFee(10000, { pctBp: 290, fixedCents: 30 }), 320);
});

test('waterfall nets out exactly', () => {
  const w = waterfall(10000, {
    platformFeeBp: 1000,
    processor: { pctBp: 290, fixedCents: 30 },
  });
  assert.equal(w.grossCents, w.processorCents + w.platformCents + w.netCents);
});

test('formatBp trims trailing zeros', () => {
  assert.equal(formatBp(1725), '17.25%');
  assert.equal(formatBp(1000), '10%');
  assert.equal(formatBp(1050), '10.5%');
});
