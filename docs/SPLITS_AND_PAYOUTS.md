# Splits & Payouts — decisions, and what comes next

Companion to the code in `src/lib/splits.js`, `src/features/payouts/`, and
`src/components/split/`. This is the "why", plus the roadmap for the parts that
aren't built.

---

## Decisions made, and why

### 1. Drag the boundary, not the slice
The obvious design is "drag a wedge to resize it," which means every drag has to
decide who pays for it, and can leave the table at 97% or 104% while you're
mid-gesture. Dragging the *boundary between two people* moves value from one to
the other, so the total is conserved by construction. There is no invalid state,
therefore no error message, therefore no recovery flow. `moveBoundary()` is
about fifteen lines and the property test hammers it with absurd deltas.

Typed entry still needs the other model — `setShareBalanced()` — where everyone
else absorbs the difference proportionally. Both are tested to hold at exactly
100%.

### 2. Basis points, not percents
Shares are integers (10000 = 100%). Floats accumulate drift the moment you
redistribute a remainder, and a split table that reads 99.99999% is worthless as
a legal artifact. Basis points also make the table hashable, which is what
powers the fingerprint.

### 3. Largest-remainder allocation
$100 split three ways is 33.33 each and a lost penny. `allocate()` floors every
share, then hands leftover cents one at a time to whoever lost the most to that
floor, breaking ties by index. Sum always equals input, and the same inputs
always produce the same output — important, because these numbers go in a ledger
and have to reproduce on audit.

### 4. Changing a share revokes the acceptance
Someone who agreed to 20% has not agreed to 12%. `touch()` marks a previously-
accepted holder `stale` whenever their number moves — including when they're the
one *absorbing* someone else's change, which is the case people forget. This is
the mechanism that makes "they accepted this split" a checkable claim rather
than a vibe.

### 5. Clearance is two conditions, shown separately
"Adds up" and "everyone accepted" are different failures with different fixes, so
the ClearanceBar shows both. Most products in this space conflate them or only
check the first.

### 6. Unpayable ≠ unowed
A holder who hasn't accepted still has their amount calculated and displayed —
it's their money, it's just held. `payableCents + heldCents === distributable`,
always. Held amounts release automatically the moment the blocker clears.

### 7. Event pots take 0%
We don't take a cut of someone's door money. It costs us nothing today (no money
actually moves yet) and it's the cheapest possible trust purchase with exactly
the audience — working gigging artists — most likely to tell other artists.

### 8. The lapsed-membership clause is 10%
BandLab's equivalent is 20%. The original recommendation in
`COMPETITIVE_LANDSCAPE.md` was 0% — "we never hold your work hostage" is a
sharper marketing line than "we hold it half as hard," and it's the one thing
BandLab structurally can't match without hurting retention.

That was overruled in favor of undercutting, which is a legitimate call: it
keeps a revenue line on lapsed catalogs that 0% gives up entirely, and 10% still
reads as clearly better than 20% on a comparison table. Implemented as directed.

The number is a single constant, `RATES.lapsedRoyaltyBp`. Setting it to `0`
switches the whole product to the no-clause posture — the ledger, the payout
sheet, and the comparison table all read that one value, and the tests assert
the relationship to the competitor rate rather than the literal number.

### 9. Zero-cost AI, enforced in config
`AI.maxCostPerCallUsd: 0` is a hard constraint the code is written under, not an
aspiration. Anything AI-shaped runs on-device or doesn't ship. Generation is off
by charter; processing is allowed — mastering is processing, not generation, and
that distinction is what keeps the "no AI" stance from meaning "no table stakes."

### 10. Ports declare their own honesty
The registry rejects a port that claims `status: 'live'` without a `run()`
implementation. Planned ports must name what they're blocked on. "Coming soon"
with no reason attached is how roadmaps rot, so the data model doesn't allow it.

---

## What's next, in order

### Immediate — makes the current slice real
1. **Stripe Connect.** Onboarding, connected accounts, transfer batches. The
   engine already returns exactly the rows a batch consumes; this is wiring plus
   a server to hold the secret key.
2. **Real invites.** Right now "accept" is a button anyone can press. It needs
   to be a per-person link, so an acceptance is attributable to a human.
3. **Supabase adapter.** Implement `{ load, save }` against Postgres with RLS.
   No component changes.
4. **Split history.** Keep every fingerprint with a timestamp, so "what did we
   agree to in March" is answerable.

### Near — the differentiators this unlocks
5. **Split-native marketplace payouts.** A sale routes through the table
   automatically. This is the thing Bandcamp cannot do without inventing a
   collaborator model.
6. **Contract generation.** Fill a plain-language producer agreement from the
   split table; attach the signed PDF to the fingerprint.
7. **Split escrow.** Hold revenue until every party accepts; auto-refund on
   timeout.
8. **Recurring event templates.** Same crew, same percentages, new date — one
   tap. Directly serves the production/event use case this was designed around.

### Later — needs a decision or a partner
9. **Split sheet as an image.** Render the pie to PNG for Stories/Reels rather
   than sharing text. Doable on-device via canvas; mostly a design question.
10. **DistroKid / distribution hand-off.** No public write API. Either a
    partnership conversation or an export format they'll accept.
11. **LokBook bridge.** Flip-as-visualizer, one identity across both apps.
    Deferred by choice; it's a port like any other, gated behind
    `MODULES.lokbook`.

---

## Testing

- `npm test` — 30 unit tests. The valuable ones are the property-style checks:
  `allocate` never loses a cent across awkward inputs, `moveBoundary` conserves
  the total under absurd deltas, and the payout waterfall reconciles exactly.
- `node scripts/smoke.mjs` — 17 checks driving the real UI in Chromium: the pie
  renders, a pointer drag actually changes the split and leaves it at 100%,
  keyboard adjustment works, the payout sheet itemizes deductions, planned ports
  show their blockers, and the console is clean.

Two real bugs were caught by the smoke test and fixed rather than worked around:
the modal didn't close on Escape, and the Send tab was filtering out every
streaming/distribution port.
