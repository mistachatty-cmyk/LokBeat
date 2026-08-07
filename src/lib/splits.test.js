import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeHolder, totalBp, isBalanced, setShareBalanced, splitEvenly, absorbRemainder,
  distribute, clearance, splitFingerprint, moveBoundary, ACCEPTANCE,
} from './splits.js';

const table = (...shares) =>
  shares.map((shareBp, i) => makeHolder({ name: `P${i}`, shareBp }));

test('splitEvenly always totals 100%', () => {
  for (let n = 1; n <= 9; n++) {
    const t = splitEvenly(Array.from({ length: n }, (_, i) => makeHolder({ name: `P${i}` })));
    assert.equal(totalBp(t), 10000, `n=${n}`);
  }
});

test('dragging a slice keeps the table at exactly 100%', () => {
  let t = table(6000, 1700, 1000, 1000, 300);
  for (const next of [7500, 100, 9999, 0, 4242]) {
    t = setShareBalanced(t, t[0].id, next);
    assert.equal(totalBp(t), 10000, `after setting ${next}`);
  }
});

test('locked holders never move', () => {
  let t = table(5000, 3000, 2000);
  t = t.map((h, i) => (i === 1 ? { ...h, locked: true } : h));
  const lockedBefore = t[1].shareBp;
  t = setShareBalanced(t, t[0].id, 8000);
  assert.equal(t[1].shareBp, lockedBefore);
  assert.equal(totalBp(t), 10000);
});

test('a drag cannot exceed what the locked rows leave available', () => {
  let t = table(4000, 6000);
  t = t.map((h, i) => (i === 1 ? { ...h, locked: true } : h));
  t = setShareBalanced(t, t[0].id, 9000);
  assert.equal(t[0].shareBp, 4000, 'capped at 100% minus the locked 60%... ');
  assert.equal(totalBp(t), 10000);
});

test('a drag with nothing left to absorb it is refused, not applied', () => {
  let t = table(5000, 5000);
  t = t.map((h, i) => (i === 1 ? { ...h, locked: true } : h));
  const before = t.map((h) => h.shareBp);
  t = setShareBalanced(t, t[0].id, 9000);
  assert.deepEqual(t.map((h) => h.shareBp), before);
});

test('changing an accepted share revokes that acceptance', () => {
  let t = table(5000, 5000);
  t = t.map((h) => ({ ...h, acceptance: ACCEPTANCE.accepted }));
  t = setShareBalanced(t, t[0].id, 7000);
  assert.equal(t[0].acceptance, ACCEPTANCE.stale);
  assert.equal(t[1].acceptance, ACCEPTANCE.stale, 'the absorbing side changed too');
});

test('moveBoundary conserves the total no matter how hard it is dragged', () => {
  let t = table(6000, 1700, 1000, 1000, 300);
  for (const delta of [500, -9000, 250, 9999, -3, 12000, -12000]) {
    t = moveBoundary(t, 1, delta);
    assert.equal(totalBp(t), 10000, `delta=${delta}`);
    assert.ok(t.every((h) => h.shareBp >= 0), 'no negative shares');
  }
});

test('moveBoundary only touches the two adjacent rows', () => {
  const t = table(4000, 3000, 2000, 1000);
  const next = moveBoundary(t, 1, 500);
  assert.equal(next[0].shareBp, 4000);
  assert.equal(next[1].shareBp, 3500);
  assert.equal(next[2].shareBp, 1500);
  assert.equal(next[3].shareBp, 1000);
});

test('moveBoundary refuses when either neighbor is locked', () => {
  let t = table(5000, 3000, 2000);
  t = t.map((h, i) => (i === 1 ? { ...h, locked: true } : h));
  assert.deepEqual(moveBoundary(t, 0, 500), t);
  assert.deepEqual(moveBoundary(t, 1, 500), t);
});

test('absorbRemainder closes the gap', () => {
  let t = table(3000, 3000, 3000);
  t = absorbRemainder(t, t[2].id);
  assert.equal(totalBp(t), 10000);
  assert.equal(t[2].shareBp, 4000);
});

test('clearance requires both a valid table and unanimous acceptance', () => {
  let t = table(6000, 4000);
  assert.equal(clearance(t).cleared, false, 'nobody has accepted yet');

  t = t.map((h) => ({ ...h, acceptance: ACCEPTANCE.accepted }));
  assert.equal(clearance(t).cleared, true);

  const unbalanced = [...t.slice(0, 1), { ...t[1], shareBp: 3000 }];
  assert.equal(clearance(unbalanced).cleared, false, 'sums to 90%');
});

test('distribute sums to the pot exactly', () => {
  const t = table(6000, 1700, 1000, 1000, 300);
  for (const pot of [10000, 99, 1, 250000, 33333]) {
    const rows = distribute(t, pot);
    assert.equal(rows.reduce((a, r) => a + r.amountCents, 0), pot, `pot=${pot}`);
  }
});

test('a $100 pot splits the way the pie says', () => {
  const t = table(6000, 1700, 1000, 1000, 300);
  const rows = distribute(t, 10000);
  assert.deepEqual(rows.map((r) => r.amountCents), [6000, 1700, 1000, 1000, 300]);
});

test('only accepted holders are payable', () => {
  let t = table(5000, 5000);
  t = [{ ...t[0], acceptance: ACCEPTANCE.accepted }, t[1]];
  const rows = distribute(t, 10000);
  assert.equal(rows[0].payable, true);
  assert.equal(rows[1].payable, false, 'still owed, but not released');
});

test('fingerprint ignores row order and tracks real changes', () => {
  const a = table(6000, 4000);
  const reordered = [a[1], a[0]];
  assert.equal(splitFingerprint(a), splitFingerprint(reordered));

  const changed = [{ ...a[0], shareBp: 5000 }, { ...a[1], shareBp: 5000 }];
  assert.notEqual(splitFingerprint(a), splitFingerprint(changed));
});
